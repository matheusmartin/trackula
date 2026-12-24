import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { Day } from '../../model/day.js';
import { StripKind, dayBars } from '../../model/day_bars.js';
import { DayStrip } from './day_strip.jsx';

/** @import { Day as DayType } from '../../model/day.js' */

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// 2026-09-28 is a Monday. 3 weeks of a check metric with x on 2 days. The x of
// 28 Sep gives 1 point, and the x of 3 Oct gives 0 points.
const first = Day.of(2026, 9, 28);
const last = first.addDays(20);
const values = new Map([
  [first, 1],
  [first.addDays(5), 1],
]);
const points = new Map([
  [first, 1],
  [first.addDays(5), 0],
]);
const bars = dayBars(StripKind.CHECK, values, points, first, last);

/**
 * The tooltips of the bars.
 * @param {Element} container
 * @returns {(string | null)[]}
 */
function tooltips(container) {
  return [...container.querySelectorAll('rect title')].map(
    (t) => t.textContent,
  );
}

describe('DayStrip', () => {
  test('one bar for each day, a weekend bar lighter, and the bars out of the box dim', () => {
    const { container } = render(
      <DayStrip
        bars={bars}
        label="All data"
        valueText={(b) => `checked, ${b.points}`}
        from={first}
        to={first.addDays(6)}
      />,
    );
    const rects = /** @type {SVGRectElement[]} */ ([
      ...container.querySelectorAll('rect'),
    ]);
    expect(rects).toHaveLength(21);
    expect(tooltips(container).slice(0, 2)).toEqual([
      '28 Sep: checked, 1',
      '29 Sep: no value',
    ]);
    // Saturday 3 Oct with x: half the opacity. A day after the box: dim.
    expect(rects[5].style.opacity).toBe('0.5');
    expect(rects[0].style.opacity).toBe('1');
    expect(screen.getByRole('img', { name: 'All data' })).toBeTruthy();
    const box = /** @type {HTMLElement} */ (
      container.querySelector('.day-strip-box')
    );
    expect(box.style.left).toBe('0%');
    expect(Number(box.style.width.replace('%', ''))).toBeCloseTo(
      (7 / 21) * 100,
    );
  });

  test('each bar of a metric has the data colour, and a score strip colours its bars by their points', () => {
    const { container } = render(
      <DayStrip bars={bars} label="All data" valueText={() => 'checked'} />,
    );
    const fills = () =>
      [...container.querySelectorAll('rect.day-strip-bar')].map(
        (r) => /** @type {SVGRectElement} */ (r).style.fill,
      );
    // 28 Sep with 1 point and 3 Oct with 0 points: the same colour.
    expect(fills()).toEqual(['var(--cell)', 'var(--cell)']);
    cleanup();
    const scores = dayBars(
      StripKind.SCORE,
      new Map([[first, 40]]),
      new Map(),
      first,
      first,
    );
    const score = render(
      <DayStrip
        bars={scores}
        label="Score"
        valueText={() => ''}
        pointColours
      />,
    );
    const fill = /** @type {SVGRectElement} */ (
      score.container.querySelector('rect.day-strip-bar')
    ).style.fill;
    expect(fill).toContain('color-mix');
    expect(fill).toContain('55%');
  });

  test('a narrow strip shows one bar for each week', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 20, 40),
    );
    const { container } = render(
      <DayStrip
        bars={bars}
        label="All data"
        valueText={() => '0.5 points on average'}
      />,
    );
    expect(container.querySelectorAll('rect')).toHaveLength(3);
    expect(tooltips(container)[0]).toBe(
      'Week of 28 Sep: 0.5 points on average',
    );
    // The second week has no x: no value.
  });

  test('a tap calls onPoint with the day under the pointer', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 210, 40),
    );
    /** @type {DayType[]} */
    const days = [];
    render(
      <DayStrip
        bars={bars}
        label="All data"
        valueText={() => ''}
        onPoint={(d) => days.push(d)}
      />,
    );
    const strip = screen.getByRole('img', { name: 'All data' });
    fireEvent.pointerDown(strip, { clientX: 105, button: 0, pointerId: 1 });
    fireEvent.pointerUp(strip, { clientX: 105, button: 0, pointerId: 1 });
    expect(days).toEqual([first.addDays(10)]);
  });
});
