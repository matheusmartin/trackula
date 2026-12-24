import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, test } from 'vitest';
import { Day } from '../../model/day.js';
import { CheckMetric, NumberGoal, NumberMetric } from '../../model/metric.js';
import { DayCell, ScoreCell } from './day_cell.jsx';

/** @import { Metric } from '../../model/metric.js' */

afterEach(cleanup);

const today = Day.of(2026, 10, 3);
const water = new NumberMetric({
  id: 'water',
  name: 'Water',
  icon: 'water_drop',
  goal: new NumberGoal({ atLeast: 8 }),
  unit: 'glasses',
});
const coffee = new NumberMetric({
  id: 'coffee',
  name: 'Coffee',
  icon: 'coffee',
  goal: new NumberGoal({ atMost: 2 }),
  unit: 'cups',
});
const read = new CheckMetric({ id: 'read', name: 'Read', icon: 'menu_book' });
const weight = new NumberMetric({
  id: 'weight',
  name: 'Weight',
  icon: 'monitor_weight',
  goal: new NumberGoal({ atLeast: 80, atMost: 90 }),
  unit: 'kg',
  step: 0.1,
});

/**
 * Shows the cell of `metric` on `day` with `value`, and returns it.
 * @param {Metric} metric
 * @param {number | null} value
 * @param {Day} [day] Default: today.
 * @param {() => void} [onClick]
 * @param {number | null} [previous] The value before `day`. Default: null.
 * @returns {HTMLElement}
 */
function showCell(
  metric,
  value,
  day = today,
  onClick = () => {},
  previous = null,
) {
  const { container } = render(
    <DayCell
      metric={metric}
      day={day}
      today={today}
      value={value}
      previous={previous}
      selected={false}
      enabled
      countInput={null}
      onAdd={() => {}}
      onClick={onClick}
    />,
  );
  return /** @type {HTMLElement} */ (container.firstElementChild);
}

describe('DayCell', () => {
  test('a day without a value has only a border', () => {
    const cell = showCell(water, null);
    expect(cell.getAttribute('aria-label')).toBe('Water, 3 Oct: no value');
    expect(cell.className).toBe('day-cell day-cell-none');
    expect(cell.textContent).toBe('');
  });

  test('a number has the full gradient with any points, and the name tells the value and the points', () => {
    const cell = showCell(water, 5);
    expect(cell.getAttribute('aria-label')).toBe(
      'Water, 3 Oct: 5 glasses, 0.6 points',
    );
    expect(cell.className).toBe('day-cell day-cell-value day-cell-full');
    expect(cell.style.getPropertyValue('--cell-fill')).toBe('1');
    expect(cell.textContent).toBe('5');
  });

  test('a value over a limit also has the full gradient, and the name says the limit', () => {
    const cell = showCell(coffee, 3);
    expect(cell.getAttribute('aria-label')).toBe(
      'Coffee, 3 Oct: 3 cups, over the limit, 0 points',
    );
    expect(cell.className).toBe('day-cell day-cell-value day-cell-full');
  });

  test('a value out of the range of between gets 1 point if it is nearer to the range than the value before', () => {
    const nearer = showCell(weight, 112.6, today, () => {}, 112.75);
    expect(nearer.getAttribute('aria-label')).toBe(
      'Weight, 3 Oct: 112.6 kg, over the limit, 1 point',
    );
    cleanup();
    const farther = showCell(weight, 113.4, today, () => {}, 112.6);
    expect(farther.getAttribute('aria-label')).toBe(
      'Weight, 3 Oct: 113.4 kg, over the limit, 0 points',
    );
  });

  test('a check cell has no text: an x is full, and a day without x has only a border', () => {
    const checked = showCell(read, 1);
    expect(checked.getAttribute('aria-label')).toBe(
      'Read, 3 Oct: checked, 1 point',
    );
    expect(checked.className).toBe('day-cell day-cell-value day-cell-full');
    expect(checked.textContent).toBe('');
    cleanup();
    const empty = showCell(read, null);
    expect(empty.getAttribute('aria-label')).toBe('Read, 3 Oct: no value');
    expect(empty.className).toBe('day-cell day-cell-none');
    expect(empty.textContent).toBe('');
  });

  test('a cell of a month calendar shows the day number above the value', () => {
    render(
      <DayCell
        metric={water}
        day={Day.of(2026, 9, 26)}
        today={today}
        value={5}
        previous={null}
        selected={false}
        enabled
        countInput={null}
        onAdd={() => {}}
        onClick={() => {}}
        showsDay
      />,
    );
    const cell = screen.getByRole('button', { name: /^Water, 26 Sep:/ });
    expect(cell.textContent).toBe('265');
    expect(cell.className).toContain('day-cell-with-day');
  });

  test('a click calls onClick, and a day after today has no cell', () => {
    let clicks = 0;
    fireEvent.click(showCell(read, null, today, () => clicks++));
    expect(clicks).toBe(1);
    cleanup();
    showCell(read, null, today.addDays(1));
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('ScoreCell', () => {
  test('the fill of a score cell grows with the score, and a day without a score has only a border', () => {
    render(
      <>
        <ScoreCell day={today} today={today} score={62.5} />
        <ScoreCell day={today.addDays(-1)} today={today} score={null} />
      </>,
    );
    const cell = screen.getByRole('img', { name: '3 Oct: score 62.5%' });
    expect(cell.textContent).toBe('62.5');
    expect(cell.style.getPropertyValue('--cell-fill')).toBe('0.475');
    expect(screen.getByRole('img', { name: '2 Oct: no score' }).className).toBe(
      'day-cell day-cell-none',
    );
  });
});
