import { cleanup, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, test } from 'vitest';
import { Day } from '../../model/Day.js';
import { YesNoMetric } from '../../model/Metric.js';
import { ZoomStep, ZoomWindow } from '../../model/Zoom.js';
import { MetricCharts } from './MetricCharts.jsx';

afterEach(cleanup);

const today = Day.of(2026, 10, 3);

describe('MetricCharts', () => {
  test('the charts of a metric without values say what to do', () => {
    render(
      <MetricCharts
        metric={new YesNoMetric({ id: 'read', name: 'Read', icon: 'menu_book' })}
        window={new ZoomWindow(ZoomStep.entries[0], today, today)}
        values={new Map()}
        states={new Map()}
      />,
    );
    expect(screen.getByText('No values yet')).toBeTruthy();
    expect(screen.queryByText('Done rate')).toBeNull();
  });

  test('the charts of a yes/no metric show its key numbers and its charts', () => {
    const states = new Map([
      [Day.of(2026, 10, 1), true],
      [Day.of(2026, 10, 2), false],
      [today, true],
    ]);
    render(
      <MetricCharts
        metric={new YesNoMetric({ id: 'read', name: 'Read', icon: 'menu_book' })}
        window={new ZoomWindow(ZoomStep.WEEK1, Day.of(2026, 10, 1), today)}
        values={new Map([...states].map(([d, yes]) => [d, yes ? 1 : 0]))}
        states={states}
      />,
    );
    expect(screen.getByTitle('done days: 2')).toBeTruthy();
    expect(screen.getByTitle('current streak: 1 day')).toBeTruthy();
    for (const title of ['Done rate', 'Strength (%)', 'Yes, no and no value', 'Weekday pattern', 'Streak lengths']) {
      expect(screen.getByRole('heading', { name: title })).toBeTruthy();
    }
  });

  test('today without a value does not count: today is not over', () => {
    const states = new Map([
      [Day.of(2026, 10, 1), true],
      [Day.of(2026, 10, 2), false],
    ]);
    render(
      <MetricCharts
        metric={new YesNoMetric({ id: 'read', name: 'Read', icon: 'menu_book' })}
        window={new ZoomWindow(ZoomStep.WEEK1, Day.of(2026, 10, 1), today)}
        values={new Map([...states].map(([d, yes]) => [d, yes ? 1 : 0]))}
        states={states}
      />,
    );
    // Oct 1 and Oct 2 only: 1 of 2 days done, and no day without a value.
    expect(screen.getByTitle('rate: 50%')).toBeTruthy();
    expect(screen.getByTitle('no value: 0')).toBeTruthy();
  });
});
