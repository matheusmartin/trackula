// The metrics of the `Metrics` tab, their goals and their groups. See
// docs/data-model.md.

/**
 * A row of the `Metrics` tab: a {@link CheckMetric} or a {@link NumberMetric}.
 * See docs/data-model.md. Check the kind with `instanceof`. Both kinds have the
 * fields `id`, `name`, `icon` and `group`.
 * @typedef {CheckMetric | NumberMetric} Metric
 */

/**
 * The `Log` value of a check metric on a day when the thing occurred. A day
 * without it has no value.
 */
export const CHECK_VALUE = 'x';

/**
 * The fields of a {@link CheckMetric}.
 * @typedef {object} CheckMetricFields
 * @property {string} id
 * @property {string} name
 * @property {string} icon
 * @property {string | null} [group] Null by default.
 * @property {boolean} [goalIsYes] True by default.
 */

/**
 * A thing that occurs or does not occur on a day. Kind `check`. The value of a
 * day is `x` if it occurred, else the day has no value. Example: Meditate `x`
 * on 1 Oct. The goal tells if `x` is good: see `goalIsYes`.
 */
export class CheckMetric {
  /** @param {CheckMetricFields} fields */
  constructor({ id, name, icon, group = null, goalIsYes = true }) {
    this.id = id;
    this.name = name;
    /** A Material Symbols name, such as `water_drop`, or an emoji. Required. */
    this.icon = icon;
    this.group = group;
    /**
     * True if the goal is `yes`: a day with `x` is good. False if the goal is
     * `no`: a day without `x` is good, for a habit to stop, for example
     * smoking.
     */
    this.goalIsYes = goalIsYes;
    Object.freeze(this);
  }

  /**
   * A copy of this metric with other values in `changes`.
   * @param {Partial<CheckMetricFields>} changes
   * @returns {CheckMetric}
   */
  copy(changes) {
    return new CheckMetric({ ...this, ...changes });
  }
}

/**
 * The fields of a {@link NumberMetric}.
 * @typedef {object} NumberMetricFields
 * @property {string} id
 * @property {string} name
 * @property {string} icon
 * @property {NumberGoal} goal
 * @property {string | null} [unit] Null by default.
 * @property {number} [step] 1 by default.
 * @property {boolean} [isCount] False by default.
 * @property {string | null} [group] Null by default.
 */

/**
 * A quantity or a measurement. Kinds `number` and `count`. One value per day,
 * for example a weight or a day total.
 */
export class NumberMetric {
  /** @param {NumberMetricFields} fields */
  constructor({
    id,
    name,
    icon,
    goal,
    unit = null,
    step = 1,
    isCount = false,
    group = null,
  }) {
    this.id = id;
    this.name = name;
    /** A Material Symbols name, such as `water_drop`, or an emoji. Required. */
    this.icon = icon;
    /**
     * The day goal. Required: it gives the points of the metric in the score.
     */
    this.goal = goal;
    this.unit = unit;
    this.step = step;
    /**
     * True if the metric is kind `count`: the same as `number`, but the chart
     * shows bars from 0 instead of a line.
     */
    this.isCount = isCount;
    this.group = group;
    Object.freeze(this);
  }

  /**
   * A copy of this metric with other values in `changes`.
   * @param {Partial<NumberMetricFields>} changes
   * @returns {NumberMetric}
   */
  copy(changes) {
    return new NumberMetric({ ...this, ...changes });
  }
}

/**
 * The fields of a {@link NumberGoal}. At least one of them is not null.
 * @typedef {object} NumberGoalFields
 * @property {number | null} [atLeast] Null by default.
 * @property {number | null} [atMost] Null by default.
 */

/**
 * The goal of a {@link NumberMetric}: at least `atLeast`, at most `atMost`, or
 * both, as in the goal cell `between 7 and 9`. It gives the points of a day,
 * from 0 to 1. See {@link NumberGoal#points} and docs/data-model.md.
 *
 * Examples: `at least 8` gives `atLeast` 8. `at most 80` gives `atMost` 80.
 * `between 7 and 9` gives `atLeast` 7 and `atMost` 9.
 */
export class NumberGoal {
  /** @param {NumberGoalFields} fields */
  constructor({ atLeast = null, atMost = null }) {
    /**
     * The lowest value that reaches the goal. Null if the goal has no lowest
     * value.
     */
    this.atLeast = atLeast;
    /**
     * The highest value that reaches the goal: a limit. Null if the goal has no
     * highest value.
     */
    this.atMost = atMost;
    Object.freeze(this);
  }

  /**
   * True if `value` reaches the goal. The goal values themselves reach it.
   * Example: `between 7 and 9`: 7, 8 and 9 reach it, 6 and 10 do not.
   * @param {number} value
   * @returns {boolean}
   */
  isReachedBy(value) {
    return (
      (this.atLeast === null || value >= this.atLeast) &&
      !this.isOverLimitBy(value)
    );
  }

  /**
   * True if `value` is above the highest value of the goal. Example:
   * `at most 2`: 3 is over the limit.
   * @param {number} value
   * @returns {boolean}
   */
  isOverLimitBy(value) {
    return this.atMost !== null && value > this.atMost;
  }

