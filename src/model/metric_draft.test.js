import { describe, expect, test } from 'vitest';
import { Day } from './day.js';
import { dayText } from './format.js';
import { CheckMetric, NumberGoal, NumberMetric } from './metric.js';
import {
  DraftField,
  GoalDirection,
  MetricDraft,
  MetricKind,
  canChangeKind,
  deletedSummary,
  detailSummary,
  draftOf,
  goalExamples,
  metricSummary,
} from './metric_draft.js';
import { metricsHeader, parseMetrics } from './parse.js';
import { rows } from './testing/fixtures.js';

describe('MetricDraft', () => {
  const water = new MetricDraft({
    name: ' Water ',
    icon: 'water_drop',
    kind: MetricKind.COUNT,
    unit: 'glasses',
    step: '1',
    group: 'Nutrition',
    target: '8',
  });

  test('a valid draft gives the metric', () => {
    const check = water.check('water');
    expect(check.errors).toEqual(new Map());
    expect(check.metric).toStrictEqual(
      new NumberMetric({
        id: 'water',
        name: 'Water',
        icon: 'water_drop',
        unit: 'glasses',
        isCount: true,
        goal: new NumberGoal({ atLeast: 8 }),
        group: 'Nutrition',
      }),
    );
  });

  test('a draft with empty and invalid fields gives an error for each field', () => {
    const draft = new MetricDraft({
      kind: MetricKind.NUMBER,
      step: '0',
      target: 'lots',
      highest: 'x',
    });
    const check = draft.copy({ direction: GoalDirection.BETWEEN }).check('w');
    expect(check.metric).toBeNull();
    expect(new Set(check.errors.keys())).toEqual(
      new Set([
        DraftField.NAME,
        DraftField.ICON,
        DraftField.STEP,
        DraftField.TARGET,
        DraftField.HIGHEST,
      ]),
    );
    expect(check.errors.get(DraftField.TARGET)).toBe('Enter a number.');
    // Only between uses the highest value.
    expect(draft.check('w').errors.has(DraftField.HIGHEST)).toBe(false);
  });

  test('a between goal gives the metric, and its highest value must be above the lowest', () => {
    const sleep = water.copy({
      direction: GoalDirection.BETWEEN,
      target: '7',
      highest: '9',
    });
    expect(
      /** @type {NumberMetric} */ (sleep.check('w').metric).goal,
    ).toStrictEqual(new NumberGoal({ atLeast: 7, atMost: 9 }));
    for (const highest of ['7', '6.5']) {
      const check = sleep.copy({ highest }).check('w');
      expect(check.errors).toEqual(
        new Map([[DraftField.HIGHEST, 'Enter a number above the lowest.']]),
      );
    }
  });

  test('at most gives a goal with only a highest value', () => {
    const coffee = water.copy({
      direction: GoalDirection.AT_MOST,
      target: '2',
      highest: '9',
    });
    expect(
      /** @type {NumberMetric} */ (coffee.check('w').metric).goal,
    ).toStrictEqual(new NumberGoal({ atMost: 2 }));
  });

  test('a long text is not an icon', () => {
    expect(
      water
        .copy({ icon: 'A long text icon!' })
        .check('w')
        .errors.has(DraftField.ICON),
    ).toBe(true);
    expect(water.copy({ icon: '💧' }).check('w').errors).toEqual(new Map());
  });

  test('a decimal in a goal can have a comma', () => {
    const count = water.copy({ target: '7,5' }).check('w').metric;
    expect(count).toBeInstanceOf(NumberMetric);
    expect(/** @type {NumberMetric} */ (count).goal).toStrictEqual(
      new NumberGoal({ atLeast: 7.5 }),
    );
  });

  test('a check draft has no unit, no step and no number goal', () => {
    const draft = water.copy({
      kind: MetricKind.CHECK,
      step: 'bad',
      target: 'bad',
      goalIsYes: false,
    });
    expect(draft.check('smoke').metric).toStrictEqual(
      new CheckMetric({
        id: 'smoke',
        name: 'Water',
        icon: 'water_drop',
        group: 'Nutrition',
        goalIsYes: false,
      }),
    );
  });

  test('the draft of a metric gives the same metric back', () => {
    const metrics = [
      new NumberMetric({
        id: 'weight',
        name: 'Weight',
        icon: 'monitor_weight',
        goal: new NumberGoal({ atLeast: 75, atMost: 80 }),
        unit: 'kg',
        step: 0.1,
      }),
      new NumberMetric({
        id: 'waist',
        name: 'Waist',
        icon: 'straighten',
        goal: new NumberGoal({ atMost: 90 }),
        unit: 'cm',
        step: 0.5,
      }),
      new CheckMetric({
        id: 'teeth',
        name: 'Teeth',
        icon: 'dentistry',
        group: 'Hygiene',
        goalIsYes: false,
      }),
    ];
    for (const m of metrics) {
      expect(draftOf(m).check(m.id).metric, m.id).toStrictEqual(m);
    }
  });

  test('the draft of an invalid row keeps the values that the app can read', () => {
    const table = parseMetrics(
      rows(
        metricsHeader,
        ['walk', 'Walk', 'count', 'min', 10, 'Activities', '', 'at least 30'],
        ['run', 'Run', 'count', 'km', '', '', 'directions_run', 'lots'],
        ['fruit', 'Fruit', 'count', '', '', '', 'nutrition', 2],
      ),
    );
    const walk = draftOf(table.invalid[0]);
    expect(walk).toStrictEqual(
      new MetricDraft({
        name: 'Walk',
        kind: MetricKind.COUNT,
        unit: 'min',
        step: '10',
        group: 'Activities',
        target: '30',
      }),
    );
    const run = draftOf(table.invalid[1]);
    expect(run.target).toBe('lots');
    expect(run.icon).toBe('directions_run');
    // A number alone was at least in older app versions: the form saves it as
    // at least.
    const fruit = draftOf(table.invalid[2]);
    expect(fruit.direction).toBe(GoalDirection.AT_LEAST);
    expect(
      /** @type {NumberMetric} */ (fruit.check('fruit').metric).goal,
    ).toStrictEqual(new NumberGoal({ atLeast: 2 }));
  });

  test('the draft of a row without goal asks for the goal', () => {
    const table = parseMetrics(
      rows(
        metricsHeader,
        ['waist', 'Waist', 'number', 'cm', 0.5, '', 'straighten'],
        ['read', 'Read', 'check', '', '', '', 'menu_book', ''],
      ),
    );
    const waist = draftOf(table.invalid[0]);
    expect(waist.direction).toBe(GoalDirection.AT_LEAST);
    expect(waist.check('waist').errors.get(DraftField.TARGET)).toBe(
      'Enter a number.',
    );
    const read = draftOf(table.invalid[1]);
    expect(read.check('read').metric).toStrictEqual(
      new CheckMetric({
        id: 'read',
        name: 'Read',
        icon: 'menu_book',
        goalIsYes: true,
      }),
    );
  });

  test('the draft of a deleted metric has a name from the id', () => {
    const draft = draftOf({
      id: 'morning_teeth',
      values: 3,
      lastDay: null,
      isCheck: true,
    });
    expect(draft.name).toBe('Morning teeth');
    expect(draft.kind).toBe(MetricKind.CHECK);
    const steps = draftOf({
      id: 'steps',
      values: 3,
      lastDay: null,
      isCheck: false,
    });
    expect(steps.kind).toBe(MetricKind.NUMBER);
    expect(steps.check('steps').errors.get(DraftField.TARGET)).toBe(
      'Enter a number.',
    );
  });

  test('a new number draft without target gives an error', () => {
    const check = water.copy({ target: ' ' }).check('water');
    expect(check.metric).toBeNull();
    expect(check.errors).toEqual(
      new Map([[DraftField.TARGET, 'Enter a number.']]),
    );
  });

  test('a metric with values cannot change between check and the other kinds', () => {
    expect(canChangeKind(MetricKind.NUMBER, MetricKind.COUNT, true)).toBe(true);
    expect(canChangeKind(MetricKind.CHECK, MetricKind.COUNT, true)).toBe(false);
    expect(canChangeKind(MetricKind.CHECK, MetricKind.COUNT, false)).toBe(true);
  });

  test('the summaries show the kind, the unit and the group, but not the goal', () => {
    const goal = new NumberGoal({ atMost: 80 });
    const weight = new NumberMetric({
      id: 'weight',
      name: 'Weight',
      icon: 'monitor_weight',
      goal,
      unit: 'kg',
      group: 'Health',
    });
    expect(metricSummary(weight)).toBe('Number · kg · Health');
    expect(detailSummary(weight)).toBe('Number · kg');
    expect(
      detailSummary(
        new CheckMetric({ id: 'read', name: 'Read', icon: 'menu_book' }),
      ),
    ).toBe('Check');
    expect(
      metricSummary(
        new CheckMetric({ id: 'read', name: 'Read', icon: 'menu_book' }),
      ),
    ).toBe('Check');
  });

  test('the goal examples give the points of the values of each part of the goal', () => {
    /**
     * @param {import('./metric_draft.js').GoalExample[]} examples
     * @returns {string[]} Each example as "value: points (note)".
     */
    const texts = (examples) =>
      examples.map(
        ({ value, points, note }) =>
          `${value}: ${points}${note === null ? '' : ` (${note})`}`,
      );
    expect(
      texts(goalExamples(new NumberGoal({ atLeast: 8 }), 'glasses')),
    ).toEqual([
      '8 glasses or more: 1 point',
      '4 glasses: 0.5 points',
      '0 glasses: 0 points',
    ]);
    expect(texts(goalExamples(new NumberGoal({ atMost: 2 }), null))).toEqual([
      '2 or less: 1 point',
      'More than 2: 0 points',
    ]);
    expect(
      texts(goalExamples(new NumberGoal({ atLeast: 80, atMost: 90 }), 'kg')),
    ).toEqual([
      '80 kg to 90 kg: 1 point',
      '95 kg after 100 kg: 1 point (nearer to the range)',
      '100 kg after 95 kg: 0 points',
      'Out of the range with no value before: 0 points',
    ]);
    expect(
      texts(goalExamples(new NumberGoal({ atLeast: -2, atMost: 3 }), null)),
    ).toEqual([
      '−2 to 3: 1 point',
      '5.5 after 8: 1 point (nearer to the range)',
      '8 after 5.5: 0 points',
      'Out of the range with no value before: 0 points',
    ]);
    expect(texts(goalExamples(new NumberGoal({ atLeast: -2 }), null))).toEqual([
      '−2 or more: 1 point',
      'Less than −2: 0 points',
    ]);
  });

  test('the preview goal is the goal of valid numbers', () => {
    expect(water.previewGoal()).toStrictEqual(new NumberGoal({ atLeast: 8 }));
    const between = water.copy({
      direction: GoalDirection.BETWEEN,
      highest: '10',
    });
    expect(between.previewGoal()).toStrictEqual(
      new NumberGoal({ atLeast: 8, atMost: 10 }),
    );
    expect(between.copy({ highest: '8' }).previewGoal()).toBeNull();
    expect(water.copy({ target: '' }).previewGoal()).toBeNull();
    expect(water.copy({ kind: MetricKind.CHECK }).previewGoal()).toBeNull();
  });

  test('equals compares the values, not the objects', () => {
    expect(
      water.copy({ name: 'Tea' }).copy({ name: ' Water ' }).equals(water),
    ).toBe(true);
    expect(new MetricDraft().equals(new MetricDraft())).toBe(true);
    expect(water.copy({ kind: MetricKind.NUMBER }).equals(water)).toBe(false);
    expect(water.copy({ highest: '2' }).equals(water)).toBe(false);
  });

  test('the deleted summary gives the number of values and the last day, with its year if it is another year', () => {
    /**
     * The text of a day for `today`.
     * @param {Day} today
     * @returns {(day: Day) => string}
     */
    const textOn = (today) => (d) => dayText(d, today);
    const thisYear = textOn(Day.of(2026, 11, 28));
    expect(
      deletedSummary(
        { id: 's', values: 142, lastDay: Day.of(2026, 10, 30), isCheck: false },
        thisYear,
      ),
    ).toBe('142 values · last on 30 Oct');
    expect(
      deletedSummary(
        { id: 's', values: 1, lastDay: Day.of(2026, 10, 3), isCheck: false },
        thisYear,
      ),
    ).toBe('1 value · last on 3 Oct');
    expect(
      deletedSummary(
        { id: 's', values: 1, lastDay: Day.of(2026, 10, 3), isCheck: false },
        textOn(Day.of(2027, 1, 2)),
      ),
    ).toBe('1 value · last on 3 Oct 2026');
    expect(
      deletedSummary(
        { id: 's', values: 0, lastDay: null, isCheck: false },
        thisYear,
      ),
    ).toBe('No values');
  });
});
