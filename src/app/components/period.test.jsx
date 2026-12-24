import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, test } from 'vitest';
import { Day } from '../../model/day.js';
import { StripKind, dayBars } from '../../model/day_bars.js';
import { PeriodBar, usePeriod } from './period.jsx';

/** @import { JSX } from 'preact' */

afterEach(cleanup);

// 120 days of data: the steps are 1 week to 3 months, and all data.
const today = Day.of(2026, 10, 3);
const first = today.addDays(-119);
const values = new Map([
  [first, 1],
  [today, 1],
]);
const bars = dayBars(StripKind.CHECK, values, values, first, today);

/**
 * The period panel of a screen that opens at 1 week.
 * @returns {JSX.Element}
 */
function Panel() {
  const period = usePeriod(values, today, () => 0);
  return (
    <PeriodBar
      period={period}
      bars={bars}
      valueText={() => 'checked'}
      wide={false}
    />
  );
}

/**
 * @param {string} name
 * @returns {HTMLElement}
 */
function button(name) {
  return screen.getByRole('button', { name });
}

describe('PeriodBar', () => {
  test('the name of a span chip contains its short text', () => {
    render(<Panel />);
    const chip = button('1W: 1 week');
    expect(chip.textContent).toContain('1W');
    expect(chip.getAttribute('aria-pressed')).toBe('true');
  });

  test('a span chip changes the span', () => {
    render(<Panel />);
    fireEvent.click(button('1M: 1 month'));
    expect(button('1M: 1 month').getAttribute('aria-pressed')).toBe('true');
    expect(button('1W: 1 week').getAttribute('aria-pressed')).toBe('false');
  });

  test('the arrows move the window, and stop at the newest day', () => {
    const { container } = render(<Panel />);
    const dates = () =>
      container.querySelector('.period-dates-text')?.textContent;
    const newest = dates();
    expect(button('Later').hasAttribute('disabled')).toBe(true);
    fireEvent.click(button('Earlier'));
    expect(dates()).not.toBe(newest);
    fireEvent.click(button('Later'));
    expect(dates()).toBe(newest);
  });
});