  /**
   * True if the goal has a lowest and a highest value, as in the goal cell
   * `between 7 and 9`.
   * @returns {boolean}
   */
  get isRange() {
    return this.atLeast !== null && this.atMost !== null;
  }

  /**
   * The distance from `value` to the values that reach the goal. 0 if `value`
   * reaches the goal. Example: `between 80 and 90`: 93 gives 3, 78 gives 2, 85
   * gives 0.
   * @param {number} value
   * @returns {number}
   */
  distanceTo(value) {
    if (this.atLeast !== null && value < this.atLeast) {
      return this.atLeast - value;
    }
    if (this.atMost !== null && value > this.atMost) return value - this.atMost;
    return 0;
  }

  /**
   * The points of `value`, from 0 to 1. `previous` is the last value before it,
   * or null if there is none. A value that reaches the goal gives 1.
   *
   * - A range (`between`): a value out of the range gives 1 if it is nearer to
   *   the range than `previous`, else 0. So a value that moves to the range
   *   gives 1. The first value and a value at the same distance give 0.
   * - Else a value above `atMost` gives 0. A value below `atLeast` gives the
   *   part of the way from 0 to `atLeast`. If `atLeast` is 0 or less, it gives
   *   0. These goals do not use `previous`.
   *
   * Examples: `at least 8`: 6 gives 0.75. `at most 80`: 82.1 gives 0.
   * `between 80 and 90`: 112.6 after 112.75 gives 1, 113.4 after 112.6 gives 0,
   * 85 gives 1.
   * @param {number} value
   * @param {number | null} [previous] Null by default.
   * @returns {number}
   */
  points(value, previous = null) {
    if (this.isReachedBy(value)) return 1;
    if (this.isRange) {
      return previous !== null &&
        this.distanceTo(value) < this.distanceTo(previous)
        ? 1
        : 0;
    }
    if (
      this.isOverLimitBy(value) ||
      this.atLeast === null ||
      this.atLeast <= 0
    ) {
      return 0;
    }
    return Math.max(0, value / this.atLeast);
  }

  /**
   * A copy of this goal with other values in `changes`.
   * @param {Partial<NumberGoalFields>} changes
   * @returns {NumberGoal}
   */
  copy(changes) {
    return new NumberGoal({ ...this, ...changes });
  }
}

/**
 * The mark of a day value on a Today tile. See {@link goalMark}.
 * @typedef {'NONE' | 'REACHED' | 'OVER_LIMIT'} GoalMark
 */

/**
 * The marks of a day value on a Today tile. `NONE`: no mark. `REACHED`: the
 * value reaches a target, the goal `yes`, `at least` or `between`, and the tile
 * shows a check mark. `OVER_LIMIT`: the value is over a limit, the goal `no`,
 * `at most` or `between`, and the tile shows a warning sign.
 */
export const GoalMark = Object.freeze({
  NONE: 'NONE',
  REACHED: 'REACHED',
  OVER_LIMIT: 'OVER_LIMIT',
});

/**
 * The {@link GoalMark} of `value`, the value of a day of `metric`. Null is no
 * value. The goal `yes` or `at least` is a target, and the goal `no` or
 * `at most` is a limit. The goal `between` is a target and a limit. A value
 * within a limit gets no mark: the day is not over.
 *
 * Examples: Water `at least 8`: 8 gives `REACHED`, 5 gives `NONE`. Coffee `no`:
 * `x` (1) gives `OVER_LIMIT`. Coffee `at most 2`: 1 gives `NONE`, 3 gives
 * `OVER_LIMIT`. Coffee `between 1 and 2`: 0 gives `NONE`, 1 gives `REACHED`, 3
 * gives `OVER_LIMIT`.
 * @param {Metric} metric
 * @param {number | null} value
 * @returns {GoalMark}
 */
export function goalMark(metric, value) {
  if (value == null) return GoalMark.NONE;
  // `x` reaches the goal `yes`, and is over the limit `no`.
  if (metric instanceof CheckMetric) {
    return metric.goalIsYes ? GoalMark.REACHED : GoalMark.OVER_LIMIT;
  }
  const goal = metric.goal;
  if (goal.isOverLimitBy(value)) return GoalMark.OVER_LIMIT;
  if (goal.atLeast !== null && goal.isReachedBy(value)) return GoalMark.REACHED;
  return GoalMark.NONE;
}

/** The group of the metrics without a group. */
export const OTHER_GROUP = 'other';

/**
 * The group of `metric`, for the group filter. A metric without a group is in
 * {@link OTHER_GROUP}.
 * @param {Metric} metric
 * @returns {string}
 */
export function groupOf(metric) {
  return metric.group ?? OTHER_GROUP;
}

/**
 * The metrics of `metrics` in `group`, in the same order. Null `group`: all
 * metrics. Example: the group "habits" gives the metrics that the group filter
 * shows, and that give the points of the group score.
 * @param {Metric[]} metrics
 * @param {string | null} group
 * @returns {Metric[]}
 */
export function metricsOf(metrics, group) {
  return group === null ? metrics : metrics.filter((m) => groupOf(m) === group);
}
