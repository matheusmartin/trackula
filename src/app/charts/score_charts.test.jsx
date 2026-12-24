import { cleanup, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, test } from 'vitest';
import { Day } from '../../model/day.js';
import { ZoomStep, ZoomWindow } from '../../model/zoom.js';
import { ScoreCharts } from './score_charts.jsx';

afterEach(cleanup);

const today = Day.of(2026, 10, 3);

describe('ScoreCharts', () => {
  test('the score without values says that the Today page records the days', () => {
    render(
      <ScoreCharts
        window={new ZoomWindow(ZoomStep.entries[0], today, today)}
        values={new Map()}
        scoreMetrics={[]}
        points={new Map()}
      />,
    );
    expect(screen.getByText('No score yet')).toBeTruthy();
    expect(
      screen.getByText(
        'Record a day on the Today page. Then the score and its charts show here.',
      ),
    ).toBeTruthy();
  });

  test('the best day has its date in the small line, so that a narrow tile does not cut it', () => {
    const values = new Map([
      [Day.of(2026, 10, 1), 100],
      [Day.of(2026, 10, 2), 50],
    ]);
    render(
      <ScoreCharts
        window={new ZoomWindow(ZoomStep.WEEK1, Day.of(2026, 10, 1), today)}
        values={values}
        scoreMetrics={[]}
        points={new Map()}
      />,
    );
    expect(screen.getByText('best day · 1 Oct')).toBeTruthy();
    expect(screen.getByTitle('best day · 1 Oct: 100.0%')).toBeTruthy();
  });
});
