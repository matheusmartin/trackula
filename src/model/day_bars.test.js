import { describe, expect, test } from 'vitest';
import { Day } from './day.js';
import { StripKind, dayBars, weekBars } from './day_bars.js';

// 2026-09-28 is a Monday.
const mon = Day.of(2026, 9, 28);

describe('DayBars', () => {
  test('an x is a full bar with the points of its goal, and a day without x has no bar but its points', () => {
    const values = new Map([[mon, 1]]);
    // The goal no: x gives 0 points, a day without x 1 point.
    const points = new Map([
      [mon, 0],
      [mon.addDays(1), 1],
    ]);
    const bars = dayBars(StripKind.CHECK, values, points, mon, mon.addDays(2));
    expect(bars.map((b) => [b.height, b.points])).toEqual([
      [1, 0],
      [null, 1],
      [null, null],
    ]);
    expect(bars.every((b) => b.rated)).toBe(true);
  });

  test('a count goes from 0 to the highest count, and its colour is the points of the day', () => {
    const values = new Map([
      [mon, 4],
      [mon.addDays(1), 8],
      [mon.addDays(2), 0],
    ]);
    const points = new Map([
      [mon, 0.5],
      [mon.addDays(1), 1],
    ]);
    const bars = dayBars(StripKind.COUNT, values, points, mon, mon.addDays(2));
    expect(bars.map((b) => b.height)).toEqual([0.5, 1, 0.06]);
    expect(bars.map((b) => b.points)).toEqual([0.5, 1, 0]);
  });

  test('a number starts a little below the lowest value, and a score goes from 0 to 100', () => {
    const numbers = dayBars(
      StripKind.NUMBER,
      new Map([
        [mon, 80],
        [mon.addDays(1), 84],
      ]),
      new Map(),
      mon,
      mon.addDays(1),
    );
    // The floor is 80 - 0.6 = 79.4: 80 is 0.6 of 4.6.
    expect(numbers[0].height).toBeCloseTo(0.6 / 4.6);
    expect(numbers[1].height).toBe(1);
    const scores = dayBars(
      StripKind.SCORE,
      new Map([[mon, 64]]),
      new Map(),
      mon,
      mon,
    );
    expect([scores[0].height, scores[0].points]).toEqual([0.64, 0.64]);
  });

  test('Saturday and Sunday are weekend days', () => {
    const bars = dayBars(
      StripKind.SCORE,
      new Map(),
      new Map(),
      mon,
      mon.addDays(6),
    );
    expect(bars.map((b) => b.weekend)).toEqual([
      false,
      false,
      false,
      false,
      false,
      true,
      true,
    ]);
  });

  test('week bars average the days with a value, and the points of the days with points', () => {
    const values = new Map([
      [mon.addDays(-1), 4],
      [mon, 2],
      [mon.addDays(1), 6],
    ]);
    const points = new Map([
      [mon.addDays(-1), 1],
      [mon, 0],
      [mon.addDays(1), 0.5],
    ]);
    const weeks = weekBars(
      dayBars(StripKind.COUNT, values, points, mon.addDays(-1), mon.addDays(8)),
    );
    expect(weeks.map((w) => [w.start, w.end])).toEqual([
      [mon.addDays(-1), mon.addDays(-1)],
      [mon, mon.addDays(6)],
      [mon.addDays(7), mon.addDays(8)],
    ]);
    expect(weeks[1].height).toBeCloseTo((2 / 6 + 1) / 2);
    expect(weeks[1].points).toBe(0.25);
    expect(weeks[2].height).toBeNull();
    expect(weeks.every((w) => !w.weekend)).toBe(true);
  });

  test('a week of a check strip has the share of its days with x as its height', () => {
    const values = new Map([
      [mon, 1],
      [mon.addDays(2), 1],
    ]);
    const points = new Map(
      [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [
        mon.addDays(i),
        values.has(mon.addDays(i)) ? 1 : 0,
      ]),
    );
    const weeks = weekBars(
      dayBars(StripKind.CHECK, values, points, mon, mon.addDays(8)),
    );
    expect(weeks[0].height).toBeCloseTo(2 / 7);
    expect(weeks[0].points).toBeCloseTo(2 / 7);
    // Today is Tuesday: the week has 2 days, no x, and 1 day with points.
    expect([weeks[1].height, weeks[1].points]).toEqual([null, 0]);
  });
});
