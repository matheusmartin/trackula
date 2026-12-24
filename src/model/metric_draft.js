// The values of the metrics form, their checks, and the summaries of the
// metrics list.
import {
  formatNumber,
  formatPoints,
  formatTrimmed,
  withUnit,
} from './format.js';
import { CheckMetric, NumberGoal, NumberMetric } from './metric.js';
import { goalText } from './metric_cells.js';
import { InvalidMetricRow } from './metrics_table.js';
import { parseDecimal } from './number_input.js';
import { InvalidMetricException, cellText, parseMetricRow } from './parse.js';

/** @import { Day } from './day.js' */
/** @import { DeletedMetric } from './deleted_metric.js' */
/** @import { Metric } from './metric.js' */
/** @import { Cell } from './parse.js' */

/** The kind of a metric in the metrics form. */
export class MetricKind {
  /**
   * @param {string} name The name in capital letters. Example: `CHECK`.
   * @param {string} label
   * @param {string} cell The text of the `kind` cell.
   */
  constructor(name, label, cell) {
    this.name = name;
    this.label = label;
    this.cell = cell;
    Object.freeze(this);
  }

  static CHECK = new MetricKind('CHECK', 'Check', 'check');
  static NUMBER = new MetricKind('NUMBER', 'Number', 'number');
  static COUNT = new MetricKind('COUNT', 'Count', 'count');

  /** All kinds, in the order of the metrics form. */
  static entries = [MetricKind.CHECK, MetricKind.NUMBER, MetricKind.COUNT];
}

/**
 * The kind of `metric` in the metrics form.
 * @param {Metric} metric
 * @returns {MetricKind}
 */
export function kindOf(metric) {
  if (metric instanceof CheckMetric) return MetricKind.CHECK;
  return metric.isCount ? MetricKind.COUNT : MetricKind.NUMBER;
}

/**
 * True if a metric of kind `from` can change to the kind `to`. A metric with
 * values (`hasValues`) cannot change between `check` and the other kinds: its
 * values would become invalid. `number` and `count` use the same values.
 * @param {MetricKind} from
 * @param {MetricKind} to
 * @param {boolean} hasValues
 * @returns {boolean}
 */
export function canChangeKind(from, to, hasValues) {
  return (
    !hasValues || (from === MetricKind.CHECK) === (to === MetricKind.CHECK)
  );
}

/** The goal direction of a `number` or `count` metric in the metrics form. */
export class GoalDirection {
  /**
   * @param {string} name The name in capital letters. Example: `AT_LEAST`.
   * @param {string} label
   */
  constructor(name, label) {
    this.name = name;
    this.label = label;
    Object.freeze(this);
  }

  static AT_LEAST = new GoalDirection('AT_LEAST', 'At least');
  static AT_MOST = new GoalDirection('AT_MOST', 'At most');
  static BETWEEN = new GoalDirection('BETWEEN', 'Between');

  /** All directions, in the order of the metrics form. */
  static entries = [
    GoalDirection.AT_LEAST,
    GoalDirection.AT_MOST,
    GoalDirection.BETWEEN,
  ];
}

/**
 * The fields of the metrics form that can show an error. `TARGET` is the lowest
 * value of the direction `BETWEEN`.
 * @typedef {'NAME' | 'ICON' | 'STEP' | 'TARGET' | 'HIGHEST'} DraftField
 */

/** The fields of the metrics form that can show an error. */
export const DraftField = Object.freeze({
  NAME: 'NAME',
  ICON: 'ICON',
  STEP: 'STEP',
  TARGET: 'TARGET',
  HIGHEST: 'HIGHEST',
});

/** A Material Symbols name: lowercase letters, digits and `_`. */
const symbolName = /^[a-z0-9_]+$/;

/**
 * A number of a goal, as the user types it: an optional minus sign, and a
 * period or a comma for decimals.
 */
const goalNumber = /^-?\d+([.,]\d+)?$/;

/**
 * The fields of a {@link MetricDraft}. Each field is optional.
 * @typedef {object} MetricDraftFields
 * @property {string} [name] Empty by default.
 * @property {string} [icon] Empty by default.
 * @property {MetricKind} [kind] `CHECK` by default.
 * @property {string} [unit] Empty by default.
 * @property {string} [step] "1" by default.
 * @property {string} [group] Empty by default.
 * @property {boolean} [goalIsYes] True by default.
 * @property {GoalDirection} [direction] `AT_LEAST` by default.
 * @property {string} [target] Empty by default.
 * @property {string} [highest] Empty by default.
 */

