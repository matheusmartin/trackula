import { describe, expect, test } from 'vitest';
import { Day } from '../model/day.js';
import { planCount, planValue } from '../model/log_entry.js';
import { CheckMetric, NumberGoal } from '../model/metric.js';
import {
  planDeleteMetric,
  planMoveMetric,
  planSaveMetric,
} from '../model/metrics_write.js';
import {
  LOG_TITLE,
  METRICS_TITLE,
  metricsHeader,
  parseMetrics,
} from '../model/parse.js';
import { goalRulePattern } from './sheets_store.js';
import { FakeSheets } from './testing/fake_sheets.js';

/** @import { Metric, NumberMetric } from '../model/metric.js' */
/** @import { MetricsWrite } from '../model/metrics_write.js' */

describe('SheetsStore', () => {
  const d1 = Day.of(2026, 9, 29);
  const d2 = Day.of(2026, 9, 30);
  const d3 = Day.of(2026, 10, 1);

  /**
   * A sheet with goals. The `Log` tab has no free column.
   * @returns {FakeSheets}
   */
  const sheet = () =>
    new FakeSheets({
      metrics: [
        [...metricsHeader],
        [
          'weight',
          'Weight',
          'number',
          'kg',
          0.1,
          'body',
          'monitor_weight',
          'at most 80',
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
          'water',
          'Water',
          'count',
          'glasses',
          1,
          'habits',
          'water_drop',
          'at least 4',
        ],
      ],
      log: [
        ['date', 'weight', 'meditate', 'water'],
        // Weight 1 (at most 80), meditate 1 (x), water 0.5 (2 of 4): 2.5 / 3 =
        // 83.3.
        [d1.serial, 79.5, 'x', 2],
        // Weight 0, meditate 0 (no x), water 0 (no value after the first
        // value): 0.
        [d2.serial, 82, ''],
        // Only a date: meditate 0 and water 0. Weight has no value, so it does
        // not count: 0.
        [d3.serial],
      ],
      logColumns: 4,
    });

  /**
   * @param {FakeSheets} fake
   * @param {string} id
   * @returns {Promise<Metric>}
   */
  const metric = async (fake, id) =>
    /** @type {Metric} */ (
      (await fake.store.load()).metrics.find((m) => m.id === id)
    );

  /**
   * @param {FakeSheets} fake
   * @param {string} id
   * @returns {Promise<NumberMetric>}
   */
  const numberMetric = async (fake, id) =>
    /** @type {NumberMetric} */ (await metric(fake, id));

  /**
   * @param {FakeSheets} fake
   * @param {string} id
   * @returns {Promise<CheckMetric>}
   */
  const checkMetric = async (fake, id) =>
    /** @type {CheckMetric} */ (await metric(fake, id));

  /**
   * The write of `write` in a list, or an empty list if it is null.
   * @param {MetricsWrite | null} write
   * @returns {MetricsWrite[]}
   */
  const listOfNotNull = (write) => (write === null ? [] : [write]);

  test('the app does not add a Score column, and does not change or read an old one', async () => {
    const fake = sheet();
    await fake.store.load();
    expect(fake.log[0]).toEqual(['date', 'weight', 'meditate', 'water']);
    expect(fake.numberRuleColumns).toEqual([]);

    // An old Score column of an older app version.
    fake.log[0].push('Score');
    fake.log[1].push(12);
    fake.columnCounts.set(LOG_TITLE, 5);
    fake.calls.length = 0;
    const snapshot = await fake.store.load();
    expect(fake.calls).toEqual(['GET values:batchGet']);
    expect(fake.logColumn('Score')).toEqual([12, null, null]);
    expect(snapshot.warnings).toEqual([]);
    // The Score column is not a metric, and not a deleted metric.
    expect([...snapshot.log.columns.keys()]).toEqual([
      'weight',
      'meditate',
      'water',
    ]);
    expect(snapshot.deleted).toEqual([]);
  });

  test('the load gives the metric rows and the log columns of deleted metrics', async () => {
    const fake = sheet();
    fake.metrics.splice(2, 1);
    const snapshot = await fake.store.load();

    expect(snapshot.metricsTable.rows).toEqual(
      new Map([
        ['weight', 2],
        ['water', 3],
      ]),
    );
    expect(snapshot.deleted.length).toBe(1);
    const meditate = snapshot.deleted[0];
    expect(meditate.id).toBe('meditate');
    expect(meditate.values).toBe(1);
    expect(meditate.lastDay).toBe(d1);
    expect(meditate.isCheck).toBe(true);
  });

  test('the goal rule accepts the same goals as the parser', () => {
    const rule = new RegExp(goalRulePattern);
    const goals = [
      'yes',
      'No',
      'at least 8',
      'At  Most 2',
      '>= 7',
      '<=75.5',
      'at least8',
      'between 7 and 9',
      ' Between  -1.5 and 0 ',
      '8',
      '-5',
      '8.',
      'at least',
      'at most 80 from 83.5',
      'at least 7 from 5',
      'between 7',
      'between 7 and',
      '7 and 9',
      'between7 and 9',
      'between 7 to 9',
      'maybe',
      '< 75',
      'trend',
      'at most 80 trend',
    ];
    for (const goal of goals) {
      const parsed = ['check', 'number'].some(
        (kind) =>
          parseMetrics([
            metricsHeader,
            ['x', 'X', kind, '', '', '', 'check', goal],
          ]).items.length > 0,
      );
      expect(rule.test(goal.toLowerCase()), goal).toBe(parsed);
    }
  });

  test('the load changes the old yes and no values of a check metric to x and an empty cell', async () => {
    const fake = sheet();
    fake.log[1][2] = 'yes';
    fake.log[2][2] = 'no';
    fake.log[3].push(null, true);
    const snapshot = await fake.store.load();

    expect(fake.logColumn('meditate')).toEqual(['x', null, 'x']);
    expect(snapshot.log.valueAt('meditate', d3)).toBe(1);
    expect(snapshot.warnings).toEqual([]);
  });

  test('a load only reads the sheet, also after a goal change', async () => {
    const fake = sheet();
    await fake.store.load();
    fake.calls.length = 0;

    fake.metrics[2][7] = 'no';
    const snapshot = await fake.store.load();
    expect(fake.calls).toEqual(['GET values:batchGet']);
    expect((await checkMetric(fake, 'meditate')).goalIsYes).toBe(false);
    expect(snapshot.log.valueAt('meditate', d1)).toBe(1);
  });

  test('a write in the app writes a new row or one cell', async () => {
    const fake = sheet();
    const water = await numberMetric(fake, 'water');
    const d4 = Day.of(2026, 10, 2);

    const added = await fake.store.change((log) =>
      planCount(water, d4, [{ delta: 1 }, { delta: 1 }], log),
    );
    expect(added.log.valueAt('water', d4)).toBe(2);
    expect(fake.logColumn('water')).toEqual([2, null, null, 2]);

    fake.calls.length = 0;
    await fake.store.change((log) => planCount(water, d2, [{ delta: 1 }], log));
    expect(fake.logColumn('water')).toEqual([2, 1, null, 2]);
    expect(fake.calls.filter((c) => !c.startsWith('GET'))).toEqual([
      'PUT Log!D3',
    ]);
  });

  test('a sheet without the goal column has no valid metric', async () => {
    const fake = sheet();
    for (const row of fake.metrics) {
      row.pop();
    }
    const snapshot = await fake.store.load();
    // Without the goal column, no row has a goal: each row is invalid.
    expect(snapshot.metrics.map((m) => m.id)).toEqual([]);
    expect(snapshot.warnings.filter((w) => w.includes('no goal')).length).toBe(
      3,
    );
  });

  test('a Log tab with only the date header gets the metric columns in one change', async () => {
    const fake = sheet();
    fake.log.length = 0;
    fake.log.push(['date']);
    fake.columnCounts.set(LOG_TITLE, 26);
    await fake.store.load();
    expect(fake.log[0]).toEqual(['date', 'weight', 'meditate', 'water']);
    // Weight (B) and water (D). Meditate (C) gets the x dropdown.
    expect(fake.numberRuleColumns).toEqual(['B', 'D']);
    expect(fake.calls.filter((c) => c === 'PUT Log!B1').length).toBe(1);
  });

  test('changeAll runs each plan on the data after the write before it', async () => {
    const fake = sheet();
    const water = await numberMetric(fake, 'water');
    const meditate = await checkMetric(fake, 'meditate');
    const d4 = Day.of(2026, 10, 2);
    fake.calls.length = 0;

    const snapshot = await fake.store.changeAll([
      (log) => planCount(water, d4, [{ delta: 2 }], log),
      (log) => planValue(meditate, d4, 1, log),
      // Row 3 has no x already: no write.
      (log) => planValue(meditate, d2, null, log),
    ]);
    // The second plan writes in the row that the first plan added.
    expect(fake.log.length).toBe(5);
    expect(snapshot.log.valueAt('water', d4)).toBe(2);
    expect(snapshot.log.valueAt('meditate', d4)).toBe(1);
    // A load before the first plan, and one after each write.
    expect(fake.calls.filter((c) => c === 'GET values:batchGet').length).toBe(
      3,
    );
  });

  test('changeMetrics adds a metric row and its Log column with its rule', async () => {
    const fake = sheet();
    await fake.store.load();
    fake.numberRuleColumns.length = 0;
    const read = new CheckMetric({
      id: 'read',
      name: '=Read',
      icon: 'menu_book',
      group: 'habits',
    });

    const snapshot = await fake.store.changeMetrics((table) =>
      planSaveMetric(table, read),
    );
    expect(fake.metrics[4]).toEqual([
      'read',
      '=Read',
      'check',
      '',
      '',
      'habits',
      'menu_book',
      'yes',
    ]);
    expect(snapshot.metrics.at(-1)).toEqual(read);
    expect(fake.log[0][4]).toBe('read');
    expect(snapshot.log.columns.get('read')).toBe(4);
    expect(snapshot.warnings).toEqual([]);
  });

  test('changeMetrics writes a new kind and goal and sets the rules again', async () => {
    const fake = sheet();
    await fake.store.load();
    fake.numberRuleColumns.length = 0;
    const weight = await numberMetric(fake, 'weight');

    const goal = new NumberGoal({ atLeast: 2 });
    const snapshot = await fake.store.changeMetrics((table) =>
      planSaveMetric(table, weight.copy({ isCount: true, goal })),
    );
    expect(fake.metrics[1]).toEqual([
      'weight',
      'Weight',
      'count',
      'kg',
      0.1,
      'body',
      'monitor_weight',
      'at least 2',
    ]);
    expect(snapshot.metrics[0]).toEqual(weight.copy({ isCount: true, goal }));
    // The rules are set again: the weight column of the Log tab keeps its
    // number rule.
    expect(fake.numberRuleColumns).toContain('B');
  });

  test('changeMetrics deletes and moves rows but the Log keeps the values', async () => {
    const fake = sheet();
    await fake.store.load();

    const moved = await fake.store.changeMetrics((table) =>
      listOfNotNull(planMoveMetric(table, 'water', true)),
    );
    expect(moved.metrics.map((m) => m.id)).toEqual([
      'weight',
      'water',
      'meditate',
    ]);
    expect(fake.metrics[2][0]).toBe('water');

    const deleted = await fake.store.changeMetrics((table) => [
      planDeleteMetric(table, 'meditate'),
    ]);
    expect(deleted.metrics.map((m) => m.id)).toEqual(['weight', 'water']);
    expect(fake.metrics.length).toBe(3);
    expect(deleted.deleted.map((d) => d.id)).toEqual(['meditate']);
    expect(fake.log[0][2]).toBe('meditate');
  });

  test('changeMetrics adds rows to a full tab and the goal column to an older tab', async () => {
    const fake = sheet();
    for (const row of fake.metrics) {
      row.pop();
    }
    fake.rowCounts.set(METRICS_TITLE, 4);
    fake.columnCounts.set(METRICS_TITLE, 7);
    await fake.store.load();

    const read = new CheckMetric({
      id: 'read',
      name: 'Read',
      icon: 'menu_book',
      goalIsYes: false,
    });
    const snapshot = await fake.store.changeMetrics((table) =>
      planSaveMetric(table, read),
    );
    expect(fake.rowCounts.get(METRICS_TITLE)).toBe(5);
    expect(fake.columnCounts.get(METRICS_TITLE)).toBe(8);
    expect(fake.metrics[0][7]).toBe('goal');
    expect(fake.metrics[4][7]).toBe('no');
    expect(snapshot.metrics.at(-1)).toEqual(read);
  });
});

