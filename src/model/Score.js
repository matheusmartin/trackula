// The score: the points of each metric on each day, and the score of each day. See docs/data-model.md.
import { Day, daysBetween, earliestDay } from './Day.js';
import { applyCountSteps, metricDayKey, parseMetricDay, withoutFloatNoise } from './LogEntry.js';
import { CheckMetric, NumberMetric, metricsOf } from './Metric.js';
import { roundHalfAwayFromZero } from './Numbers.js';
import { cellText, logDate, parseLog } from './Parse.js';
import { metricValues } from './Summary.js';

/** @import { CountStep, LogTable, MetricDay } from './LogEntry.js' */
/** @import { Metric } from './Metric.js' */
/** @import { Cell } from './Parse.js' */

/** The header of the score column of the `Log` tab. It starts with a capital letter, so it cannot be a metric id. */
export const SCORE_HEADER = 'Score';

/**
 * True if `metric` counts on each day from the first value of the `Log` tab: a check or a count metric. A day without a
 * value has the value 0: no `x`, or a count of 0. A number metric is a measurement, not a task for each day: it counts
 * only on the days with a value.
 * @param {Metric} metric
 * @returns {boolean}
 */
function countsEachDay(metric) {
  return !(metric instanceof NumberMetric) || metric.isCount;
}

/**
 * The points of `metric` for `value`, from 0 to 1. `previous` is the last value of the metric before the day of
 * `value`: see {@link valueBefore}. See docs/data-model.md.
 *
 * - Check: 1 for `x` (1) and the goal `yes`, or for no value (0) and the goal `no`. Else 0.
 * - Number and count: the points of the goal. See {@link NumberGoal#points}. Example: `at least 8` and 6 give 0.75.
 *   Only the goal `between` uses `previous`.
 * @param {Metric} metric
 * @param {number} value
 * @param {number | null} [previous] Null by default.
 * @returns {number}
 */
export function metricPoints(metric, value, previous = null) {
  if (metric instanceof CheckMetric) return (value === 1) === metric.goalIsYes ? 1 : 0;
  return metric.goal.points(value, previous);
}

/**
 * The value of the last day of `values` before `day`. Null if no day of `values` is before `day`. Example: values on
 * Oct 1 and Oct 3 give the value of Oct 1 for Oct 2 and for Oct 3.
 * @param {Map<Day, number>} values
 * @param {Day} day
 * @returns {number | null}
 */
export function valueBefore(values, day) {
  /** @type {Day | null} */
  let last = null;
  for (const d of values.keys()) if (d.isBefore(day) && (last === null || d.isAfter(last))) last = d;
  return last === null ? null : (values.get(last) ?? null);
}

/**
 * The points of each metric of `metrics` on each day that it counts, from 0 to 1, by metric id. Each metric has a goal,
 * so each metric gives points. The values come from {@link metricValues}, with the count taps in `pending`. A metric
 * without points, for example a number metric without values, is not in the result.
 *
 * - A check or count metric counts on each day from the first value of the `Log` tab (see {@link firstValueDay}) to
 *   `today`, and on each later day with a row. This is also true before the first value of the metric, and for a
 *   metric without values. A day without a value, also a day without a row, has the value 0: no `x`, or a count of 0.
 *   Without `today`, it counts only on the days with a row, as in the `Score` column.
 * - A number metric counts only on the days with a value.
 * - The goal `between` compares each value with the last value before it. See {@link metricPoints}.
 *
 * Examples: a weight on Oct 1, water `at least 8` with 6 glasses on Oct 2, and today Oct 3 without a value give
 * `water` → (Oct 1 → 0, Oct 2 → 0.75, Oct 3 → 0). Coffee `no` gives 1 on each day without `x`. Weight
 * `between 80 and 90` with 112.75, 112.6 and 113.4 gives 0, 1 and 0.
 * @param {Metric[]} metrics
 * @param {LogTable} log
 * @param {Day | null} [today] Null by default.
 * @param {Map<MetricDay, CountStep[]>} [pending] Empty by default.
 * @returns {Map<string, Map<Day, number>>}
 */