/**
 * The result of {@link MetricDraft#check}: the metric, or else an error for
 * each field that is not valid.
 * @typedef {object} DraftCheck
 * @property {Metric | null} metric
 * @property {Map<DraftField, string>} errors
 */

/**
 * The values of the metrics form, as text, as the user types them.
 * {@link MetricDraft#check} makes the metric.
 */
export class MetricDraft {
  /** @param {MetricDraftFields} [fields] */
  constructor({
    name = '',
    icon = '',
    kind = MetricKind.CHECK,
    unit = '',
    step = '1',
    group = '',
    goalIsYes = true,
    direction = GoalDirection.AT_LEAST,
    target = '',
    highest = '',
  } = {}) {
    this.name = name;
    this.icon = icon;
    this.kind = kind;
    this.unit = unit;
    this.step = step;
    this.group = group;
    /**
     * True if the goal of a `check` metric is `yes`. False for a habit to stop,
     * for example smoking.
     */
    this.goalIsYes = goalIsYes;
    this.direction = direction;
    /**
     * The number of the goal: the target of `at least` and `at most`, and the
     * lowest value of `between`.
     */
    this.target = target;
    /**
     * The highest value of the direction `between`. The other directions do not
     * use it.
     */
    this.highest = highest;
    Object.freeze(this);
  }

  /**
   * A copy of this draft with other values in `changes`.
   * @param {MetricDraftFields} changes
   * @returns {MetricDraft}
   */
  copy(changes) {
    return new MetricDraft({ ...this, ...changes });
  }

  /**
   * True if `other` has the same values as this draft. Example: the form asks
   * before it discards the changes only if the draft is not equal to the draft
   * at the start.
   * @param {MetricDraft} other
   * @returns {boolean}
   */
  equals(other) {
    const keys = /** @type {(keyof MetricDraftFields)[]} */ (Object.keys(this));
    return keys.every((key) => this[key] === other[key]);
  }

  /**
   * The metric of the form with the id `id`, or an error for each field that is
   * not valid. The parser of the sheet also checks the metric, so that the app
   * writes only rows that it can read.
   *
   * Example: the name "Water", the icon `water_drop`, the kind count and the
   * goal at least 8 give the metric Water with the goal `at least 8`. An empty
   * target gives the error "Enter a number." for `DraftField.TARGET`.
   * @param {string} id
   * @returns {DraftCheck}
   */
  check(id) {
    /** @type {Map<DraftField, string>} */
    const errors = new Map();
    if (this.name.trim() === '') errors.set(DraftField.NAME, 'Enter a name.');
    const iconText = this.icon.trim();
    if (iconText === '') {
      errors.set(DraftField.ICON, 'Pick an icon.');
    } else if (!symbolName.test(iconText) && iconText.length > 16) {
      errors.set(
        DraftField.ICON,
        'The icon in the sheet is too long. Pick an icon.',
      );
    }
    const isNumber = this.kind !== MetricKind.CHECK;
    const parsedStep = isNumber ? parseDecimal(this.step) : 1;
    const stepValue = parsedStep !== null && parsedStep > 0 ? parsedStep : null;
    if (stepValue === null) {
      errors.set(DraftField.STEP, 'Enter a number above 0.');
    }
    let goal;
    if (isNumber) goal = goalTextOrEmpty(numberGoal(this, errors));
    else goal = this.goalIsYes ? 'yes' : 'no';
    if (errors.size > 0) return { metric: null, errors };

    /** @type {Map<string, Cell>} */
    const cells = new Map([
      ['name', this.name.trim()],
      ['kind', this.kind.cell],
      ['unit', isNumber ? this.unit.trim() : ''],
      ['step', isNumber && stepValue !== null ? stepValue : ''],
      ['group', this.group.trim()],
      ['icon', iconText],
      ['goal', goal],
    ]);
    try {
      return { metric: parseMetricRow(id, cells), errors: new Map() };
    } catch (e) {
      if (!(e instanceof InvalidMetricException)) throw e;
      return {
        metric: null,
        errors: new Map([[DraftField.TARGET, e.message]]),
      };
    }
  }

  /**
   * The number goal of the form, for the preview of its points. Null for a
   * `check` metric, or if a number of the goal is not valid.
   * @returns {NumberGoal | null}
   */
  previewGoal() {
    if (this.kind === MetricKind.CHECK) return null;
    return numberGoal(this, new Map());
  }
}

/**
 * The goal of the `number` or `count` metric of `draft`. Null if a number of
 * the goal is not valid: then it adds an error to `errors` for each invalid
 * field. Example: the direction between, the lowest 7 and the highest 7 give
 * the error "Enter a number above the lowest." for `DraftField.HIGHEST`.
 * @param {MetricDraft} draft
 * @param {Map<DraftField, string>} errors
 * @returns {NumberGoal | null}
 */
