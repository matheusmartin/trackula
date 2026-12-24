import { describe, expect, test } from 'vitest';
import { CheckMetric, NumberGoal, NumberMetric } from './metric.js';
import { goalText, metricCells } from './metric_cells.js';
import { parseMetricRow } from './parse.js';

describe('MetricCells', () => {
  const samples = [
    new NumberMetric({
      id: 'weight',
      name: 'Weight',
      icon: 'monitor_weight',
      unit: 'kg',
      step: 0.1,
      goal: new NumberGoal({ atMost: 80 }),
      group: 'Health',
    }),
    new NumberMetric({
      id: 'waist',
      name: 'Waist',
      icon: 'straighten',
      goal: new NumberGoal({ atMost: 90 }),
      unit: 'cm',
      step: 0.5,
    }),
    new NumberMetric({
      id: 'water',
      name: 'Water',
      icon: '💧',
      isCount: true,
      goal: new NumberGoal({ atLeast: 8 }),
    }),
    new NumberMetric({
      id: 'sugar',
      name: 'Sugar',
      icon: 'cake',
      isCount: true,
      goal: new NumberGoal({ atLeast: -2.5, atMost: 1.5 }),
    }),
    new CheckMetric({
      id: 'teeth',
      name: 'Morning teeth',
      icon: 'dentistry',
      group: 'Hygiene',
    }),
    new CheckMetric({
      id: 'smoke',
      name: '=1+1',
      icon: 'smoking_rooms',
      goalIsYes: false,
    }),
  ];

  test('goalText gives the words of the goal', () => {
    expect(goalText(new NumberGoal({ atLeast: 8 }))).toBe('at least 8');
    expect(goalText(new NumberGoal({ atMost: 75.5 }))).toBe('at most 75.5');
    expect(goalText(new NumberGoal({ atLeast: 7, atMost: 9 }))).toBe(
      'between 7 and 9',
    );
    expect(goalText(new NumberGoal({ atLeast: -2.5, atMost: 0 }))).toBe(
      'between -2.5 and 0',
    );
  });

  test('the parser reads the cells of each metric back as the same metric', () => {
    for (const m of samples) {
      expect(parseMetricRow(m.id, metricCells(m)), m.id).toStrictEqual(m);
    }
  });

  test('a check metric has no unit and no step', () => {
    expect(metricCells(samples[4])).toEqual(
      new Map([
        ['id', 'teeth'],
        ['name', 'Morning teeth'],
        ['kind', 'check'],
        ['group', 'Hygiene'],
        ['icon', 'dentistry'],
        ['unit', ''],
        ['step', ''],
        ['goal', 'yes'],
      ]),
    );
    expect(metricCells(samples[1]).get('goal')).toBe('at most 90');
    expect(metricCells(samples[1]).get('kind')).toBe('number');
    expect(metricCells(samples[2]).get('kind')).toBe('count');
  });
});