export function pointsByMetric(metrics, log, today = null, pending = new Map()) {
  const first = firstValueDay(log, pending);
  /** @type {Map<string, Map<Day, number>>} */
  const byMetric = new Map();
  for (const metric of metrics) {
    const values = metricValues(metric, log, pending);
    const days = countsEachDay(metric) ? countedDays(values, log, first, today) : [...values.keys()];
    /** @type {Map<Day, number>} */
    const points = new Map();
    /** @type {number | null} */
    let previous = null;
    for (const day of days.sort(Day.compare)) {
      const value = values.get(day);
      points.set(day, metricPoints(metric, value ?? 0, previous));
      if (value !== undefined) previous = value;
    }
    byMetric.set(metric.id, points);
  }
  return new Map([...byMetric].filter(([, points]) => points.size > 0));
}

/**
 * The first day of `log` with a value of any metric, with the count taps of `pending`. Null if no day has a value. If a
 * day has more than one row, its last row counts. Example: a weight on Jul 10 and the first `x` of a check metric on
 * Sep 11 give Jul 10.
 * @param {LogTable} log
 * @param {Map<MetricDay, CountStep[]>} pending
 * @returns {Day | null}
 */
function firstValueDay(log, pending) {
  /** @type {Map<MetricDay, number | null>} */
  const values = new Map();
  for (const entry of log.entries) {
    if (log.rows.get(entry.date) === entry.row) values.set(metricDayKey(entry.metricId, entry.date), entry.value);
  }
  for (const [key, steps] of pending) {
    const { metricId, day } = parseMetricDay(key);
    values.set(key, applyCountSteps(log.valueAt(metricId, day), steps));
  }
  return earliestDay([...values].flatMap(([key, value]) => (value === null ? [] : [parseMetricDay(key).day])));
}

/**
 * The days of a check or count metric with `values`: the days of `values`, and from `first` on, each day with a row
 * of `log` and each day up to `today`. Null `first`: only the days of `values`.
 * @param {Map<Day, number>} values
 * @param {LogTable} log
 * @param {Day | null} first
 * @param {Day | null} today
 * @returns {Day[]}
 */
function countedDays(values, log, first, today) {
  if (first === null) return [...values.keys()];
  const untilToday = today === null ? [] : daysBetween(first, today);
  const rows = [...log.rows.keys()].filter((d) => !d.isBefore(first));
  return [...new Set([...values.keys(), ...rows, ...untilToday])];
}

/**
 * The score of each day, from 0 to 100: the average of the `points` of the metrics that count on that day (see
 * {@link pointsByMetric}), as a percentage with 1 decimal. A day where no metric counts has no score. Example: the
 * points 1, 0.75 and 0 give 58.3.
 *
 * The points of the metrics of one group give the score of that group. See {@link pointsOf}.
 * @param {Map<string, Map<Day, number>>} points
 * @returns {Map<Day, number>}
 */
export function dayScores(points) {
  /** @type {Map<Day, number[]>} */
  const byDay = new Map();
  for (const days of points.values()) {
    for (const [day, p] of days) {
      const list = byDay.get(day);
      if (list) list.push(p);
      else byDay.set(day, [p]);
    }
  }
  return new Map(
    [...byDay].map(([day, p]) => [day, roundHalfAwayFromZero(withoutFloatNoise(averageOf(p) * 1000)) / 10]),
  );
}

/**
 * The `points` of the metrics of `metrics` in `group`, for the group filter. Null `group`: all metrics.
 * @param {Metric[]} metrics
 * @param {string | null} group
 * @param {Map<string, Map<Day, number>>} points
 * @returns {Map<string, Map<Day, number>>}
 */
export function pointsOf(metrics, group, points) {
  const ids = new Set(metricsOf(metrics, group).map((m) => m.id));
  return new Map([...points].filter(([id]) => ids.has(id)));
}

