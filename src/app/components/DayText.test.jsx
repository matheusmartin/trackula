import { cleanup, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, test } from 'vitest';
import { Day } from '../../model/Day.js';
import { TodayContext, useDayText } from './DayText.js';

/** @import { JSX } from 'preact' */

afterEach(cleanup);

/**
 * The text of `day`, from the hook.
 * @param {object} props
 * @param {Day} props.day
 * @returns {JSX.Element}
 */
function Text({ day }) {
  const dayText = useDayText();
  return <span>{dayText(day)}</span>;
}

describe('useDayText', () => {
  test('a day of another year than today has its year', () => {
    render(
      <TodayContext.Provider value={Day.of(2027, 1, 2)}>
        <Text day={Day.of(2026, 12, 30)} />
        <Text day={Day.of(2027, 1, 1)} />
      </TodayContext.Provider>,
    );
    expect(screen.getByText('Dec 30, 2026')).toBeTruthy();
    expect(screen.getByText('Jan 1')).toBeTruthy();
  });

  test('without today, a day has no year', () => {
    render(<Text day={Day.of(2026, 12, 30)} />);
    expect(screen.getByText('Dec 30')).toBeTruthy();
  });
});
