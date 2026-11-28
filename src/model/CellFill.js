// The fill of a day cell and of a Today tile, and the fill of a score cell. See "Day cell" in docs/design.md.
import { YesNoMetric } from './Metric.js';

/** @import { Metric } from './Metric.js' */

/** The opacity of the brand gradient on a score cell with almost 0%, and the part that the score adds. */
const LEAST_FILL = 0.1;
const SCORE_FILL = 0.6;

/**
 * True if a day cell or a Today tile of `metric` with `value` has the full brand fill: a `yes`, or any number. A `no`
 * and no value have no fill. The goal does not change the fill: the score bars show the points. Examples: Coffee `yes`
 * with the goal `no` is full. Vitamins `no` with the goal `yes` has no fill.
 * @param {Metric} metric
 * @param {number | null} value For a yes/no metric: 1 for `yes` and 0 for `no`. Null: no value.
 * @returns {boolean}
 */
export function isFilled(metric, value) {
  if (value == null) return false;
  return !(metric instanceof YesNoMetric) || value === 1;
}

/**
 * The opacity of the brand gradient on a score cell, from 0 to 1, for a score from 0 to 1 (0% to 100%). 0 gives 0: the
 * cell shows only its grey fill. A part gives 0.1 + 0.6 × score, from 10% to 70%. Only 100% gives the full gradient.
 * Examples: 0.625 gives 0.475, 1 gives 1.
 * @param {number} score From 0 to 1.
 * @returns {number}
 */
export function scoreFill(score) {
  if (score >= 1) return 1;
  if (score <= 0) return 0;
  return LEAST_FILL + SCORE_FILL * score;
}

/**
 * True if a score cell with `score` has the full gradient, and so the text color for the gradient.
 * @param {number} score From 0 to 1.
 * @returns {boolean}
 */
export function isFullScore(score) {
  return score >= 1;
}
