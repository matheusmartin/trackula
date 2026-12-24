import { describe, expect, test } from 'vitest';
import { Day } from './day.js';
import { metricDayKey } from './log_entry.js';
import { parseLog } from './parse.js';
import { metricValues, nearestDay } from './summary.js';
import { byId, meditate, rows, water, weight } from './testing/fixtures.js';

describe('Summary', () => {
  const metrics = byId(weight, water, meditate);
  const d28 = Day.of(2026, 9, 28);
  const d29 = Day.of(2026, 9, 29);
  const d30 = Day.of(2026, 9, 30);

  test('metricValues gives the values of the metric: 1 for the x of a check metric', () => {
    const log = parseLog(
      rows(
        ['date', 'meditate', 'water'],
        ['2026-09-28', 'x', 8],
        ['2026-09-29', '', ''],
        ['2026-09-30', 'X', 5],
      ),
      metrics,
    ).table;
    expect(metricValues(water, log)).toEqual(
      new Map([
        [d28, 8],
        [d30, 5],
      ]),
    );
    expect(metricValues(meditate, log)).toEqual(
      new Map([
        [d28, 1],
        [d30, 1],
      ]),
    );
  });

  test('metricValues gives the value of the last row of a day, also if its cell is empty', () => {
    const log = parseLog(
      rows(
        ['date', 'water'],
        ['2026-09-28', 8],
        ['2026-09-28', 5],
        ['2026-09-29', 3],
        ['2026-09-29', ''],
      ),
      metrics,
    ).table;
    expect(metricValues(water, log)).toEqual(new Map([[d28, 5]]));
    expect(metricValues(water, log).get(d29) ?? null).toBe(
      log.valueAt('water', d29),
    );
  });

  test('metricValues adds the count taps that are not written yet', () => {
    const p = parseLog(
      rows(['date', 'water'], ['2026-09-29', 8], ['2026-09-30', 1]),
      metrics,
    );
    const pending = new Map([
      [metricDayKey('water', d29), [{ delta: 1 }, { delta: 1 }]],
      [metricDayKey('water', d30), [{ delta: -1 }]],
      [metricDayKey('weight', d29), [{ delta: 5 }]],
    ]);
    expect(metricValues(water, p.table, pending)).toEqual(new Map([[d29, 10]]));
  });

  test('nearestDay gives the nearest day before, else the nearest day after', () => {
    const days = [
      d29,
      Day.of(2026, 9, 25),
      Day.of(2026, 10, 3),
      Day.of(2026, 10, 1),
    ];
    expect(nearestDay(days, d30)).toBe(d29);
    expect(nearestDay(days, Day.of(2026, 9, 20))).toBe(Day.of(2026, 9, 25));
    expect(nearestDay([d30], d30)).toBeNull();
    expect(nearestDay([], d30)).toBeNull();
  });
});
