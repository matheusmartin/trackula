import { describe, expect, test } from 'vitest';
import { isFilled, isFullScore, scoreFill } from './cell_fill.js';

describe('CellFill', () => {
  test('any value fills the cell, and no value does not, whatever the goal', () => {
    expect([1, 8, 0].map(isFilled)).toEqual([true, true, true]);
    expect(isFilled(null)).toBe(false);
  });

  test('a score of 0 gives no gradient, a part 10% to 70%, and only 100% the full gradient', () => {
    expect([0, 0.25, 0.625, 0.99, 1].map(scoreFill)).toEqual([
      0, 0.25, 0.475, 0.694, 1,
    ]);
    expect(scoreFill(-0.1)).toBe(0);
    expect([0, 0.99, 1].map(isFullScore)).toEqual([false, false, true]);
  });
});