function numberGoal(draft, errors) {
  const value = goalNumberOf(draft.target);
  if (value === null) errors.set(DraftField.TARGET, 'Enter a number.');
  if (draft.direction !== GoalDirection.BETWEEN) {
    if (value === null) return null;
    return new NumberGoal(
      draft.direction === GoalDirection.AT_MOST
        ? { atMost: value }
        : { atLeast: value },
    );
  }
  const highest = goalNumberOf(draft.highest);
  if (highest === null) errors.set(DraftField.HIGHEST, 'Enter a number.');
  else if (value !== null && highest <= value) {
    errors.set(DraftField.HIGHEST, 'Enter a number above the lowest.');
  }
  if (value === null || highest === null || highest <= value) return null;
  return new NumberGoal({ atLeast: value, atMost: highest });
}

/**
 * The text of `goal` in the goal cell. Empty for no goal.
 * @param {NumberGoal | null} goal
 * @returns {string}
 */
function goalTextOrEmpty(goal) {
  return goal === null ? '' : goalText(goal);
}

/**
 * The number in `text`, as the user types a number of a goal. Null if `text` is
 * not such a number.
 * @param {string} text
 * @returns {number | null}
 */
function goalNumberOf(text) {
  const t = text.trim();
  return goalNumber.test(t) ? Number(t.replace(',', '.')) : null;
}

/**
 * The form values of `source`, to change it, to fix it or to restore it:
 *
 * - A {@link Metric}: its values, to change it.
 * - An {@link InvalidMetricRow}: the values that the app can read go in their
 *   fields. A goal that the app cannot read goes in the target field, so that
 *   the form shows the error. A `number` or `count` row without a goal gets an
 *   empty target, so that Save asks for one. A `check` row without a goal gets
 *   `yes`. A row of the old kind `yesno` gets the kind `check`.
 * - A {@link DeletedMetric}: the name comes from the id: `morning_teeth` gives
 *   "Morning teeth". The kind is `check` if all values are `x`, or the `yes`
 *   and `no` of old app versions. Else `number`. The target is empty: the user
 *   must enter the goal.
 * @param {Metric | InvalidMetricRow | DeletedMetric} source
 * @returns {MetricDraft}
 */
export function draftOf(source) {
  if (source instanceof CheckMetric || source instanceof NumberMetric) {
    return draftOfMetric(source);
  }
  if (source instanceof InvalidMetricRow) return draftOfRow(source);
  return draftOfDeleted(source);
}

/**
 * The form values of `metric`, to change it.
 * @param {Metric} metric
 * @returns {MetricDraft}
 */
function draftOfMetric(metric) {
  const base = new MetricDraft({
    name: metric.name,
    icon: metric.icon,
    kind: kindOf(metric),
    group: metric.group ?? '',
  });
  if (metric instanceof CheckMetric) {
    return base.copy({ goalIsYes: metric.goalIsYes });
  }
  const { atLeast, atMost } = metric.goal;
  const fields = { unit: metric.unit ?? '', step: formatTrimmed(metric.step) };
  if (atLeast !== null && atMost !== null) {
    return base.copy({
      ...fields,
      direction: GoalDirection.BETWEEN,
      target: formatTrimmed(atLeast),
      highest: formatTrimmed(atMost),
    });
  }
  if (atMost !== null) {
    return base.copy({
      ...fields,
      direction: GoalDirection.AT_MOST,
      target: formatTrimmed(atMost),
    });
  }
  return base.copy({
    ...fields,
    direction: GoalDirection.AT_LEAST,
    target: formatTrimmed(/** @type {number} */ (atLeast)),
  });
}

/**
 * The form values of the invalid row `row`, to fix it. See {@link draftOf}.
 * @param {InvalidMetricRow} row
 * @returns {MetricDraft}
 */
function draftOfRow(row) {
  /**
   * @param {string} name
   * @returns {string} The trimmed text of the cell in column `name`.
   */
  const text = (name) => cellText(row.cells.get(name) ?? null).trim();
  const kind =
    MetricKind.entries.find((k) => k.cell === text('kind').toLowerCase()) ??
    MetricKind.CHECK;
  const goalCell = row.cells.get('goal') ?? null;
  // The goal alone, in a row that is valid apart from the goal.
  let goal = null;
  try {
    goal = parseMetricRow(
      'x',
      new Map([
        ['kind', kind.cell],
        ['icon', 'x'],
        ['goal', goalCell],
      ]),
    );
  } catch (e) {
    if (!(e instanceof InvalidMetricException)) throw e;
  }
  const base =
    goal === null
      ? new MetricDraft({ kind, target: text('goal') })
      : draftOfMetric(goal);
  return base.copy({
    name: text('name'),
    icon: text('icon'),
    unit: text('unit'),
    step: text('step') || '1',
    group: text('group'),
  });
}

