// A store with sample data in memory, for the tests. It uses the same parsers
// and write plans as SheetsStore.
import { deletedMetrics } from '../../model/deleted_metric.js';
import { AppendRow, SetCell } from '../../model/log_entry.js';
import {
  AddMetricsColumns,
  DeleteMetricRow,
  MoveMetricRow,
  SetMetricCells,
} from '../../model/metrics_write.js';
import { roundToStep } from '../../model/number_input.js';
import { roundHalfAwayFromZero } from '../../model/numbers.js';
import { metricsHeader, parseLog, parseMetrics } from '../../model/parse.js';
import { Snapshot, Store } from '../store.js';
import { Random } from './random.js';

/** @import { Day } from '../../model/day.js' */
/** @import { LogWrite } from '../../model/log_entry.js' */
/** @import { MetricsWrite } from '../../model/metrics_write.js' */
/** @import { Cell } from '../../model/parse.js' */

/**
 * Sample metrics and 120 days of sample values in memory, for the tests.
 * Nothing goes to Google Sheets.
 *
 * It keeps the tabs as rows of cells, as the Sheets API returns them, and uses
 * the same parsers and write plans as `SheetsStore`. `today` has no values, so
 * that a test can try all inputs. It has no `Score` column: the app calculates
 * the scores that it shows from the values.
 */
export class SampleStore extends Store {
  /**
   * @type {Cell[][]}
   * @private
   */
  metricRows;

  /**
   * @type {Cell[][]}
   * @private
   */
  log;

  /** @param {Day} today */
  constructor(today) {
    super();
    this.metricRows = [metricsHeader, ...SampleStore.sampleMetrics].map(
      (row) => [...row],
    );
    this.log = SampleStore.sampleLog(today);
  }

  /** @returns {Promise<void>} */
  async refreshRules() {}

  /**
   * Reads the sample data. As in `SheetsStore`, a metric without a `Log` column
   * gets one at the end.
   * @returns {Promise<Snapshot>}
   */
  async load() {
    const metrics = parseMetrics(this.metricRows);
    const header = this.log[0];
    header.push(
      ...metrics.items.map((m) => m.id).filter((id) => !header.includes(id)),
    );
    const ids = new Map(metrics.items.map((m) => [m.id, m]));
    const parsed = parseLog(this.log, ids);
    const known = new Set([
      ...ids.keys(),
      ...metrics.invalid.map((row) => row.id),
    ]);
    return new Snapshot({
      metricsTable: metrics,
      log: parsed.table,
      warnings: [...metrics.warnings, ...parsed.warnings],
      deleted: deletedMetrics(this.log, known),
    });
  }

  /**
   * @param {LogWrite} write
   * @returns {Promise<void>}
   */
  async apply(write) {
    if (write instanceof AppendRow) this.log.push([...write.toCells()]);
    else if (write instanceof SetCell) {
      set(this.log[write.row - 1], write.column, write.value ?? '');
    }
  }

  /**
   * @param {MetricsWrite} write
   * @returns {Promise<void>}
   */
  async applyMetrics(write) {
    const rows = this.metricRows;
    if (write instanceof SetMetricCells) {
      while (rows.length < write.row) {
        rows.push([]);
      }
      for (const [column, value] of write.cells) {
        set(rows[write.row - 1], column, value);
      }
    } else if (write instanceof AddMetricsColumns) {
      write.names.forEach((name, i) => set(rows[0], write.start + i, name));
    } else if (write instanceof DeleteMetricRow) {
      rows.splice(write.row - 1, 1);
    } else if (write instanceof MoveMetricRow) {
      const [row] = rows.splice(write.row - 1, 1);
      rows.splice(
        write.before > write.row ? write.before - 2 : write.before - 1,
        0,
        row,
      );
    }
  }

  /**
   * The rows of the sample metrics, without the header.
   * @type {Cell[][]}
   */
  static sampleMetrics = [
    [
      'weight',
      'Weight',
      'number',
      'kg',
      0.1,
      'Health',
      'monitor_weight',
      'at most 80',
    ],
    [
      'waist',
      'Waist',
      'number',
      'cm',
      0.5,
      'Health',
      'straighten',
      'between 85 and 90',
    ],
    ['teeth', 'Morning teeth', 'check', '', '', 'Hygiene', 'dentistry', 'yes'],
    ['shower', 'Morning shower', 'check', '', '', 'Hygiene', 'shower', 'yes'],
    [
      'meditate',
      'Meditate',
      'check',
      '',
      '',
      'Activities',
      'self_improvement',
      'yes',
    ],
    ['read', 'Read', 'check', '', '', 'Activities', 'menu_book', 'yes'],
    [
      'water',
      'Water',
      'count',
      'glasses',
      1,
      'Nutrition',
      'water_drop',
      'at least 8',
    ],
    [
      'walk',
      'Walk',
      'count',
      'min',
      10,
      'Activities',
      'directions_walk',
      'at least 30',
    ],
    ['vitamins', 'Vitamins', 'check', '', '', 'Nutrition', 'pill', 'yes'],
  ];

  /**
   * The waist `daysAgo` days before today, for the 120 days of
   * {@link SampleStore.sampleLog}: once a week, it goes down from 95 cm (119
   * days ago) to 92 cm (7 days ago), in steps of 0.5 cm. Null on the other
   * days.
   * @param {number} daysAgo
   * @returns {number | null}
   */
  static sampleWaist(daysAgo) {
    return daysAgo % 7 === 0
      ? roundHalfAwayFromZero((95 - (120 - daysAgo) / 40) * 2) / 2
      : null;
  }

  /**
   * One row for each of the 120 days before `today`. Values are random, with a
   * fixed seed: the same each time.
   * @param {Day} today
   * @returns {Cell[][]}
   */
  static sampleLog(today) {
    const random = new Random(7);
    let weight = 84;
    /** @type {Cell[][]} */
    const rows = [['date', ...SampleStore.sampleMetrics.map((m) => m[0])]];
    for (let i = 120; i >= 1; i--) {
      /** @type {Cell[]} */
      const row = [today.addDays(-i).toString()];
      for (const m of SampleStore.sampleMetrics) {
        if (random.nextDouble() < 0.15) {
          row.push('');
        } else if (m[0] === 'weight') {
          weight += (random.nextDouble() - 0.55) * 0.4;
          row.push(roundToStep(weight, 0.1));
        } else if (m[0] === 'waist') {
          row.push(SampleStore.sampleWaist(i) ?? '');
        } else if (m[2] === 'check') {
          row.push(random.nextDouble() < 0.75 ? 'x' : '');
        } else if (m[0] === 'water') {
          row.push(3 + random.nextInt(6));
        } else {
          row.push(10 * (1 + random.nextInt(6)));
        }
      }
      rows.push(row);
    }
    return rows;
  }
}

/**
 * Sets the cell `column` of `cells` to `value`. Adds empty cells before it if
 * the row is shorter.
 * @param {Cell[]} cells
 * @param {number} column
 * @param {Cell} value
 */
function set(cells, column, value) {
  while (cells.length <= column) {
    cells.push('');
  }
  cells[column] = value;
}
