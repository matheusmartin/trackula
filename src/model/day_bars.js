// The bars of the day strip of the period panel: one bar for each day of all
// data, or one for each week when the strip is too narrow for days.
import { daysBetween } from './day.js';
import { BarUnit, barStart } from './zoom.js';

/** @import { Day } from './day.js' */

/** How the bars of a strip show their days. See {@link dayBars}. */
export const StripKind = Object.freeze({
  CHECK: 'CHECK',
  COUNT: 'COUNT',
  NUMBER: 'NUMBER',
  SCORE: 'SCORE',
});

/** @typedef {'CHECK' | 'COUNT' | 'NUMBER' | 'SCORE'} StripKindName */

/**
 * One bar of the day strip.
 * @typedef {object} DayBar
 * @property {Day} start The first day of the bar.
 * @property {Day} end The last day of the bar.
 * @property {number | null} height From 0 to 1 of the strip. Null: no value.
 * @property {number | null} points From 0 to 1: the points of the day, for the
 *     tooltip, and the colour of a score bar. Null: no points.
 * @property {boolean} weekend True for the bar of a Saturday or a Sunday.
 * @property {boolean} rated True if the bar of a week has the share of its days
 *     with a value as its height: for a check strip. See {@link weekBars}.
 */

/**
 * The smallest height of a bar with a value, from 0 to 1, so that a small value
 * shows.
 */
const MIN_HEIGHT = 0.06;

/**
 * One bar for each day from `first` to `today`. The height of a bar, and its
 * points:
 *
 * - Check (`values` 1 for `x`): a day with `x` is a full bar. A day without `x`
 *   has no bar, but it has its points if it counts in the score. The points
 *   come from the goal: `x` gives 1 for the goal `yes` and 0 for the goal `no`.
 * - Count: the height is the count, from 0 to the highest count. The points are
 *   the points of the day.
 * - Number: the height is the value, from a little below the lowest value to
 *   the highest. The points: as a count.
 * - Score (`values` from 0 to 100): the height and the points are the score.
 *
 * The strip of a metric shows the points only in the tooltips. The strip of the
 * score also colours each bar by them.
 *
 * A day without a value has no height. Except for a check strip, it has no
 * points.
 * @param {StripKindName} kind
 * @param {Map<Day, number>} values
 * @param {Map<Day, number>} points The points of each day, from 0 to 1. Not
 *     used for the score.
 * @param {Day} first
 * @param {Day} today
 * @returns {DayBar[]}
 */
export function dayBars(kind, values, points, first, today) {
  const all = [...values.values()];
  const high = all.length === 0 ? 1 : Math.max(...all);
  const low = all.length === 0 ? 0 : Math.min(...all);
  // Numbers: the bars start a little below the lowest value, so that the
  // changes show.
  const floor = high === low ? low - 1 : low - (high - low) * 0.15;
  /**
   * @param {number} v
   * @returns {number}
   */
  const height = (v) => {
    switch (kind) {
      case StripKind.CHECK:
        return 1;
      case StripKind.COUNT:
        return high <= 0 ? MIN_HEIGHT : Math.max(MIN_HEIGHT, v / high);
      case StripKind.NUMBER:
        return Math.max(MIN_HEIGHT, (v - floor) / (high - floor));
      default:
        return Math.max(MIN_HEIGHT, Math.min(1, v / 100));
    }
  };
  /**
   * @param {Day} d
   * @param {number} v
   * @returns {number}
   */
  const pointsOf = (d, v) =>
    kind === StripKind.SCORE
      ? Math.max(0, Math.min(1, v / 100))
      : (points.get(d) ?? 0);
  return daysBetween(first, today).map((d) => {
    const v = values.get(d);
    const rated = kind === StripKind.CHECK;
    return {
      start: d,
      end: d,
      height: v == null ? null : height(v),
      points:
        v == null ? (rated ? (points.get(d) ?? null) : null) : pointsOf(d, v),
      weekend: d.weekday >= 6,
      rated,
    };
  });
}

/**
 * The day bars `bars` as one bar for each week, Monday to Sunday: for a strip
 * that is too narrow for one bar for each day. The height of a week is the
 * average of its days with a value. For a check strip, it is the share of its
 * days with `x`. Example: 2 days with `x` of 7 give 2/7. The points of a week
 * are the average of its days with points. A week without a value has no
 * height.
 * @param {DayBar[]} bars One bar for each day, oldest first.
 * @returns {DayBar[]}
 */
export function weekBars(bars) {
  /** @type {DayBar[][]} */
  const weeks = [];
  for (const bar of bars) {
    const week = weeks[weeks.length - 1];
    if (
      week != null &&
      barStart(bar.start, BarUnit.WEEK) ===
        barStart(week[0].start, BarUnit.WEEK)
    ) {
      week.push(bar);
    } else weeks.push([bar]);
  }
  return weeks.map((week) => {
    const heights = week.flatMap((b) => (b.height == null ? [] : [b.height]));
    const points = week.flatMap((b) => (b.points == null ? [] : [b.points]));
    const average = (/** @type {number[]} */ xs) =>
      xs.reduce((sum, x) => sum + x, 0) / xs.length;
    const rated = week[0].rated;
    return {
      start: week[0].start,
      end: week[week.length - 1].end,
      height:
        heights.length === 0
          ? null
          : rated
            ? heights.length / week.length
            : average(heights),
      points: points.length === 0 ? null : average(points),
      weekend: false,
      rated,
    };
  });
}
