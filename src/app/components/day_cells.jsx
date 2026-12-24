import { useMemo, useRef, useState } from 'preact/hooks';
import { dayText } from '../../model/format.js';
import { metricDayKey, parseMetricDay } from '../../model/log_entry.js';
import { CheckMetric, NumberMetric } from '../../model/metric.js';
import { valueBefore } from '../../model/score.js';
import { metricValues, nearestDay } from '../../model/summary.js';
import { useCountInput } from './count_input_modifier.js';
import { DayCell } from './day_cell.jsx';
import { NumberEditor } from './number_editor.jsx';

/** @import { JSX } from 'preact' */
/** @import { Day } from '../../model/day.js' */
/**
 * @import { CountStep, LogTable, MetricDay } from '../../model/log_entry.js'
 */
/** @import { Metric } from '../../model/metric.js' */

/**
 * The day cells of some metrics, with their inputs and their editor. See
 * {@link useDayCells}.
 * @typedef {object} DayCells
 * @property {(metric: Metric) => Map<Day, number>} valuesOf The value of each
 *     day of `metric`. For a check metric: 1 for `x`.
 * @property {(metric: Metric, day: Day, showsDay?: boolean) => JSX.Element}
 *     cell The cell of `metric` on `day`. With `showsDay`, the cell also shows
 *     the day number.
 * @property {(metric: Metric) => JSX.Element | null} editorOf The open editor
 *     of `metric`. Null if it has none.
 * @property {boolean} todayOpen True if no metric has a value on today. Today
 *     is not over, so it has no score yet.
 */

/**
 * The day cells of `metrics` and their inputs. The Days screen and the calendar
 * of the detail screen use them.
 *
 * - Check: a click writes `x`, or clears the day if it has `x`.
 * - Count: see `CountInput`. A count has no reset: it goes to empty with
 *   subtractions.
 * - Number: a click opens the {@link NumberEditor} for that metric and day. A
 *   second click closes it. One editor is open at a time.
 *
 * The cells show the count taps of `pending` at once.
 * @param {object} props
 * @param {Metric[]} props.metrics
 * @param {LogTable} props.log
 * @param {Day} props.today
 * @param {boolean} props.busy
 * @param {(metric: Metric, day: Day, value: number | null) => void}
 *     props.onRecord Sets the value of a day: 1 for `x` of a check metric. Null
 *     clears the day. See `planValue`.
 * @param {Map<MetricDay, CountStep[]>} props.pending Count taps that are not
 *     written yet.
 * @param {(metric: NumberMetric, day: Day, step: CountStep) => void}
 *     props.onCount
 * @returns {DayCells}
 */
export function useDayCells({
  metrics,
  log,
  today,
  busy,
  onRecord,
  pending,
  onCount,
}) {
  // The metric and day open in the editor.
  const [editing, setEditing] = useState(
    /** @type {MetricDay | null} */ (null),
  );
  const countInput = useCountInput();
  // The latest count function: a touch tap runs after a wait.
  const latestOnCount = useRef(onCount);
  latestOnCount.current = onCount;
  const valuesById = useMemo(
    () => new Map(metrics.map((m) => [m.id, metricValues(m, log, pending)])),
    [metrics, log, pending],
  );
  const open = editing == null ? null : parseMetricDay(editing);

  /**
   * @param {Metric} m
   * @returns {Map<Day, number>}
   */
  const valuesOf = (m) => valuesById.get(m.id) ?? new Map();

  /**
   * @param {Metric} m
   * @param {Day} d
   */
  function click(m, d) {
    if (m instanceof CheckMetric) {
      onRecord(m, d, valuesOf(m).has(d) ? null : 1);
    } else if (!m.isCount) {
      const key = metricDayKey(m.id, d);
      setEditing(editing === key ? null : key);
    }
  }

  /**
   * @param {Metric} m
   * @param {Day} d
   * @param {boolean} [showsDay]
   * @returns {JSX.Element}
   */
  const cell = (m, d, showsDay = false) => (
    <DayCell
      key={d.toString()}
      metric={m}
      day={d}
      today={today}
      value={valuesOf(m).get(d) ?? null}
      previous={valueBefore(valuesOf(m), d)}
      selected={editing === metricDayKey(m.id, d)}
      enabled={!(busy && m instanceof CheckMetric)}
      countInput={m instanceof NumberMetric && m.isCount ? countInput : null}
      showsDay={showsDay}
      onAdd={(sign) => {
        if (m instanceof NumberMetric) {
          latestOnCount.current(m, d, { delta: sign * m.step });
        }
      }}
      onClick={() => click(m, d)}
    />
  );

  /**
   * The editor of a `number` metric if it is open. An empty day starts at the
   * value of the nearest other day.
   * @param {Metric} m
   * @returns {JSX.Element | null}
   */
  function editorOf(m) {
    if (
      !(m instanceof NumberMetric) ||
      open == null ||
      open.metricId !== m.id
    ) {
      return null;
    }
    const d = open.day;
    const values = valuesOf(m);
    const near = nearestDay(values.keys(), d);
    return (
      <NumberEditor
        key={`${m.id} ${d}`}
        metric={m}
        label={`${m.name} · ${d === today ? 'today' : dayText(d, today)}`}
        current={values.get(d) ?? null}
        start={near == null ? null : (values.get(near) ?? null)}
        busy={busy}
        onCommit={(value) => onRecord(m, d, value)}
        onClose={() => setEditing(null)}
      />
    );
  }

  const todayOpen = !metrics.some((m) => valuesOf(m).has(today));
  return { valuesOf, cell, editorOf, todayOpen };
}