/**
 * The JSON of the `:batchUpdate` requests, field by field. The code writes the
 * JSON itself, so these tests find a wrong field name before the real API does.
 * The expected JSON is in the form of the Sheets API v4 reference.
 */
describe('SheetsRequests', () => {
  /**
   * @param {string} text
   * @returns {unknown}
   */
  const json = (text) => JSON.parse(text);

  /**
   * The rule of `column` of the tab `tabId` with `condition`.
   * @param {number} tabId
   * @param {number} column
   * @param {string} condition
   * @returns {string}
   */
  const rule = (tabId, column, condition) => `
    {"setDataValidation": {
        "range": {"sheetId": ${tabId}, "startRowIndex": 1, "startColumnIndex": ${column}, "endColumnIndex": ${column + 1}},
        "rule": {"condition": ${condition}, "strict": true, "showCustomUi": true}}}`;

  /**
   * @param {string} text
   * @returns {string}
   */
  const formula = (text) =>
    `{"type": "CUSTOM_FORMULA", "values": [{"userEnteredValue": ${JSON.stringify(text)}}]}`;

  const metricsRules = [
    rule(
      1,
      2,
      `{"type": "ONE_OF_LIST", "values": [{"userEnteredValue": "check"}, {"userEnteredValue": "number"},
        {"userEnteredValue": "count"}]}`,
    ),
    rule(1, 6, formula('=OR(REGEXMATCH(G2, "^[a-z0-9_]+$"), LEN(G2) <= 16)')),
    rule(
      1,
      7,
      formula(
        '=REGEXMATCH(LOWER(TO_TEXT(H2)), "^ *(yes|no|(at +least|at +most) *-?[0-9]+([.][0-9]+)?' +
          '|between +-?[0-9]+([.][0-9]+)? +and +-?[0-9]+([.][0-9]+)?) *$")',
      ),
    ),
  ];

  const dateRules = [
    `{"repeatCell": {
        "range": {"sheetId": 2, "startRowIndex": 1, "startColumnIndex": 0, "endColumnIndex": 1},
        "cell": {"userEnteredFormat": {"numberFormat": {"type": "DATE", "pattern": "yyyy-mm-dd"}}},
        "fields": "userEnteredFormat.numberFormat"}}`,
    rule(2, 0, '{"type": "DATE_IS_VALID"}'),
  ];

  test('ensureTabs adds both tabs with their headers and rules', async () => {
    const fake = new FakeSheets({
      metrics: [],
      log: [],
      logColumns: 26,
      tabs: new Set(),
    });
    await fake.store.ensureTabs();

    /**
     * @param {string} title
     * @returns {string}
     */
    const addSheet = (title) =>
      `{"addSheet": {"properties": {"title": "${title}", "gridProperties": {"frozenRowCount": 1}}}}`;
    expect(fake.requests).toEqual(
      [
        addSheet(METRICS_TITLE),
        addSheet(LOG_TITLE),
        ...metricsRules,
        ...dateRules,
      ].map(json),
    );
    expect(fake.metrics).toEqual([metricsHeader]);
    expect(fake.log).toEqual([['date']]);

    // The new tabs load without warnings and without metrics.
    const loaded = await fake.store.load();
    expect(loaded.warnings).toEqual([]);
    expect(loaded.metrics).toEqual([]);
  });

  test('ensureTabs changes nothing if both tabs are there', async () => {
    const fake = new FakeSheets({ metrics: [], log: [], logColumns: 26 });
    await fake.store.ensureTabs();
    expect(fake.requests).toEqual([]);
    expect(fake.calls).toEqual(['GET ']);
  });

  test('refreshRules sends the rules of both tabs', async () => {
    const fake = new FakeSheets({
      metrics: [
        [...metricsHeader],
        [
          'weight',
          'Weight',
          'number',
          'kg',
          0.1,
          'body',
          'monitor_weight',
          'at most 80',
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
      ],
      log: [['date', 'meditate', 'weight', 'gone', 'Score']],
      logColumns: 5,
    });
    await fake.store.refreshRules();

    const clearRules =
      '{"setDataValidation": {"range": {"sheetId": 1, "startRowIndex": 1}}}';
    const check =
      '{"type": "ONE_OF_LIST", "values": [{"userEnteredValue": "x"}]}';
    expect(fake.requests).toEqual(
      [
        clearRules,
        ...metricsRules,
        ...dateRules,
        rule(2, 1, check),
        rule(2, 2, formula('=ISNUMBER(C2)')),
        // Column D has no metric, and E is an old Score column: no rule.
      ].map(json),
    );
  });

  test('a new column appends the dimension that the Log tab needs', async () => {
    const fake = new FakeSheets({
      metrics: [
        [...metricsHeader],
        [
          'water',
          'Water',
          'count',
          'glasses',
          1,
          'habits',
          'water_drop',
          'at least 8',
        ],
      ],
      log: [['date']],
      logColumns: 1,
    });
    await fake.store.load();

    expect(fake.requests).toEqual(
      [
        '{"appendDimension": {"sheetId": 2, "dimension": "COLUMNS", "length": 1}}',
        rule(2, 1, formula('=ISNUMBER(B2)')),
      ].map(json),
    );
  });
});
