import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { CountQueue } from '../../model/count_queue.js';
import { CHECKED, dayText, withUnit } from '../../model/format.js';
import { metricDayKey, planValue } from '../../model/log_entry.js';
import { CheckMetric, NumberMetric } from '../../model/metric.js';
import { formatStep } from '../../model/number_input.js';
import { metricValues } from '../../model/summary.js';
import { errorText } from '../errors.js';

/** @import { Day } from '../../model/day.js' */
/** @import { CountStep, MetricDay } from '../../model/log_entry.js' */
/** @import { Metric } from '../../model/metric.js' */
/** @import { MetricsTable } from '../../model/metrics_table.js' */
/** @import { MetricsWrite } from '../../model/metrics_write.js' */
/** @import { Snapshot, Store } from '../../data/store.js' */

/**
 * A value of one metric on one day: 1 for `x` of a check metric, null for no
 * value.
 * @typedef {object} CellValue
 * @property {Metric} metric
 * @property {Day} day
 * @property {number | null} value
 */

/**
 * The message of the last write and the values before it, for Undo.
 * @typedef {object} UndoState
 * @property {string} text Example: "Water: 3 glasses on 3 Oct."
 * @property {CellValue[]} cells The values before the write.
 */

/**
 * The data of the sheet and the functions that change it. See
 * {@link useSheetData}.
 * @typedef {object} SheetData
 * @property {Snapshot | null} data The data of the last load or write. Null
 *     before the first load.
 * @property {boolean} busy True while a load or a write runs.
 * @property {string | null} error The error of the last load or write. Null: no
 *     error.
 * @property {Map<MetricDay, CountStep[]>} pending The count taps that are not
 *     in the sheet yet.
 * @property {UndoState | null} undo The message of the last write. Null: no
 *     message.
 * @property {(metric: Metric, day: Day, value: number | null) => void} record
 *     Sets the value of a day. 1 for `x` of a check metric. Null clears the
 *     day.
 * @property {(metric: NumberMetric, day: Day, step: CountStep) => void} count
 *     Adds a count tap.
 * @property {() => void} undoLast Writes the values before the last write.
 * @property {(plan: (table: MetricsTable) => MetricsWrite[], onDone: () =>
 *     void) => void} writeMetrics Writes a change to the Metrics tab. `onDone`
 *     runs after a write without an error, for example to close the form.
 * @property {() => void} load Loads the sheet again, for example after an
 *     error.
 */

/**
 * The state of the hook that the store calls read and change at once, also
 * before the next render.
 * @typedef {object} LiveState
 * @property {Snapshot | null} data The data of the last load or write.
 * @property {boolean} busy True while a load or a write runs.
 * @property {boolean} alive False after the page is gone, for example after a
 *     sign-out.
 */

/** The time that the message of a write shows, in milliseconds. */
const UNDO_MILLIS = 6000;

/**
 * The data of the sheet, its loads and its writes. The first load sets the
 * rules of the sheet, then loads it.
 *
 * Each input goes to the sheet at once: there is no Save button. The hook
 * writes one change at a time. An input that comes while a write runs waits,
 * and goes in the next write: the last value of each cell. Count taps show at
 * once, and go to the sheet in one write for each cell. See `CountQueue`. After
 * each write, a message shows the new value with an Undo button for some
 * seconds. Undo writes the values before the write.
 * @param {object} options
 * @param {Store} options.store The store of the sheet. The hook keeps the first
 *     one.
 * @param {Day} options.today
 * @param {() => boolean} options.expired True after the Google sign-in expired.
 *     Then `onExpired` runs instead of a store call.
 * @param {() => void} options.onExpired
 * @param {(busy: boolean) => void} options.onBusy Called when a load or a write
 *     starts and ends.
 * @param {number} options.reloads The number of presses of the reload button. A
 *     new number loads the sheet again.
 * @returns {SheetData}
 */
