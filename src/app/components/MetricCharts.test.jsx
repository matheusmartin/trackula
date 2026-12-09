import { cleanup, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, test } from 'vitest';
import { Day } from '../../model/Day.js';
import { CheckMetric } from '../../model/Metric.js';
import { ZoomStep, ZoomWindow } from '../../model/Zoom.js';
import { MetricCharts } from './MetricCharts.jsx';

afterEach(cleanup);

const today = Day.of(2026, 10, 3);

describe('MetricCharts', () => {
  test('the charts of a metric without values say what to do', () => {
    render(
      <MetricCharts
        metric={new CheckMetric({ id: 'read', name: 'Read', icon: 'menu_book' })}
        window={new ZoomWindow(ZoomStep.entries[0], today, today)}
        values={new Map()}
      />,
    );
    expect(screen.getByText('No values yet')).toBeTruthy();
    expect(screen.queryByText('Check rate')).toBeNull();
  });

  test('the charts of a check metric show its key numbers and its charts', () => {
    // x on Oct 1 and today. Oct 2 has no x.
    const values = new Map([
      [Day.of(2026, 10, 1), 1],
      [today, 1],
    ]);
    render(
      <MetricCharts
        metric={new CheckMetric({ id: 'read', name: 'Read', icon: 'menu_book' })}
        window={new ZoomWindow(ZoomStep.WEEK1, Day.of(2026, 10, 1), today)}
        values={values}
      />,
    );
    expect(screen.getByTitle('checked days: 2')).toBeTruthy();
    expect(screen.getByTitle('current streak: 1 day')).toBeTruthy();
    expect(screen.getByTitle('longest streak: 1 day')).toBeTruthy();
    for (const title of ['Check rate', 'Strength (%)', 'Weekday pattern', 'Streak lengths']) {
      expect(screen.getByRole('heading', { name: title })).toBeTruthy();
    }
  });

  test('today without x does not count: today is not over', () => {
    render(
      <MetricCharts
        metric={new CheckMetric({ id: 'read', name: 'Read', icon: 'menu_book' })}
        window={new ZoomWindow(ZoomStep.WEEK1, Day.of(2026, 10, 1), today)}
        values={new Map([[Day.of(2026, 10, 1), 1]])}
      />,
    );
    // Oct 1 and Oct 2 only: 1 of 2 days checked.
    expect(screen.getByTitle('rate: 50%')).toBeTruthy();
  });
});
