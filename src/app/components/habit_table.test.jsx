import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/preact';
import { afterEach, describe, expect, test } from 'vitest';
import { Day, daysBetween } from '../../model/day.js';
import { LogTable } from '../../model/log_entry.js';
import { DayLayout } from '../../model/main_view.js';
import { CheckMetric } from '../../model/metric.js';
import { HabitTable, tableDays, tableLayout } from './habit_table.jsx';

/** @import { DayLayout as Layout } from '../../model/main_view.js' */

afterEach(cleanup);

const today = Day.of(2026, 10, 3);
const days = daysBetween(today.addDays(-4), today);
const read = new CheckMetric({ id: 'read', name: 'Read', icon: 'menu_book' });
// Read: x on 30 Sep. 1 Oct has a row, but no x. No value today.
const log = new LogTable(
  [{ row: 2, date: Day.of(2026, 9, 30), metricId: 'read', value: 1 }],
  new Map([
    [Day.of(2026, 9, 30), 2],
    [Day.of(2026, 10, 1), 3],
  ]),
  new Map([['read', 1]]),
);
const scores = new Map([
  [Day.of(2026, 9, 30), 100],
  [Day.of(2026, 10, 1), 0],
  [today, 0],
]);

/**
 * Shows the table or the calendars of Read. Returns the list of the calls of
 * the handlers.
 * @param {Layout} layout
 * @returns {string[]}
 */
function showTable(layout) {
  /** @type {string[]} */
  const calls = [];
  render(
    <HabitTable
      metrics={[read]}
      log={log}
      today={today}
      days={days}
      layout={layout}
      busy={false}
      onRecord={(m, d, value) => calls.push(`${m.id} ${d} ${value}`)}
      pending={new Map()}
      onCount={() => {}}
      scores={scores}
      onScore={() => calls.push('score')}
    />,
  );
  return calls;
}

describe('tableLayout', () => {
  test('the table fills its card exactly: cells from 28 to 36 px (32 on a phone), and the name column takes the rest', () => {
    // A Pixel 8a (412 px): a card of 380 px, 4 px of padding at each side, 7
    // spaces of 4 px, 5 cells of 32 px, and a name of 184 px.
    expect(tableDays(380)).toBe(5);
    expect(tableLayout(380, 5)).toEqual({ cell: 32, nameWidth: 184 });
    expect(tableLayout(358, 5)).toEqual({ cell: 32, nameWidth: 162 });
    // A small phone: smaller cells, so that the name keeps 136 px or more.
    expect(tableLayout(328, 5)).toEqual({ cell: 31, nameWidth: 137 });
    // A wide card: 12 px of padding, 14 cells of 36 px, and a wide name column.
    expect(tableDays(1168)).toBe(14);
    expect(tableLayout(1168, 14)).toEqual({ cell: 36, nameWidth: 576 });
    // A tablet: 13 days, not 14, so that the names keep 160 px or more.
    expect(tableDays(736)).toBe(13);
    expect(tableLayout(736, 13)).toEqual({ cell: 36, nameWidth: 184 });
  });
});

describe('HabitTable', () => {
  test('the table card has a score bar in the column of each day with a score, and today without a value has none', () => {
    showTable(DayLayout.TABLE);
    expect(screen.getByRole('heading', { name: 'Last 5 days' })).toBeTruthy();
    const scoreRow = /** @type {HTMLElement} */ (
      screen.getByRole('row', { name: /^Score/ })
    );
    const bars = within(scoreRow).getAllByRole('img');
    expect(bars.map((b) => b.getAttribute('aria-label'))).toEqual([
      '30 Sep: score 100%',
      '1 Oct: score 0%',
    ]);
    // The score row has one cell for each day, as the day rows.
    expect(scoreRow.querySelectorAll('td')).toHaveLength(days.length);
    // The table has no legend of the cell colours.
    expect(screen.queryByRole('list', { name: 'Cell colours' })).toBeNull();
    expect(screen.getByText(/A full cell is an x or a number\./)).toBeTruthy();
  });

  test('a click on a check cell writes x, and a click on an x clears the day', () => {
    const calls = showTable(DayLayout.TABLE);
    fireEvent.click(
      screen.getByRole('button', { name: 'Read, 3 Oct: no value' }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Read, 30 Sep: checked, 1 point' }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Read, 1 Oct: no value' }),
    );
    expect(calls).toEqual([
      'read 2026-10-03 1',
      'read 2026-09-30 null',
      'read 2026-10-01 1',
    ]);
  });

  test('the calendars start with the score bars, and the score name opens the Score screen', () => {
    const calls = showTable(DayLayout.CALENDARS);
    expect(screen.queryByRole('table')).toBeNull();
    expect(
      screen.getByRole('img', { name: '30 Sep: score 100%' }),
    ).toBeTruthy();
    // Today is not over: without a value, it has no score bar yet.
    expect(screen.queryByRole('img', { name: /^3 Oct:/ })).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'Score: show the Score screen' }),
    );
    expect(calls).toEqual(['score']);
  });

  test('the score bar of a Saturday or a Sunday is lighter', () => {
    // Today, Saturday 3 Oct, has a value: it has its score bar.
    const withToday = new LogTable(
      [{ row: 2, date: today, metricId: 'read', value: 1 }],
      new Map([[today, 2]]),
      new Map([['read', 1]]),
    );
    render(
      <HabitTable
        metrics={[read]}
        log={withToday}
        today={today}
        days={days}
        layout={DayLayout.TABLE}
        busy={false}
        onRecord={() => {}}
        pending={new Map()}
        onCount={() => {}}
        scores={new Map([...scores, [today, 100]])}
      />,
    );
    const bar = (/** @type {string} */ name) =>
      /** @type {Element} */ (
        screen.getByRole('img', { name }).querySelector('.score-bar')
      ).className;
    expect(bar('3 Oct: score 100%')).toBe('score-bar score-bar-weekend');
    expect(bar('30 Sep: score 100%')).toBe('score-bar');
  });
});
