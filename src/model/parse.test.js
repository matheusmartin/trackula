import { describe, expect, test } from 'vitest';
import { Day } from './day.js';
import { MissingColumnException } from './log_entry.js';
import { CheckMetric, NumberGoal, NumberMetric } from './metric.js';
import {
  HeaderException,
  InvalidMetricException,
  LOG_TITLE,
  columnLetter,
  isValidMetricId,
  legacyCheckCells,
  metricsHeader,
  parseLog,
  parseMetricRow,
  parseMetrics,
  textDateRows,
} from './parse.js';
import { byId, meditate, rows, water, weight } from './testing/fixtures.js';

/**
 * The error that `run` throws.
 * @param {() => unknown} run
 * @returns {unknown}
 */
function thrown(run) {
  try {
    run();
  } catch (e) {
    return e;
  }
  throw new Error('No error.');
}

describe('Parse', () => {
  const metrics = byId(weight, water, meditate);
  const d29 = Day.of(2026, 9, 29);
  const d30 = Day.of(2026, 9, 30);

  test('parseMetrics parses the example rows', () => {
    const p = parseMetrics(
      rows(
        metricsHeader,
        [
          'weight',
          'Weight',
          'number',
          'kg',
          0.1,
          'body',
          'monitor_weight',
          'between 75 and 80',
        ],
        [
          'meditate',
          'Meditate',
          'check',
          '',
          '',
          'habits',
          'self_improvement',
          'yes',
        ],
        [
          'morning-shower',
          'Morning shower',
          'check',
          '',
          '',
          'habits',
          '🚿',
          'yes',
        ],
        [
          'water',
          'Water',
          'number',
          'glasses',
          1,
          'habits',
          'water_drop',
          'at least 8',
        ],
      ),
    );
    expect(p.warnings).toEqual([]);
    expect(p.items.map((m) => m.id)).toEqual([
      'weight',
      'meditate',
      'morning-shower',
      'water',
    ]);
    expect(p.items[0]).toBeInstanceOf(NumberMetric);
    expect(/** @type {NumberMetric} */ (p.items[0]).step).toBe(0.1);
    expect(p.items[1]).toBeInstanceOf(CheckMetric);
  });

  test('parseMetrics finds the columns by header name and ignores other columns such as per_day and active', () => {
    const p = parseMetrics(
      rows(
        [
          'kind',
          'id',
          'per_day',
          'name',
          'unit',
          'step',
          'group',
          'active',
          'icon',
          'goal',
        ],
        ['check', 'read', 'one', 'Read', '', '', '', false, '📖', 'yes'],
      ),
    );
    expect(p.items.map((m) => m.id)).toEqual(['read']);
  });

  test('parseMetrics skips invalid rows with a warning', () => {
    const p = parseMetrics(
      rows(
        metricsHeader,
        ['Bad Id', 'x', 'number'],
        ['a', 'A', 'text'],
        ['', 'B', 'number'],
        ['c', 'C', 'check', '', '', '', 'check', 'yes'],
        ['c', 'C', 'check', '', '', '', 'check', 'yes'],
        [],
      ),
    );
    expect(p.items.map((m) => m.id)).toEqual(['c']);
    expect(p.warnings.length).toBe(4);
  });

  test('parseMetrics ignores rows that contain only unchecked checkboxes', () => {
    const p = parseMetrics(
      rows(
        [...metricsHeader, 'active'],
        ['c', 'C', 'check', '', '', '', 'check', 'yes', true],
        ['', '', '', '', '', '', '', '', false],
      ),
    );
    expect(p.items.map((m) => m.id)).toEqual(['c']);
    expect(p.warnings).toEqual([]);
  });

  test('parseMetrics reads the icon and skips a row without icon with a warning', () => {
    const p = parseMetrics(
      rows(
        metricsHeader,
        [
          'water',
          'Water',
          'number',
          'glasses',
          1,
          'habits',
          'water_drop',
          'at least 8',
        ],
        ['read', 'Read', 'check', '', '', 'habits', '📚', 'yes'],
        ['walk', 'Walk', 'check', '', '', 'habits', '', 'yes'],
      ),
    );
    expect(p.items.map((m) => m.icon)).toEqual(['water_drop', '📚']);
    expect(p.warnings.length).toBe(1);
    expect(p.warnings[0]).toContain('no icon');
  });

  test('parseMetrics throws without the icon column', () => {
    const e = thrown(() =>
      parseMetrics(rows(['id', 'name', 'kind', 'unit', 'step', 'group'])),
    );
    expect(e).toBeInstanceOf(HeaderException);
    expect(/** @type {HeaderException} */ (e).missing).toEqual(['icon']);
  });

  test('parseMetrics throws if a column is missing', () => {
    expect(() => parseMetrics(rows(['id', 'name']))).toThrow(HeaderException);
  });

  test('parseMetrics reads the goal', () => {
    const p = parseMetrics(
      rows(
        metricsHeader,
        ['meditate', 'Meditate', 'check', '', '', '', 'check', 'Yes'],
        ['smoke', 'Smoke', 'check', '', '', '', 'check', 'no'],
        ['steps', 'Steps', 'count', '', '', '', 'footprint', 'at least 8000'],
        ['coffee', 'Coffee', 'count', '', '', '', 'coffee', 'At  most 2'],
        ['sleep', 'Sleep', 'number', 'h', '', '', 'bedtime', 'AT LEAST 7'],
        [
          'weight',
          'Weight',
          'number',
          'kg',
          0.1,
          '',
          'monitor_weight',
          ' Between 75.5  and 80 ',
        ],
        ['fat', 'Body fat', 'number', '%', '', '', 'percent', 'at most20'],
        [
          'temp',
          'Temperature',
          'number',
          '°C',
          '',
          '',
          'thermostat',
          'between -1.5 and 0',
        ],
      ),
    );
    expect(p.warnings).toEqual([]);
    const checks = p.items.filter((m) => m instanceof CheckMetric);
    expect(checks.map((m) => m.goalIsYes)).toEqual([true, false]);
    const numbers = p.items.filter((m) => m instanceof NumberMetric);
    expect(numbers.map((m) => m.goal)).toStrictEqual([
      new NumberGoal({ atLeast: 8000 }),
      new NumberGoal({ atMost: 2 }),
      new NumberGoal({ atLeast: 7 }),
      new NumberGoal({ atLeast: 75.5, atMost: 80 }),
      new NumberGoal({ atMost: 20 }),
      new NumberGoal({ atLeast: -1.5, atMost: 0 }),
    ]);
  });

  test('parseMetrics reads the old kind yesno as check', () => {
    const p = parseMetrics(
      rows(metricsHeader, [
        'smoke',
        'Smoke',
        'yesno',
        '',
        '',
        '',
        'smoking_rooms',
        'no',
      ]),
    );
    expect(p.warnings).toEqual([]);
    expect(p.items).toStrictEqual([
      new CheckMetric({
        id: 'smoke',
        name: 'Smoke',
        icon: 'smoking_rooms',
        goalIsYes: false,
      }),
    ]);
  });

  test('parseMetrics skips a row with an invalid goal with a warning', () => {
    const p = parseMetrics(
      rows(
        metricsHeader,
        ['meditate', 'Meditate', 'check', '', '', '', 'check', 'maybe'],
        ['weight', 'Weight', 'number', 'kg', 0.1, '', 'monitor_weight', '< 75'],
        [
          'waist',
          'Waist',
          'number',
          'cm',
          0.5,
          '',
          'straighten',
          'at most 90 from 95',
        ],
        ['sleep', 'Sleep', 'number', 'h', '', '', 'bedtime', 'between 9 and 7'],
        [
          'fat',
          'Body fat',
          'number',
          '%',
          '',
          '',
          'percent',
          'between 20 and 20',
        ],
        [
          'steps',
          'Steps',
          'count',
          '',
          '',
          '',
          'footprint',
          'at least 8000 trend',
        ],
        ['water', 'Water', 'count', '', '', '', 'water_drop', 8],
        ['walk', 'Walk', 'count', '', '', '', 'directions_walk', ' 2.5 '],
        ['fruit', 'Fruit', 'count', '', '', '', 'nutrition', 'between 2'],
        ['tea', 'Tea', 'count', '', '', '', 'emoji_food_beverage', '>= 7'],
        ['juice', 'Juice', 'count', '', '', '', 'local_bar', '<=2'],
      ),
    );
    expect(p.items).toEqual([]);
    expect(p.warnings.length).toBe(11);
    expect(p.warnings[0]).toContain('use yes or no');
    expect(p.warnings[1]).toContain('at most 80, or between 7 and 9.');
    expect(p.warnings[2]).toContain('invalid goal "at most 90 from 95"');
    expect(p.warnings[3]).toContain(
      'The first number must be below the second.',
    );
    expect(p.warnings[4]).toContain(
      'The first number must be below the second.',
    );
    expect(p.warnings[5]).toContain('invalid goal "at least 8000 trend"');
    expect(p.warnings[6]).toContain(
      'invalid goal "8". Write at least or at most before the number.',
    );
    expect(p.warnings[7]).toContain(
      'invalid goal " 2.5 ". Write at least or at most before the number.',
    );
    expect(p.warnings[8]).toContain('invalid goal "between 2"');
    // The signs of older app versions.
    expect(p.warnings[9]).toContain(
      'invalid goal ">= 7". Use for example at least 8',
    );
    expect(p.warnings[10]).toContain(
      'invalid goal "<=2". Use for example at least 8',
    );
  });

  test('parseMetrics skips a row without goal with a warning', () => {
    const p = parseMetrics(
      rows(
        metricsHeader,
        ['read', 'Read', 'check', '', '', '', 'check', ''],
        ['waist', 'Waist', 'number', 'cm', 0.5, '', 'straighten'],
        ['water', 'Water', 'count', '', '', '', 'water_drop', ' '],
      ),
    );
    expect(p.items).toEqual([]);
    expect(p.invalid.map((r) => r.row)).toEqual([2, 3, 4]);
    expect(p.invalid[0].problem).toBe(
      'no goal. For a check metric, use yes or no.',
    );
    const numberProblem =
      'no goal. Use for example at least 8, at most 80, or between 7 and 9.';
    expect(p.invalid.slice(1).map((r) => r.problem)).toEqual([
      numberProblem,
      numberProblem,
    ]);
  });

  test('parseMetrics reads a sheet without the goal column as rows without goal', () => {
    const p = parseMetrics(
      rows(
        ['id', 'name', 'kind', 'unit', 'step', 'group', 'icon'],
        ['meditate', 'Meditate', 'check', '', '', '', 'check'],
        ['water', 'Water', 'count', '', '', '', 'water_drop'],
      ),
    );
    expect(p.items).toEqual([]);
    expect(p.invalid.map((r) => r.id)).toEqual(['meditate', 'water']);
    expect(p.invalid.every((r) => r.problem.startsWith('no goal'))).toBe(true);
  });

  test('parseMetrics reads kind count as a number metric with bars', () => {
    const p = parseMetrics(
      rows(metricsHeader, [
        'steps',
        'Steps',
        'count',
        '',
        100,
        '',
        'footprint',
        'at least 8000',
      ]),
    );
    expect(p.items.length).toBe(1);
    expect(p.items[0]).toBeInstanceOf(NumberMetric);
    expect(/** @type {NumberMetric} */ (p.items[0]).isCount).toBe(true);
  });

  test('parseMetrics reads numbers in text cells without zeros at the end', () => {
    const p = parseMetrics(
      rows(metricsHeader, [
        'year',
        2026,
        'number',
        '',
        '0.5',
        '',
        7,
        'at least 1',
      ]),
    );
    expect(p.items.length).toBe(1);
    const metric = /** @type {NumberMetric} */ (p.items[0]);
    expect(metric).toBeInstanceOf(NumberMetric);
    expect([metric.name, metric.step, metric.icon]).toEqual(['2026', 0.5, '7']);
    const small = parseMetrics(
      rows(metricsHeader, ['x', 0.1234567, 'check', '', '', '', 'check', 1e-7]),
    );
    expect(small.warnings.length).toBe(1);
    expect(small.warnings[0]).toContain('invalid goal "1e-7"');
  });

  test('parseLog reads numbers as text with a sign or without digits before or after the point', () => {
    const p = parseLog(
      rows(
        ['date', 'weight', 'water'],
        ['2026-09-30', '+82', '.5'],
        ['2026-10-01', '8.'],
      ),
      metrics,
    );
    expect(p.warnings).toEqual([]);
    expect(p.table.entries.map((e) => e.value)).toEqual([82, 0.5, 8]);
  });

  test('the text of an exception is the message only', () => {
    expect(new HeaderException(LOG_TITLE, ['date']).toString()).toBe(
      'Tab "Log" has no column(s): date',
    );
    expect(new MissingColumnException('water').toString()).toBe(
      'The log tab has no column "water".',
    );
  });

  test('parseLog reads one row per day and one column per metric', () => {
    const p = parseLog(
      rows(
        ['date', 'weight', 'meditate', 'water'],
        ['2026-09-29', 82.4, '', 8],
        ['2026-09-30', '82.1', 'x', 5],
      ),
      metrics,
    );
    expect(p.warnings).toEqual([]);
    expect(p.table.columns).toEqual(
      new Map([
        ['weight', 1],
        ['meditate', 2],
        ['water', 3],
      ]),
    );
    expect(p.table.rows).toEqual(
      new Map([
        [d29, 2],
        [d30, 3],
      ]),
    );
    expect(p.table.valueAt('weight', d30)).toBe(82.1);
    expect(p.table.valueAt('meditate', d30)).toBe(1);
    expect(p.table.valueAt('meditate', d29)).toBeNull();
  });

  test('parseLog warns about invalid cells and duplicate days, and ignores columns with no metric', () => {
    const p = parseLog(
      rows(
        ['date', 'weight', 'steps', 'meditate'],
        ['30/09/2026', 82.1],
        ['2026-09-29', 'heavy', 100, 2],
        ['2026-09-29', 82.0],
      ),
      metrics,
    );
    expect(p.table.entries.map((e) => [e.row, e.value])).toEqual([[4, 82]]);
    expect(p.table.rows.get(d29)).toBe(4);
    expect(p.table.columns.has('steps')).toBe(false);
    expect(p.warnings.length).toBe(4);
  });

  test('parseLog reads real dates and old text dates', () => {
    const p = parseLog(
      rows(['date', 'weight'], [46296, 81.9], ['2026-10-02', 82], [0, 83]),
      metrics,
    );
    expect(p.table.rows).toEqual(
      new Map([
        [Day.of(2026, 10, 1), 2],
        [Day.of(2026, 10, 2), 3],
      ]),
    );
    expect(p.warnings.length).toBe(1);
    expect(p.warnings[0]).toContain('invalid date "0"');
  });

  test('textDateRows finds the dates stored as text only', () => {
    expect(
      textDateRows(
        rows(
          ['date', 'weight'],
          ['2026-10-01', 1],
          [46297, 2],
          ['01/10/2026', 3],
          [],
          ['2026-10-03'],
        ),
      ),
    ).toEqual([
      { row: 2, date: Day.of(2026, 10, 1) },
      { row: 6, date: Day.of(2026, 10, 3) },
    ]);
  });

  test('parseLog reads x in any case and with spaces', () => {
    const p = parseLog(
      rows(['date', 'meditate'], ['2026-09-28', 'x'], ['2026-09-29', ' X ']),
      metrics,
    );
    expect(p.warnings).toEqual([]);
    expect(
      [Day.of(2026, 9, 28), d29, d30].map((d) =>
        p.table.valueAt('meditate', d),
      ),
    ).toEqual([1, 1, null]);
  });

  test('parseLog warns about other values of a check metric', () => {
    const p = parseLog(
      rows(['date', 'meditate'], ['2026-09-29', 'maybe'], ['2026-09-30', 'no']),
      metrics,
    );
    expect(p.table.entries).toEqual([]);
    expect(p.warnings.length).toBe(2);
    expect(p.warnings[0]).toContain('check value must be x');
  });

  test('legacyCheckCells changes the old yes values to x and the old no values to an empty cell', () => {
    const cells = legacyCheckCells(
      rows(
        ['date', 'weight', 'meditate'],
        ['2026-09-26', 1, 1],
        ['2026-09-27', 82, 'yes'],
        ['2026-09-28', 82, ' No '],
        ['2026-09-29', 82, 'TRUE'],
        ['2026-09-30', 82, 0],
        ['2026-10-01', 82, false],
        ['2026-10-02', 82, ''],
        ['2026-10-03', 82, 'maybe'],
        ['2026-10-04', 82, 'x'],
        ['2026-10-05', 82],
      ),
      metrics,
    );
    expect(cells).toEqual([
      { row: 2, column: 2, value: 'x' },
      { row: 3, column: 2, value: 'x' },
      { row: 4, column: 2, value: '' },
      { row: 5, column: 2, value: 'x' },
      { row: 6, column: 2, value: '' },
      { row: 7, column: 2, value: '' },
    ]);
  });

  test('parseLog throws if column A is not date', () => {
    expect(() => parseLog(rows(['day', 'weight']), metrics)).toThrow(
      HeaderException,
    );
  });

  test('columnLetter', () => {
    expect([0, 1, 25, 26, 27, 51, 52].map(columnLetter)).toEqual([
      'A',
      'B',
      'Z',
      'AA',
      'AB',
      'AZ',
      'BA',
    ]);
  });

  test('parseMetrics gives the row of each metric and the column of each header', () => {
    const t = parseMetrics(
      rows(
        [
          'kind',
          'id',
          'per_day',
          'name',
          'unit',
          'step',
          'group',
          'icon',
          'goal',
        ],
        ['check', 'read', 'one', 'Read', '', '', '', 'menu_book', 'yes'],
        [],
        [
          'number',
          'weight',
          '',
          'Weight',
          'kg',
          0.1,
          '',
          'monitor_weight',
          'at most 80',
        ],
      ),
    );
    expect(t.rows).toEqual(
      new Map([
        ['read', 2],
        ['weight', 4],
      ]),
    );
    expect(t.columns.get('id')).toBe(1);
    expect(t.columns.get('per_day')).toBe(2);
    expect(t.width).toBe(9);
    expect(t.lastRow).toBe(4);
  });

  test('parseMetrics keeps each invalid row with its cells and its problem', () => {
    const t = parseMetrics(
      rows(
        metricsHeader,
        ['walk', 'Walk', 'check', '', '', 'habits', '', 'yes'],
        ['read', 'Read', 'check', '', '', '', 'menu_book', 'yes'],
        ['read', 'Read again', 'check', '', '', '', 'menu_book', 'yes'],
      ),
    );
    expect(t.items.map((m) => m.id)).toEqual(['read']);
    expect(t.invalid.map((r) => r.row)).toEqual([2, 4]);
    const walk = t.invalid[0];
    expect(walk.id).toBe('walk');
    expect(walk.cells.get('group')).toBe('habits');
    expect(walk.problem.startsWith('no icon')).toBe(true);
    expect(t.invalid[1].problem).toBe('duplicate id "read"');
    expect(t.warnings).toEqual([
      `Metrics row 2: ${walk.problem}`,
      'Metrics row 4: duplicate id "read"',
    ]);
  });

  test('parseMetrics of an empty tab gives the header as the last row', () => {
    const t = parseMetrics(rows(metricsHeader));
    expect(t.lastRow).toBe(1);
    expect(t.width).toBe(metricsHeader.length);
  });

  test('parseMetricRow checks the cells of one row', () => {
    /**
     * @param {string} goal
     * @returns {Map<string, string>}
     */
    const cells = (goal) =>
      new Map([
        ['name', 'Water'],
        ['kind', 'count'],
        ['unit', 'glasses'],
        ['icon', 'water_drop'],
        ['goal', goal],
      ]);
    expect(parseMetricRow('water', cells('at least 8'))).toStrictEqual(
      new NumberMetric({
        id: 'water',
        name: 'Water',
        icon: 'water_drop',
        goal: new NumberGoal({ atLeast: 8 }),
        unit: 'glasses',
        isCount: true,
      }),
    );
    const e = thrown(() => parseMetricRow('water', cells('lots')));
    expect(e).toBeInstanceOf(InvalidMetricException);
    expect(
      /** @type {Error} */ (e).message.startsWith('invalid goal "lots"'),
    ).toBe(true);
    const empty = thrown(() => parseMetricRow('water', cells('')));
    expect(empty).toBeInstanceOf(InvalidMetricException);
    expect(/** @type {Error} */ (empty).message.startsWith('no goal')).toBe(
      true,
    );
  });

  test('isValidMetricId accepts lowercase letters, digits and two signs', () => {
    expect(isValidMetricId('morning_teeth-2')).toBe(true);
    expect(isValidMetricId('Morning')).toBe(false);
    expect(isValidMetricId('')).toBe(false);
  });
});
