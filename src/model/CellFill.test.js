import { describe, expect, test } from 'vitest';
import { isFilled, isFullScore, scoreFill } from './CellFill.js';
import { NumberGoal, NumberMetric, YesNoMetric } from './Metric.js';

describe('CellFill', () => {
  const coffee = new YesNoMetric({ id: 'coffee', name: 'Coffee', icon: 'coffee', goalIsYes: false });
  const water = new NumberMetric({
    id: 'water',
    name: 'Water',
    icon: 'water_drop',
    isCount: true,
    goal: new NumberGoal({ target: 8 }),
  });

  test('a yes and any number fill the cell, and a no and no value do not, whatever the goal', () => {
    expect(isFilled(coffee, 1)).toBe(true);
    expect(isFilled(coffee, 0)).toBe(false);
    expect(isFilled(coffee, null)).toBe(false);
    expect([1, 8, 0].map((v) => isFilled(water, v))).toEqual([true, true, true]);
    expect(isFilled(water, null)).toBe(false);
  });

  test('a score of 0 gives no gradient, a part 10% to 70%, and only 100% the full gradient', () => {
    expect([0, 0.25, 0.625, 0.99, 1].map(scoreFill)).toEqual([0, 0.25, 0.475, 0.694, 1]);
    expect(scoreFill(-0.1)).toBe(0);
    expect([0, 0.99, 1].map(isFullScore)).toEqual([false, false, true]);
  });
});