/**
 * The form values of the deleted metric `deleted`, to restore it. See
 * {@link draftOf}.
 * @param {DeletedMetric} deleted
 * @returns {MetricDraft}
 */
function draftOfDeleted(deleted) {
  const name = deleted.id.replaceAll('_', ' ').replaceAll('-', ' ');
  return new MetricDraft({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    kind: deleted.isCheck ? MetricKind.CHECK : MetricKind.NUMBER,
  });
}

/**
 * The kind, the unit and the group of `metric` for the metrics list, with " · "
 * between them. Examples: "Number · kg · Health", "Check".
 * @param {Metric} metric
 * @returns {string}
 */
export function metricSummary(metric) {
  const unit = metric instanceof NumberMetric ? metric.unit : null;
  return [kindOf(metric).label, unit, metric.group]
    .filter((part) => part !== null)
    .join(' · ');
}

/**
 * The kind and the unit of `metric`, for the title of its detail screen. The
 * goal shows only in the metric form. Examples: "Number · kg", "Check".
 * @param {Metric} metric
 * @returns {string}
 */
export function detailSummary(metric) {
  const unit = metric instanceof NumberMetric ? metric.unit : null;
  return [kindOf(metric).label, unit]
    .filter((part) => part !== null)
    .join(' · ');
}

/**
 * An example of the points of a goal: a value, its points and an optional note.
 * Example: value "95 kg after 100 kg", points "1 point", note "nearer to the
 * range".
 * @typedef {object} GoalExample
 * @property {string} value
 * @property {string} points
 * @property {string | null} note
 */

/**
 * Examples of the points of `goal`, for the metrics form. `unit` goes after
 * each value.
 *
 * Examples, as value → points: `at least 8` with the unit glasses gives "8
 * glasses or more" → "1 point", "4 glasses" → "0.5 points" and "0 glasses" → "0
 * points". `at most 2` gives "2 or less" → "1 point" and "More than 2" → "0
 * points". `between 80 and 90` with the unit kg gives "80 kg to 90 kg" → "1
 * point", "95 kg after 100 kg" → "1 point" with the note "nearer to the range",
 * "100 kg after 95 kg" → "0 points" and "Out of the range with no value before"
 * → "0 points".
 * @param {NumberGoal} goal
 * @param {string | null} unit
 * @returns {GoalExample[]}
 */
export function goalExamples(goal, unit) {
  /**
   * @param {number} x
   * @returns {string} The value with 2 decimals at most, and the unit.
   */
  const value = (x) => withUnit(formatNumber(x, 2), unit);
  /**
   * @param {string} text
   * @param {number} points
   * @param {string | null} [note]
   * @returns {GoalExample}
   */
  const example = (text, points, note = null) => ({
    value: text,
    points: formatPoints(points),
    note,
  });
  const { atLeast, atMost } = goal;
  if (atLeast !== null && atMost !== null) {
    const nearer = atMost + (atMost - atLeast) / 2;
    const farther = atMost + (atMost - atLeast);
    return [
      example(`${value(atLeast)} to ${value(atMost)}`, 1),
      example(
        `${value(nearer)} after ${value(farther)}`,
        1,
        'nearer to the range',
      ),
      example(`${value(farther)} after ${value(nearer)}`, 0),
      example('Out of the range with no value before', 0),
    ];
  }
  if (atMost !== null) {
    return [
      example(`${value(atMost)} or less`, 1),
      example(`More than ${value(atMost)}`, 0),
    ];
  }
  if (atLeast === null) return [];
  const below =
    atLeast > 0
      ? [example(value(atLeast / 2), 0.5), example(value(0), 0)]
      : [example(`Less than ${value(atLeast)}`, 0)];
  return [example(`${value(atLeast)} or more`, 1), ...below];
}

/**
 * The values of the deleted metric `deleted`, for the metrics list. Examples:
 * "142 values · last on 30 Oct", "No values".
 * @param {DeletedMetric} deleted
 * @param {(day: Day) => string} dayText The text of a day. Example:
 *     `(d) => dayText(d, today)`.
 * @returns {string}
 */
export function deletedSummary(deleted, dayText) {
  if (deleted.values === 0) return 'No values';
  const count = deleted.values === 1 ? '1 value' : `${deleted.values} values`;
  return deleted.lastDay === null
    ? count
    : `${count} · last on ${dayText(deleted.lastDay)}`;
}
