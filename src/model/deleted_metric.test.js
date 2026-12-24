import { describe, expect, test } from 'vitest';
import { Day } from './day.js';
import { deletedMetrics } from './deleted_metric.js';
import { rows } from './testing/fixtures.js';

describe('DeletedMetric', () => {
  test('a log column without a metric is a deleted metric', () => {
    const log = rows(
      ['date', 'weight', 'steps', 'read', 'Score', '', 'Notes'],
      [Day.of(2026, 9, 29).serial, 82.4, 9000, 'x', 50],
      [Day.of(2026, 9, 30).serial, 82.1, '', 'No', 60],
      [Day.of(2026, 9, 28).serial, '', 7000, false],
    );
    expect(deletedMetrics(log, new Set(['weight']))).toEqual([
      { id: 'steps', values: 2, lastDay: Day.of(2026, 9, 29), isCheck: false },
      { id: 'read', values: 2, lastDay: Day.of(2026, 9, 30), isCheck: true },
    ]);
  });

  test('a deleted metric without values is not check, and a duplicate column counts once', () => {
    const log = rows(
      ['date', 'walk', 'walk'],
      [Day.of(2026, 9, 29).serial, '', 'x'],
    );
    expect(deletedMetrics(log, new Set())).toEqual([
      { id: 'walk', values: 0, lastDay: null, isCheck: false },
    ]);
  });

  test('an empty log has no deleted metrics', () => {
    expect(deletedMetrics([], new Set())).toEqual([]);
  });
});
