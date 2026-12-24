import { describe, expect, test } from 'vitest';
import {
  GoalMark,
  NumberGoal,
  NumberMetric,
  OTHER_GROUP,
  CheckMetric,
  goalMark,
  groupOf,
  metricsOf,
} from './metric.js';

describe('Metric', () => {
  const goal8 = new NumberGoal({ atLeast: 8 });
  const water = new NumberMetric({
    id: 'water',
    name: 'Water',
    icon: 'water_drop',
    goal: goal8,
    isCount: true,
    group: 'habits',
  });
  const weight = new NumberMetric({
    id: 'weight',
    name: 'Weight',
    icon: 'monitor_weight',
    goal: goal8,
    group: 'body',
  });
  const read = new CheckMetric({ id: 'read', name: 'Read', icon: 'menu_book' });

  test('a number goal gives 1 if the value reaches the target', () => {
    const atLeast = new NumberGoal({ atLeast: 8 });
    expect([8, 12].map((v) => atLeast.points(v))).toEqual([1, 1]);
    const atMost = new NumberGoal({ atMost: 80 });
    expect([80, 79.5].map((v) => atMost.points(v))).toEqual([1, 1]);
  });

  test('at least above 0 gives the part of the way from 0, and the other goals give 1 or 0', () => {
    expect(
      [6, 0, -1].map((v) => new NumberGoal({ atLeast: 8 }).points(v)),
    ).toEqual([0.75, 0, 0]);
    expect(
      [80.1, 84].map((v) => new NumberGoal({ atMost: 80 }).points(v)),
    ).toEqual([0, 0]);
    expect(new NumberGoal({ atLeast: 0 }).points(-1)).toBe(0);
    expect(new NumberGoal({ atLeast: -5 }).points(-6)).toBe(0);
  });

  test('between gives 1 in the range, and out of it 1 only if the value is nearer to the range than the value before', () => {
    const sleep = new NumberGoal({ atLeast: 7, atMost: 9 });
    expect([7, 8, 9].map((v) => sleep.points(v))).toEqual([1, 1, 1]);
    expect([0, 6, 9.5, 12].map((v) => sleep.points(v))).toEqual([0, 0, 0, 0]);
    expect([5, 6.5, 10.5, 11].map((v) => sleep.points(v, 6))).toEqual([
      0, 1, 0, 0,
    ]);
    expect([9.5, 10, 11, 6, 6.5].map((v) => sleep.points(v, 10))).toEqual([
      1, 0, 0, 0, 1,
    ]);
    expect(sleep.points(8, 20)).toBe(1);
    expect([6, 8, 10].map((v) => sleep.isReachedBy(v))).toEqual([
      false,
      true,
      false,
    ]);
    expect([6, 8, 10].map((v) => sleep.isOverLimitBy(v))).toEqual([
      false,
      false,
      true,
    ]);
    expect([5, 8, 12].map((v) => sleep.distanceTo(v))).toEqual([2, 0, 3]);
    expect(new NumberGoal({ atLeast: -2, atMost: 3 }).points(-3, -4)).toBe(1);
  });

  test('at least and at most do not use the value before', () => {
    expect(new NumberGoal({ atLeast: 8 }).points(6, 2)).toBe(0.75);
    expect(new NumberGoal({ atMost: 2 }).points(3, 5)).toBe(0);
  });

  test('an x day reaches the goal yes and is over the limit no', () => {
    const coffee = new CheckMetric({
      id: 'coffee',
      name: 'Coffee',
      icon: 'coffee',
      goalIsYes: false,
    });
    expect([1, null].map((v) => goalMark(read, v))).toEqual([
      GoalMark.REACHED,
      GoalMark.NONE,
    ]);
    expect([1, null].map((v) => goalMark(coffee, v))).toEqual([
      GoalMark.OVER_LIMIT,
      GoalMark.NONE,
    ]);
  });

  test('a count reaches the target of at least and is over the target of at most', () => {
    expect([5, 8, 12].map((v) => goalMark(water, v))).toEqual([
      GoalMark.NONE,
      GoalMark.REACHED,
      GoalMark.REACHED,
    ]);
    // A value within a limit has no mark: the day is not over.
    const coffee = water.copy({ goal: new NumberGoal({ atMost: 2 }) });
    expect([0, 2, 3, 5].map((v) => goalMark(coffee, v))).toEqual([
      GoalMark.NONE,
      GoalMark.NONE,
      GoalMark.OVER_LIMIT,
      GoalMark.OVER_LIMIT,
    ]);
  });

  test('a count of between reaches the target from the lowest, and is over the limit above the highest', () => {
    const coffee = water.copy({
      goal: new NumberGoal({ atLeast: 1, atMost: 2 }),
    });
    expect([0, 1, 2, 3].map((v) => goalMark(coffee, v))).toEqual([
      GoalMark.NONE,
      GoalMark.REACHED,
      GoalMark.REACHED,
      GoalMark.OVER_LIMIT,
    ]);
  });

  test('groupOf is other for a metric without group', () => {
    expect([water, weight, read].map(groupOf)).toEqual([
      'habits',
      'body',
      OTHER_GROUP,
    ]);
  });

  test('metricsOf gives the metrics of the group, or all metrics for null', () => {
    const all = [water, weight, read];
    expect(metricsOf(all, 'body')).toEqual([weight]);
    expect(metricsOf(all, OTHER_GROUP)).toEqual([read]);
    expect(metricsOf(all, 'sleep')).toEqual([]);
    expect(metricsOf(all, null)).toEqual(all);
  });

  test('copy changes only the given fields', () => {
    expect(water.copy({ name: 'Drinks' })).toStrictEqual(
      new NumberMetric({ ...water, name: 'Drinks' }),
    );
    expect(read.copy({ goalIsYes: false }).goalIsYes).toBe(false);
    expect(goal8.copy({ atMost: 10 })).toStrictEqual(
      new NumberGoal({ atLeast: 8, atMost: 10 }),
    );
  });
});