export function useSheetData({
  store: firstStore,
  today,
  expired,
  onExpired,
  onBusy,
  reloads,
}) {
  const [store] = useState(() => firstStore);
  // The latest callbacks: the effects and the store calls keep one function for
  // the life of the page.
  const latest = useRef({ expired, onExpired, onBusy });
  latest.current = { expired, onExpired, onBusy };
  const live = useRef(
    /** @type {LiveState} */ ({ data: null, busy: false, alive: true }),
  ).current;
  const [data, setData] = useState(/** @type {Snapshot | null} */ (null));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(/** @type {string | null} */ (null));
  // The count taps that are not in the sheet yet. The queue is not a state, so
  // `counts` changes after each change of the queue, to show the new taps.
  const queue = useMemo(() => new CountQueue(), []);
  const [counts, setCounts] = useState(0);
  // The values that wait for the write that runs: the last value of each cell.
  const records = useRef(
    /** @type {Map<MetricDay, CellValue>} */ (new Map()),
  ).current;
  // The value of each changed cell before its first change since the last
  // write, for Undo.
  const before = useRef(
    /** @type {Map<MetricDay, CellValue>} */ (new Map()),
  ).current;
  const [undo, setUndo] = useState(/** @type {UndoState | null} */ (null));

  /**
   * Runs `task` and shows its data. `done` runs in the same update as the new
   * data or the error. After that, the count taps that came during the task get
   * written.
   * @param {() => Promise<Snapshot>} task
   * @param {(() => void) | null} [done]
   * @returns {Promise<void> | null} The end of the task. Null if the sign-in
   *     expired: then the task does not run.
   */
  function run(task, done = null) {
    if (latest.current.expired()) {
      latest.current.onExpired();
      return null;
    }
    live.busy = true;
    setBusy(true);
    setError(null);
    latest.current.onBusy(true);
    return (async () => {
      try {
        const snapshot = await task();
        live.data = snapshot;
        setData(snapshot);
      } catch (e) {
        setError(errorText(e));
      } finally {
        // Also after an error, so that the taps of a failed write are not
        // written again.
        live.busy = false;
        setBusy(false);
        done?.();
        setCounts((n) => n + 1);
        latest.current.onBusy(false);
        // The page is gone, for example after a sign-out: no new write.
        if (live.alive) flush();
      }
    })();
  }

  /**
   * Writes the values that wait, in one write, then the queued count taps: one
   * write for each cell, with all taps of that cell. See CountQueue. One write
   * at a time: it waits while another load or write runs. If a write fails, its
   * values and taps are dropped and the error shows.
   */
  function flush() {
    if (live.busy) return;
    if (records.size > 0) {
      const cells = [...records.values()];
      records.clear();
      writeWithUndo(
        () =>
          store.changeAll(
            cells.map((c) => (log) => planValue(c.metric, c.day, c.value, log)),
          ),
        cells,
        null,
      );
      return;
    }
    if (!queue.hasQueued) return;
    const keys = [...queue.pending.keys()];
    const metricsById = new Map(
      (live.data?.metrics ?? []).map((m) => [m.id, m]),
    );
    const plans = queue.send(metricsById);
    setCounts((n) => n + 1);
    // The tapped cells, for the message: the values before the taps have their
    // metric and their day.
    const cells = keys.flatMap((key) => {
      const cell = before.get(key);
      return cell == null ? [] : [cell];
    });
    writeWithUndo(
      () => store.changeAll(plans),
      cells,
      () => queue.sent(),
    );
  }

  /**
   * Runs the write `task` of the values of `cells`. After a write without an
   * error, the message of the last cell shows with Undo. Undo gives the values
   * before the first input since the last message: when inputs wait for the
   * next write, only that write shows the message, so that Undo gives the
   * values before all the inputs. Example: three count taps during two writes,
   * then Undo, give the value before the first tap.
   * @param {() => Promise<Snapshot>} task
   * @param {CellValue[]} cells The written cells. Only the metric and the day
   *     of the last one count here.
   * @param {(() => void) | null} done
   */
  function writeWithUndo(task, cells, done) {
    /** @type {Snapshot | null} */
    let written = null;
    run(
      async () => {
        written = await task();
        return written;
      },
      () => {
        done?.();
        if (written == null) {
          // A failed write has no Undo.
          before.clear();
          return;
        }
        if (records.size > 0 || queue.hasQueued) return;
        const undoCells = [...before.values()];
        before.clear();
        const last = cells.at(-1);
        if (last == null || undoCells.length === 0) return;
        const value =
          metricValues(last.metric, written.log, new Map()).get(last.day) ??
          null;
        setUndo({
          text: writeText(last.metric, last.day, value, today),
          cells: undoCells,
        });
      },
    );
  }

  /**
   * Keeps the value of a cell before its first change since the last write, for
   * Undo: the value in the data, with the count taps that are not written yet.
   * @param {Metric} metric
   * @param {Day} day
   */
  function rememberBefore(metric, day) {
    const key = metricDayKey(metric.id, day);
    if (before.has(key)) return;
    const log = live.data?.log;
    const value =
      log == null
        ? null
        : (metricValues(metric, log, queue.pending).get(day) ?? null);
    before.set(key, { metric, day, value });
  }

  /**
   * Sets the value of `metric` on `day`. It goes to the sheet at once, or after
   * the write that runs.
   * @param {Metric} metric
   * @param {Day} day
   * @param {number | null} value 1 for `x` of a check metric. Null clears the
   *     day.
   */
  function record(metric, day, value) {
    setUndo(null);
    rememberBefore(metric, day);
    records.set(metricDayKey(metric.id, day), { metric, day, value });
    flush();
  }

  /** Writes the values before the last write. No message shows after it. */
  function undoLast() {
    if (undo == null) return;
    setUndo(null);
    for (const c of undo.cells) {
      records.set(metricDayKey(c.metric.id, c.day), c);
    }
    flush();
  }

  /**
   * Writes a change to the Metrics tab. `onDone` runs after a write without an
   * error, for example to close the form.
   * @param {(table: MetricsTable) => MetricsWrite[]} plan
   * @param {() => void} onDone
   */
  function writeMetrics(plan, onDone) {
    let saved = false;
    const job = run(async () => {
      const snapshot = await store.changeMetrics(plan);
      saved = true;
      return snapshot;
    });
    void job?.then(() => {
      if (saved) onDone();
    });
  }

  /**
   * Adds a count tap. The page shows it at once. The write starts when no other
   * write runs.
   * @param {NumberMetric} metric
   * @param {Day} day
   * @param {CountStep} step
   */
  function count(metric, day, step) {
    setUndo(null);
    rememberBefore(metric, day);
    queue.add(metric.id, day, step);
    setCounts((n) => n + 1);
    flush();
  }

  // The message of a write goes away after some seconds.
  useEffect(() => {
    if (undo == null) return;
    const timer = setTimeout(() => setUndo(null), UNDO_MILLIS);
    return () => clearTimeout(timer);
  }, [undo]);

  // The `run` of the latest render, for the effects.
  const actions = useRef({ run });
  actions.current = { run };

  useEffect(() => {
    live.alive = true;
    actions.current.run(async () => {
      await store.refreshRules();
      return store.load();
    });
    return () => {
      live.alive = false;
    };
  }, []);

  // A press of the reload button: a new number after the first render.
  const firstReloads = useRef(reloads);
  useEffect(() => {
    if (reloads !== firstReloads.current) {
      actions.current.run(() => store.load());
    }
  }, [reloads]);

  const pending = useMemo(() => queue.pending, [queue, counts]);
  return {
    data,
    busy,
    error,
    pending,
    undo,
    record,
    count,
    undoLast,
    writeMetrics,
    load: () => void run(() => store.load()),
  };
}

/**
 * The message of a write: the metric, the new value and the day. Examples:
 * "Water: 3 glasses on 3 Oct.", "Meditate: checked on 3 Oct.", "Weight: no
 * value on 3 Oct."
 * @param {Metric} metric
 * @param {Day} day
 * @param {number | null} value
 * @param {Day} today
 * @returns {string}
 */
function writeText(metric, day, value, today) {
  let text = 'no value';
  if (value != null && metric instanceof CheckMetric) text = CHECKED;
  else if (value != null && metric instanceof NumberMetric) {
    text = withUnit(formatStep(value, metric.step), metric.unit);
  }
  return `${metric.name}: ${text} on ${dayText(day, today)}.`;
}
