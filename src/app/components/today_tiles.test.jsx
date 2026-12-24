import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, test } from 'vitest';
import { Day } from '../../model/day.js';
import { LogTable, metricDayKey } from '../../model/log_entry.js';
import { CheckMetric, NumberGoal, NumberMetric } from '../../model/metric.js';
import { TodayTiles } from './today_tiles.jsx';

/** @import { Day as DayType } from '../../model/day.js' */
/** @import { CountStep, MetricDay } from '../../model/log_entry.js' */
/** @import { Metric } from '../../model/metric.js' */

afterEach(cleanup);

const today = Day.of(2026, 10, 3);
const meditate = new CheckMetric({
  id: 'meditate',
  name: 'Meditate',
  icon: 'self_improvement',
});
const water = new NumberMetric({
  id: 'water',
  name: 'Water',
  icon: 'water_drop',
  goal: new NumberGoal({ atLeast: 8 }),
  unit: 'glasses',
  isCount: true,
});
const coffee = water.copy({
  id: 'coffee',
  name: 'Coffee',
  goal: new NumberGoal({ atMost: 2.5 }),
  unit: null,
});

/**
 * Shows the tiles of `metrics` on an empty log, and returns the values and the
 * taps that they give.
 * @param {Metric[]} metrics
 * @param {boolean} [busy]
 * @param {Map<MetricDay, CountStep[]>} [pending] Default: no taps.
 * @param {Map<string, Map<DayType, number>>} [points] Default: no points.
 * @returns {string[]}
 */
function showTiles(
  metrics,
  busy = false,
  pending = new Map(),
  points = new Map(),
) {
  /** @type {string[]} */
  const calls = [];
  render(
    <TodayTiles
      metrics={metrics}
      log={new LogTable([], new Map(), new Map())}
      today={today}
      busy={busy}
      onRecord={(m, d, value) => calls.push(`${m.id} ${d} ${value}`)}
      onCount={(m, d, step) =>
        calls.push(`${m.id} ${d} ${step.delta > 0 ? '+' : ''}${step.delta}`)
      }
      pending={pending}
      points={points}
    />,
  );
  return calls;
}

describe('TodayTiles', () => {
  test('the fill of a tile shows the value of today, as a day cell, and a tile without a value has none', () => {
    const pending = new Map([
      [metricDayKey('water', today), [{ delta: 6 }]],
      [metricDayKey('coffee', today), [{ delta: 1 }]],
    ]);
    const points = new Map([
      ['water', new Map([[today, 0.75]])],
      ['coffee', new Map([[today, 1]])],
    ]);
    showTiles([water, coffee, meditate], false, pending, points);
    const tile = (/** @type {string} */ name) =>
      screen.getByRole(name.endsWith('Meditate') ? 'checkbox' : 'button', {
        name,
      });
    // 6 of 8 glasses: full, as each count. The tooltip gives the points.
    expect(tile('6 Water').className).toBe(
      'tile tile-button tile-count tile-value tile-full',
    );
    expect(tile('6 Water').title).toMatch(/^6, 0\.8 points\./);
    expect(tile('1 Coffee').className).toBe(
      'tile tile-button tile-count tile-value tile-full',
    );
    expect(tile('Meditate').className).toBe('tile tile-button');
  });

  test('a count tile shows its counter, but not the goal', () => {
    showTiles([water, coffee]);
    expect(screen.queryByText('of 8 glasses')).toBeNull();
    expect(screen.queryByText('max 2.5')).toBeNull();
    expect(screen.getByRole('button', { name: '0 Water' })).toBeTruthy();
  });

  test('a tap on a check tile records x at once, and there is no Save button', () => {
    const calls = showTiles([meditate]);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Meditate' }));
    expect(calls).toEqual(['meditate 2026-10-03 1']);
    expect(screen.queryByRole('button', { name: /Save/ })).toBeNull();
  });

  test('a check tile waits while a write runs', () => {
    const calls = showTiles([meditate], true);
    expect(
      /** @type {HTMLButtonElement} */ (
        screen.getByRole('checkbox', { name: 'Meditate' })
      ).disabled,
    ).toBe(true);
    expect(calls).toEqual([]);
  });

  test('a keyboard click on a count tile adds a step', () => {
    const calls = showTiles([water]);
    fireEvent.click(screen.getByRole('button', { name: '0 Water' }));
    expect(calls).toEqual(['water 2026-10-03 +1']);
  });
});
