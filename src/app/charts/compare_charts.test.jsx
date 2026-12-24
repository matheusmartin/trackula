import { cleanup, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, test } from 'vitest';
import { ChangeTable } from './compare_charts.jsx';

afterEach(cleanup);

describe('CompareCharts', () => {
  test('a change table shows the values and gives the change to screen readers', () => {
    render(
      <ChangeTable
        title="Weeks"
        description="Points per day."
        columns={['2 Nov', '9 Nov']}
        rows={[
          ['Habits', [4.7, 6.8]],
          ['Body', [null, 1.5]],
        ]}
        upLabel="More"
        downLabel="Less"
      />,
    );
    expect(screen.getByText('6.8')).toBeTruthy();
    expect(screen.getByText('–')).toBeTruthy();
    expect(
      screen.getByRole('cell', { name: 'Habits, 2 Nov: 4.7' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('cell', { name: 'Habits, 9 Nov: 6.8, +2.1 from 2 Nov' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('cell', { name: 'Body, 2 Nov: no value' }),
    ).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'Body, 9 Nov: 1.5' })).toBeTruthy();
    expect(screen.getByText('More')).toBeTruthy();
    expect(screen.getByText('Less')).toBeTruthy();
    // The cells have the same text as a tooltip, and the rows and the columns
    // have headers.
    expect(screen.getByTitle('Body, 9 Nov: 1.5')).toBeTruthy();
    expect(screen.getByRole('rowheader', { name: 'Habits' })).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: '9 Nov' })).toBeTruthy();
  });

  test('a change table without rows says so', () => {
    render(
      <ChangeTable
        title="Weeks"
        description="Points."
        columns={['9 Nov']}
        rows={[]}
        upLabel="Up"
        downLabel="Down"
      />,
    );
    expect(screen.getByText('No values in this period.')).toBeTruthy();
  });
});
