import { cleanup, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, test } from 'vitest';
import { Day, daysBetween } from '../../model/day.js';
import { CheckMetric, NumberGoal, NumberMetric } from '../../model/metric.js';
import { ZoomStep, ZoomWindow } from '../../model/zoom.js';
import { MetricCharts } from './metric_charts.jsx';

/** @import { Day as DayType } from '../../model/day.js' */

afterEach(cleanup);

const today = Day.of(2026, 10, 3);

/**
 * The points of a check metric with `values` from 1 Oct to today: 1 for a day
 * that reaches the goal.
 * @param {Map<DayType, number>} values
 * @param {boolean} goalIsYes
 * @returns {Map<DayType, number>}
 */
function pointsOf(values, goalIsYes) {
  return new Map(
    daysBetween(Day.of(2026, 10, 1), today).map((d) => [
      d,
      values.has(d) === goalIsYes ? 1 : 0,
    ]),
  );
}

describe('MetricCharts', () => {
  test('the charts of a metric without values say what to do', () => {
    render(
      <MetricCharts
        metric={
          new CheckMetric({ id: 'read', name: 'Read', icon: 'menu_book' })
        }
        window={new ZoomWindow(ZoomStep.entries[0], today, today)}
        values={new Map()}
        points={new Map()}
      />,
    );
    expect(screen.getByText('No values yet')).toBeTruthy();
    expect(screen.queryByText('Check rate')).toBeNull();
  });

  test('the charts of a check metric show its key numbers and its charts', () => {
    // x on 1 Oct and today. 2 Oct has no x.
    const values = new Map([
      [Day.of(2026, 10, 1), 1],
      [today, 1],
    ]);
    render(
      <MetricCharts
        metric={
          new CheckMetric({ id: 'read', name: 'Read', icon: 'menu_book' })
        }
        window={new ZoomWindow(ZoomStep.WEEK1, Day.of(2026, 10, 1), today)}
        values={values}
        points={pointsOf(values, true)}
      />,
    );
    expect(screen.getByTitle('checked days: 2')).toBeTruthy();
    expect(screen.getByTitle('current streak: 1 day')).toBeTruthy();
    expect(screen.getByTitle('longest streak: 1 day')).toBeTruthy();
    for (const title of [
      'Check rate',
      'Strength (%)',
      'Weekday pattern',
      'Streak lengths',
    ]) {
      expect(screen.getByRole('heading', { name: title })).toBeTruthy();
    }
  });

  test('today without x does not count: today is not over', () => {
    render(
      <MetricCharts
        metric={
          new CheckMetric({ id: 'read', name: 'Read', icon: 'menu_book' })
        }
        window={new ZoomWindow(ZoomStep.WEEK1, Day.of(2026, 10, 1), today)}
        values={new Map([[Day.of(2026, 10, 1), 1]])}
        points={pointsOf(new Map([[Day.of(2026, 10, 1), 1]]), true)}
      />,
    );
    // 1 Oct and 2 Oct only: 1 of 2 days checked.
    expect(screen.getByTitle('rate: 50%')).toBeTruthy();
  });

  test('with the goal no, the streaks and the strength count the days without x', () => {
    // Coffee on 1 Oct only. 2 Oct and today have no x: today is not over, so
    // the streak has 2 Oct only.
    const values = new Map([[Day.of(2026, 10, 1), 1]]);
    render(
      <MetricCharts
        metric={
          new CheckMetric({
            id: 'coffee',
            name: 'Coffee',
            icon: 'coffee',
            goalIsYes: false,
          })
        }
        window={new ZoomWindow(ZoomStep.WEEK1, Day.of(2026, 10, 1), today)}
        values={values}
        points={pointsOf(values, false)}
      />,
    );
    expect(screen.getByTitle('checked days: 1')).toBeTruthy();
    expect(screen.getByTitle('current streak without x: 1 day')).toBeTruthy();
    expect(screen.getByTitle('longest streak without x: 1 day')).toBeTruthy();
    expect(
      screen.getByText(
        'It goes up on days without x and down on the other days.',
      ),
    ).toBeTruthy();
  });

  test('the best day of a count metric has its date in the small line', () => {
    const values = new Map([
      [Day.of(2026, 10, 1), 8],
      [Day.of(2026, 10, 2), 5],
    ]);
    render(
      <MetricCharts
        metric={
          new NumberMetric({
            id: 'water',
            name: 'Water',
            icon: 'water_drop',
            goal: new NumberGoal({ atLeast: 8 }),
            isCount: true,
          })
        }
        window={new ZoomWindow(ZoomStep.WEEK1, Day.of(2026, 10, 1), today)}
        values={values}
        points={new Map()}
      />,
    );
    expect(screen.getByTitle('best day · 1 Oct: 8')).toBeTruthy();
  });
});
