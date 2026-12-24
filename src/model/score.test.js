import { describe, expect, test } from 'vitest';
import { Day } from './day.js';
import { metricDayKey } from './log_entry.js';
import { CheckMetric, NumberGoal, NumberMetric } from './metric.js';
import { parseLog } from './parse.js';
import {
  dayScores,
  groupParts,
  groupScores,
  metricPoints,
  pointsByMetric,
  pointsOf,
  valueBefore,
} from './score.js';
import { byId, meditate, rows } from './testing/fixtures.js';

describe('Score', () => {
  const weight = new NumberMetric({
    id: 'weight',
    name: 'Weight',
    icon: 'monitor_weight',
    unit: 'kg',
    step: 0.1,
    goal: new NumberGoal({ atLeast: 75, atMost: 80 }),
  });
  const water = new NumberMetric({
    id: 'water',
    name: 'Water',
    icon: 'water_drop',
    isCount: true,
    goal: new NumberGoal({ atLeast: 8 }),
  });
  const smoke = new CheckMetric({
    id: 'smoke',
    name: 'Smoke',
    icon: 'smoking_rooms',
    goalIsYes: false,
  });
  const meditateNo = meditate.copy({ goalIsYes: false });
  const d28 = Day.of(2026, 9, 28);
  const d29 = Day.of(2026, 9, 29);
  const d30 = Day.of(2026, 9, 30);
  const oct1 = Day.of(2026, 10, 1);
  const oct2 = Day.of(2026, 10, 2);

  test('metricPoints of a check metric gives 1 for x and the goal yes, or for no value and the goal no', () => {
    expect(metricPoints(meditate, 1)).toBe(1);
    expect(metricPoints(meditate, 0)).toBe(0);
    expect(metricPoints(smoke, 0)).toBe(1);
    expect(metricPoints(smoke, 1)).toBe(0);
  });

  test('metricPoints of a number and a count give the points of the goal', () => {
    expect([6, 12, -3].map((v) => metricPoints(water, v))).toEqual([
      0.75, 1, 0,
    ]);
    expect([82.1, 79.5, 60].map((v) => metricPoints(weight, v))).toEqual([
      0, 1, 0,
    ]);
    expect([81, 83, 70].map((v) => metricPoints(weight, v, 82.1))).toEqual([
      1, 0, 0,
    ]);
  });

  test('between gives 1 to a value out of the range if it is nearer to the range than the value before', () => {
    const log = parseLog(
      rows(
        ['date', 'weight'],
        ['2026-09-27', 84],
        ['2026-09-28', 83],
        ['2026-09-29'],
        ['2026-09-30', 83.5],
        ['2026-10-01', 79],
        ['2026-10-02', 70],
      ),
      byId(weight),
    ).table;
    // 27 Sep is the first value: 0. 28 Sep is nearer than 84: 1. 29 Sep has no
    // value: no points, and 30 Sep compares with 28 Sep. 1 Oct is in the range:
    // 1. 2 Oct is farther than 79: 0.
    expect(pointsByMetric([weight], log, oct2).get('weight')).toEqual(
      new Map([
        [Day.of(2026, 9, 27), 0],
        [d28, 1],
        [d30, 0],
        [oct1, 1],
        [oct2, 0],
      ]),
    );
  });

  test('valueBefore gives the value of the last day before a day', () => {
    const values = new Map([
      [oct1, 3],
      [d29, 5],
    ]);
    expect([d29, d30, oct1, oct2].map((d) => valueBefore(values, d))).toEqual([
      null,
      5,
      5,
      3,
    ]);
  });

  /**
   * 29 Sep: weight 82.1, water 6, meditate x. 30 Sep: weight 78. Smoke has no
   * values.
   */
  const dayMetrics = [weight, water, meditate, smoke];
  const dayLog = parseLog(
    rows(
      ['date', 'weight', 'water', 'meditate', 'smoke'],
      ['2026-09-29', 82.1, 6, 'x', ''],
      ['2026-09-30', 78, '', ''],
    ),
    byId(...dayMetrics),
  ).table;

  test('pointsByMetric gives the points of the check and count metrics from the first value to today', () => {
    const points = pointsByMetric(dayMetrics, dayLog, oct2);
    expect(points.get('water')).toEqual(
      new Map([
        [d29, 0.75],
        [d30, 0],
        [oct1, 0],
        [oct2, 0],
      ]),
    );
    expect(points.get('meditate')).toEqual(
      new Map([
        [d29, 1],
        [d30, 0],
        [oct1, 0],
        [oct2, 0],
      ]),
    );
    // Without today, only the days with a row. Smoke has the goal no and no
    // values: each day without x gives 1.
    expect(pointsByMetric(dayMetrics, dayLog).get('smoke')).toEqual(
      new Map([
        [d29, 1],
        [d30, 1],
      ]),
    );
  });

  test('a check or count metric counts from the first value of the log, also before its own first value', () => {
    const log = parseLog(
      rows(
        ['date', 'weight', 'meditate'],
        ['2026-09-28', 82],
        ['2026-09-30', '', 'x'],
      ),
      byId(weight, meditate, water, smoke),
    ).table;
    const points = pointsByMetric([weight, meditate, water, smoke], log, d30);
    expect(points.get('meditate')).toEqual(
      new Map([
        [d28, 0],
        [d29, 0],
        [d30, 1],
      ]),
    );
    expect(points.get('water')).toEqual(
      new Map([
        [d28, 0],
        [d29, 0],
        [d30, 0],
      ]),
    );
    expect(points.get('smoke')).toEqual(
      new Map([
        [d28, 1],
        [d29, 1],
        [d30, 1],
      ]),
    );
    // The first value of the log, not of the metrics: the same days for one
    // metric alone.
    expect(pointsByMetric([meditate], log, d30)).toEqual(
      new Map([['meditate', points.get('meditate')]]),
    );
  });

  test('a day without a value has the value 0: no x for a check metric, and 0 for a count', () => {
    const coffee = new NumberMetric({
      id: 'coffee',
      name: 'Coffee',
      icon: 'coffee',
      isCount: true,
      goal: new NumberGoal({ atMost: 2 }),
    });
    const log = parseLog(
      rows(
        ['date', 'coffee', 'smoke'],
        ['2026-09-28', 1, ''],
        ['2026-09-29'],
        ['2026-09-30', 3, 'x'],
      ),
      byId(coffee, smoke),
    ).table;
    // 0 coffees on 29 Sep reach the goal at most 2. 3 coffees do not.
    const points = pointsByMetric([coffee, smoke], log, d30);
    const expected = new Map([
      [d28, 1],
      [d29, 1],
      [d30, 0],
    ]);
    expect(points.get('coffee')).toEqual(expected);
    expect(points.get('smoke')).toEqual(expected);
    // 0 coffees on 29 Sep and 3 coffees on 30 Sep are farther from between 1
    // and 2 than 1 coffee on 28 Sep.
    const between = coffee.copy({
      goal: new NumberGoal({ atLeast: 1, atMost: 2 }),
    });
    expect(pointsByMetric([between], log).get('coffee')).toEqual(
      new Map([
        [d28, 1],
        [d29, 0],
        [d30, 0],
      ]),
    );
  });

  test('a row after today counts, but the days before it do not', () => {
    const log = parseLog(
      rows(['date', 'meditate'], ['2026-09-29', 'x'], ['2026-10-10']),
      byId(meditate),
    ).table;
    expect(pointsByMetric([meditate], log, oct1).get('meditate')).toEqual(
      new Map([
        [d29, 1],
        [d30, 0],
        [oct1, 0],
        [Day.of(2026, 10, 10), 0],
      ]),
    );
  });

  test('pointsByMetric leaves out a number metric without values, and a log without values gives no points', () => {
    const log = parseLog(
      rows(['date', 'meditate'], ['2026-09-29', 'x']),
      byId(meditate, water, weight),
    ).table;
    expect([
      ...pointsByMetric([weight, water, meditate], log, oct1).keys(),
    ]).toEqual(['water', 'meditate']);
    const empty = parseLog(
      rows(['date', 'meditate'], ['2026-09-29']),
      byId(meditate, water),
    ).table;
    expect(pointsByMetric([water, meditate], empty, oct1)).toEqual(new Map());
  });

  test('pointsByMetric counts a number metric only on the days with a value', () => {
    const points = /** @type {Map<Day, number>} */ (
      pointsByMetric(dayMetrics, dayLog, oct2).get('weight')
    );
    expect([...points.keys()]).toEqual([d29, d30]);
    expect([...points.values()]).toEqual([0, 1]);
  });

  test('dayScores is the average of the points as a percentage with 1 decimal', () => {
    const points = new Map([
      [
        'a',
        new Map([
          [d29, 1],
          [d30, 0],
        ]),
      ],
      ['b', new Map([[d29, 0.75]])],
      ['c', new Map([[d29, 0]])],
    ]);
    expect(dayScores(points)).toEqual(
      new Map([
        [d29, 58.3],
        [d30, 0],
      ]),
    );
    // Weight 0, water 0.75, meditate 1 and smoke 1. Then weight 1, smoke 1 (no
    // x) and 0 for the others.
    expect(dayScores(pointsByMetric(dayMetrics, dayLog))).toEqual(
      new Map([
        [d29, 68.8],
        [d30, 50],
      ]),
    );
  });

  test('a day without a row has the score 0 after the first value', () => {
    const log = parseLog(
      rows(['date', 'meditate'], ['2026-09-29', 'x']),
      byId(meditate),
    ).table;
    const scores = dayScores(pointsByMetric([meditate], log, oct1));
    expect(scores).toEqual(
      new Map([
        [d29, 100],
        [d30, 0],
        [oct1, 0],
      ]),
    );
    expect(scores.has(d28)).toBe(false);
  });

  test('dayScores includes the count taps that are not written yet', () => {
    const pending = new Map([
      [metricDayKey('water', d30), [{ delta: 1 }, { delta: 1 }]],
      [metricDayKey('water', d29), [{ delta: -1 }]],
    ]);
    // Water 5 (0.625) on 29 Sep and 2 (0.25) on 30 Sep.
    expect(
      dayScores(pointsByMetric(dayMetrics, dayLog, null, pending)),
    ).toEqual(
      new Map([
        [d29, 65.6],
        [d30, 56.3],
      ]),
    );
  });

  test('dayScores ignores taps on a check metric and removes a day that the taps empty', () => {
    const pending = new Map([
      [metricDayKey('meditate', d30), [{ delta: 1 }]],
      [metricDayKey('water', d29), [{ delta: -3 }]],
    ]);
    const log = parseLog(
      rows(['date', 'water'], ['2026-09-29', 3]),
      byId(water, meditate),
    ).table;
    expect(
      dayScores(pointsByMetric([water, meditate], log, null, pending)),
    ).toEqual(new Map());
  });

  test('a goal change changes the score', () => {
    expect(dayScores(pointsByMetric([meditateNo], dayLog))).toEqual(
      new Map([
        [d29, 0],
        [d30, 100],
      ]),
    );
  });

  test('a day with more than one row counts only the last row', () => {
    const duplicate = parseLog(
      rows(
        ['date', 'weight', 'meditate'],
        ['2026-09-29', 79, 'x'],
        ['2026-09-29', '', 'x'],
      ),
      byId(weight, meditate),
    ).table;
    expect(dayScores(pointsByMetric([weight, meditate], duplicate))).toEqual(
      new Map([[d29, 100]]),
    );
  });

  const grouped = [
    weight.copy({ group: 'body' }),
    water.copy({ group: 'habits' }),
    meditate.copy({ group: 'habits' }),
    smoke.copy({ group: 'habits' }),
  ];

  test('pointsOf gives the points of the metrics of a group', () => {
    const points = pointsByMetric(grouped, dayLog);
    expect([...pointsOf(grouped, 'body', points).keys()]).toEqual(['weight']);
    expect(pointsOf(grouped, null, points)).toEqual(points);
  });

  test('groupScores are the scores of the metrics of each group', () => {
    const groups = groupScores(
      grouped,
      ['body', 'habits'],
      pointsByMetric(grouped, dayLog),
    );
    expect(groups.get('body')).toEqual(
      new Map([
        [d29, 0],
        [d30, 100],
      ]),
    );
    expect(groups.get('habits')).toEqual(
      new Map([
        [d29, 91.7],
        [d30, 33.3],
      ]),
    );
  });

  test('groupParts add up to the score of the day', () => {
    const parts = groupParts(
      grouped,
      ['body', 'habits'],
      pointsByMetric(grouped, dayLog),
    );
    expect(parts.get('body')).toEqual(
      new Map([
        [d29, 0],
        [d30, 25],
      ]),
    );
    expect(parts.get('habits')).toEqual(
      new Map([
        [d29, 68.75],
        [d30, 25],
      ]),
    );
    expect(
      [...parts.values()].reduce(
        (sum, days) => sum + /** @type {number} */ (days.get(d30)),
        0,
      ),
    ).toBe(50);
  });
});
