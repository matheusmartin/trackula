import { describe, expect, test } from 'vitest';
import { Day } from './Day.js';
import { metricDayKey } from './LogEntry.js';
import { CheckMetric, NumberGoal, NumberMetric } from './Metric.js';
import { metricsHeader, parseLog, parseMetrics } from './Parse.js';
import {
  SCORE_HEADER,
  dayScores,
  groupParts,
  groupScores,
  metricPoints,
  pointsByMetric,
  pointsOf,
  scoreColumn,
  staleScoreCells,
  valueBefore,
} from './Score.js';
import { byId, meditate, rows } from './testing/Fixtures.js';

/** @import { Cell } from './Parse.js' */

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
  const smoke = new CheckMetric({ id: 'smoke', name: 'Smoke', icon: 'smoking_rooms', goalIsYes: false });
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
    expect([6, 12, -3].map((v) => metricPoints(water, v))).toEqual([0.75, 1, 0]);
    expect([82.1, 79.5, 60].map((v) => metricPoints(weight, v))).toEqual([0, 1, 0]);
    expect([81, 83, 70].map((v) => metricPoints(weight, v, 82.1))).toEqual([1, 0, 0]);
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
    // Sep 27 is the first value: 0. Sep 28 is nearer than 84: 1. Sep 29 has no value: no points, and Sep 30 compares
    // with Sep 28. Oct 1 is in the range: 1. Oct 2 is farther than 79: 0.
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
    expect([d29, d30, oct1, oct2].map((d) => valueBefore(values, d))).toEqual([null, 5, 5, 3]);
  });

  /** Sep 29: weight 82.1, water 6, meditate x. Sep 30: weight 78. Smoke has no values. */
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
    // Without today, only the days with a row. Smoke has the goal no and no values: each day without x gives 1.
    expect(pointsByMetric(dayMetrics, dayLog).get('smoke')).toEqual(
      new Map([
        [d29, 1],
        [d30, 1],
      ]),
    );
  });

  test('a check or count metric counts from the first value of the log, also before its own first value', () => {
    const log = parseLog(
      rows(['date', 'weight', 'meditate'], ['2026-09-28', 82], ['2026-09-30', '', 'x']),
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
    // The first value of the log, not of the metrics: the same days for one metric alone.
    expect(pointsByMetric([meditate], log, d30)).toEqual(new Map([['meditate', points.get('meditate')]]));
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
      rows(['date', 'coffee', 'smoke'], ['2026-09-28', 1, ''], ['2026-09-29'], ['2026-09-30', 3, 'x']),
      byId(coffee, smoke),
    ).table;
    // 0 coffees on Sep 29 reach the goal at most 2. 3 coffees do not.
    const points = pointsByMetric([coffee, smoke], log, d30);
    const expected = new Map([
      [d28, 1],
      [d29, 1],
      [d30, 0],
    ]);
    expect(points.get('coffee')).toEqual(expected);
    expect(points.get('smoke')).toEqual(expected);
    // 0 coffees on Sep 29 and 3 coffees on Sep 30 are farther from between 1 and 2 than 1 coffee on Sep 28.
    const between = coffee.copy({ goal: new NumberGoal({ atLeast: 1, atMost: 2 }) });
    expect(pointsByMetric([between], log).get('coffee')).toEqual(
      new Map([
        [d28, 1],
        [d29, 0],
        [d30, 0],
      ]),
    );
  });

  test('a row after today counts, but the days before it do not', () => {
    const log = parseLog(rows(['date', 'meditate'], ['2026-09-29', 'x'], ['2026-10-10']), byId(meditate)).table;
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
    const log = parseLog(rows(['date', 'meditate'], ['2026-09-29', 'x']), byId(meditate, water, weight)).table;
    expect([...pointsByMetric([weight, water, meditate], log, oct1).keys()]).toEqual(['water', 'meditate']);
    const empty = parseLog(rows(['date', 'meditate'], ['2026-09-29']), byId(meditate, water)).table;
    expect(pointsByMetric([water, meditate], empty, oct1)).toEqual(new Map());
  });

  test('pointsByMetric counts a number metric only on the days with a value', () => {
    const points = /** @type {Map<Day, number>} */ (pointsByMetric(dayMetrics, dayLog, oct2).get('weight'));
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
    // Weight 0, water 0.75, meditate 1 and smoke 1. Then weight 1, smoke 1 (no x) and 0 for the others.
    expect(dayScores(pointsByMetric(dayMetrics, dayLog))).toEqual(
      new Map([
        [d29, 68.8],
        [d30, 50],
      ]),
    );
  });

  test('a day without a row has the score 0 after the first value', () => {
    const log = parseLog(rows(['date', 'meditate'], ['2026-09-29', 'x']), byId(meditate)).table;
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
    // Water 5 (0.625) on Sep 29 and 2 (0.25) on Sep 30.
    expect(dayScores(pointsByMetric(dayMetrics, dayLog, null, pending))).toEqual(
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
    const log = parseLog(rows(['date', 'water'], ['2026-09-29', 3]), byId(water, meditate)).table;
    expect(dayScores(pointsByMetric([water, meditate], log, null, pending))).toEqual(new Map());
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
      rows(['date', 'weight', 'meditate'], ['2026-09-29', 79, 'x'], ['2026-09-29', '', 'x']),
      byId(weight, meditate),
    ).table;
    expect(dayScores(pointsByMetric([weight, meditate], duplicate))).toEqual(new Map([[d29, 100]]));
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
    const groups = groupScores(grouped, ['body', 'habits'], pointsByMetric(grouped, dayLog));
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
    const parts = groupParts(grouped, ['body', 'habits'], pointsByMetric(grouped, dayLog));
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
    expect([...parts.values()].reduce((sum, days) => sum + /** @type {number} */ (days.get(d30)), 0)).toBe(50);
  });

  test('staleScoreCells finds the score cells that do not show the score of their day', () => {
    const cells = staleScoreCells(
      rows(
        ['date', 'water', 'meditate', 'Score'],
        ['2026-09-26', '', '', ''],
        ['2026-09-27', 4, 'x', 75],
        ['2026-09-28', 8, 'x', 3],
        ['2026-09-29', 2, ''],
        ['2026-09-30', '', '', 5],
        ['2026-10-01', '', '', ''],
        ['2026-10-02', 4, '', 'x'],
        ['bad date', 1, 'x', 2],
        ['2026-10-03'],
      ),
      [water, meditate],
      3,
    );
    // Sep 26 is before the first value: no score. Sep 30 and Oct 3 have only a date: 0.
    expect(cells).toEqual([
      { row: 4, score: 100 },
      { row: 5, score: 12.5 },
      { row: 6, score: 0 },
      { row: 7, score: 0 },
      { row: 8, score: 25 },
      { row: 9, score: null },
      { row: 10, score: 0 },
    ]);
  });

  test('a past value or a goal change in the sheet makes the score stale', () => {
    const metrics = [water, meditate];
    const header = ['date', 'water', 'meditate', 'Score'];
    const sheet = rows(header, ['2026-09-29', 4, 'x', 75]);
    expect(staleScoreCells(sheet, metrics, 3)).toEqual([]);

    const edited = rows(header, ['2026-09-29', 8, 'x', 75]);
    expect(staleScoreCells(edited, metrics, 3)).toEqual([{ row: 2, score: 100 }]);

    expect(staleScoreCells(sheet, [water, meditateNo], 3)).toEqual([{ row: 2, score: 25 }]);
  });

  test('a changed number value changes only the score of its own day', () => {
    /** @type {Cell[][]} */
    const sheet = [
      ['date', 'weight', 'Score'],
      ['2026-09-28', 83, 0],
      ['2026-09-29', 78, 100],
    ];
    expect(staleScoreCells(sheet, [weight], 2)).toEqual([]);
    sheet[1] = ['2026-09-28', 79, 0];
    expect(staleScoreCells(sheet, [weight], 2)).toEqual([{ row: 2, score: 100 }]);
  });

  test('each row of a day with more than one row gets the score of the day', () => {
    expect(
      staleScoreCells(rows(['date', 'water', 'Score'], ['2026-09-29', 8, ''], ['2026-09-29', 4, '']), [water], 2),
    ).toEqual([
      { row: 2, score: 50 },
      { row: 3, score: 50 },
    ]);
  });

  test('staleScoreCells replaces a score stored as text with the number', () => {
    expect(
      staleScoreCells(rows(['date', 'water', 'Score'], ['2026-09-29', 4, '50'], ['2026-09-30', '', ' ']), [water], 2),
    ).toEqual([
      { row: 2, score: 50 },
      { row: 3, score: 0 },
    ]);
  });

  test('staleScoreCells replaces a checkbox value with the score', () => {
    expect(
      staleScoreCells(rows(['date', 'water', 'Score'], ['2026-09-29', '', false], ['2026-09-30', 4, true]), [water], 2),
    ).toEqual([
      { row: 2, score: null },
      { row: 3, score: 50 },
    ]);
  });

  test('scoreColumn finds the score header, not a metric id', () => {
    expect(scoreColumn(['date', 'score', ' Score '])).toBe(2);
    expect(scoreColumn(['date', 'water'])).toBeNull();
  });

  test('a metric row with the score header is not a valid metric, so no metric can be the score', () => {
    const p = parseMetrics(rows(metricsHeader, [SCORE_HEADER, 'Score', 'count', '', '', '', 'star']));
    expect(p.items).toEqual([]);
  });
});