/**
 * The score of each group of `groups` on each day: the {@link dayScores} of the `points` of the metrics of `metrics`
 * in the group. A day where no metric of a group counts has no score of that group. Example: habits 1 and 0.5, body 0
 * give habits 75 and body 0.
 * @param {Metric[]} metrics
 * @param {string[]} groups
 * @param {Map<string, Map<Day, number>>} points
 * @returns {Map<string, Map<Day, number>>}
 */
export function groupScores(metrics, groups, points) {
  return new Map(groups.map((group) => [group, dayScores(pointsOf(metrics, group, points))]));
}

/**
 * The part of each group of `groups` in the score of each day: the sum of the `points` of the metrics of the group,
 * divided by the number of metrics that count on that day, as a percentage. So the parts of a day add up to its score,
 * before the score is rounded. A day without points of a group has no part of that group.
 *
 * Example: habits 1 and 0.5, body 0 give habits 50 and body 0. The score is 50.
 * @param {Metric[]} metrics
 * @param {string[]} groups
 * @param {Map<string, Map<Day, number>>} points
 * @returns {Map<string, Map<Day, number>>}
 */
export function groupParts(metrics, groups, points) {
  /** @type {Map<Day, number>} */
  const counted = new Map();
  for (const days of points.values()) {
    for (const day of days.keys()) counted.set(day, (counted.get(day) ?? 0) + 1);
  }
  return new Map(
    groups.map((group) => {
      /** @type {Map<Day, number>} */
      const sums = new Map();
      for (const days of pointsOf(metrics, group, points).values()) {
        for (const [day, p] of days) sums.set(day, (sums.get(day) ?? 0) + p);
      }
      const parts = new Map(
        [...sums].map(([day, sum]) => [day, withoutFloatNoise((100 * sum) / /** @type {number} */ (counted.get(day)))]),
      );
      return [group, parts];
    }),
  );
}

/**
 * The 0-based index of the score column in the `Log` `header`. Null if the tab has no score column.
 * @param {Cell[]} header
 * @returns {number | null}
 */
export function scoreColumn(header) {
  for (let c = 1; c < header.length; c++) if (cellText(header[c]).trim() === SCORE_HEADER) return c;
  return null;
}

/**
 * A cell of the score column that must change.
 * @typedef {object} ScoreCell
 * @property {number} row The 1-based row of the cell.
 * @property {number | null} score The new score. Null clears the cell.
 */

/**
 * The cells of the score `column` of the `Log` tab that do not show the score of their day. `rows` includes the
 * header row.
 *
 * Each row has the score of its day: see {@link dayScores}. If a day has more than one row, each of these rows has the
 * score of the day, from its last row. A row without a valid date, or of a day without a score, has no score.
 *
 * A changed value can also change the score of other days. Example: all days after a new first value of the `Log`
 * tab.
 * @param {Cell[][]} rows
 * @param {Metric[]} metrics
 * @param {number} column
 * @returns {ScoreCell[]}
 */
export function staleScoreCells(rows, metrics, column) {
  const log = parseLog(rows, new Map(metrics.map((m) => [m.id, m]))).table;
  const scores = dayScores(pointsByMetric(metrics, log));
  /** @type {ScoreCell[]} */
  const cells = [];
  for (let i = 1; i < rows.length; i++) {
    const date = logDate(rows[i][0] ?? null);
    const score = date === null ? null : (scores.get(date) ?? null);
    if (!shows(rows[i][column] ?? null, score)) cells.push({ row: i + 1, score });
  }
  return cells;
}

/**
 * True if the score `cell` shows `score`. An empty cell shows no score. Other text never shows a score, also a number
 * as text, so the app replaces it with a number. The `Score` rule accepts only numbers.
 * @param {Cell} cell
 * @param {number | null} score
 * @returns {boolean}
 */
function shows(cell, score) {
  if (typeof cell === 'string') return cell.trim() === '' && score === null;
  if (typeof cell === 'number') return score !== null && cell === score;
  if (cell === null) return score === null;
  return false;
}

/**
 * The average of `values`: the sum in order, divided by the number of values. NaN if `values` is empty.
 * @param {number[]} values
 * @returns {number}
 */
function averageOf(values) {
  let sum = 0;
  for (const v of values) sum += v;
  return sum / values.length;
}
