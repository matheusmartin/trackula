// The storage of the metrics and the log.

/** @import { DeletedMetric } from '../model/deleted_metric.js' */
/** @import { LogTable, LogWrite } from '../model/log_entry.js' */
/** @import { Metric } from '../model/metric.js' */
/** @import { MetricsTable } from '../model/metrics_table.js' */
/** @import { MetricsWrite } from '../model/metrics_write.js' */

/**
 * The fields of a {@link Snapshot}.
 * @typedef {object} SnapshotFields
 * @property {MetricsTable} metricsTable
 * @property {LogTable} log
 * @property {string[]} warnings
 * @property {DeletedMetric[]} [deleted] Empty by default.
 */

/** The data of the spreadsheet at one point in time. */
export class Snapshot {
  /** @param {SnapshotFields} fields */
  constructor({ metricsTable, log, warnings, deleted = [] }) {
    /** The `Metrics` tab: the metrics, their rows and the invalid rows. */
    this.metricsTable = metricsTable;
    /** The `Log` tab. */
    this.log = log;
    this.warnings = warnings;
    /**
     * The `Log` columns without a metric, in column order. See `deletedMetrics`
     * in `deleted_metric.js`.
     */
    this.deleted = deleted;
    Object.freeze(this);
  }

  /** @returns {Metric[]} All valid metrics, in sheet order. */
  get metrics() {
    return this.metricsTable.items;
  }
}

/**
 * A plan of a change to the `Log` tab: it gets the latest `Log` tab and gives
 * the write, or null if nothing changes.
 * @typedef {(log: LogTable) => LogWrite | null} LogPlan
 */

/**
 * The storage of the metrics and the log. `SheetsStore` uses Google Sheets. The
 * tests use `testing/sample_store.js`, with sample data in memory. A subclass
 * gives `refreshRules`, `load`, `apply` and `applyMetrics`.
 * @abstract
 */
export class Store {
  /**
   * Sets the data validation rules of the sheet again.
   * @abstract
   * @returns {Promise<void>}
   */
  async refreshRules() {
    throw new Error('Not implemented');
  }

  /**
   * Reads the metrics and the log, and validates each row.
   * @abstract
   * @returns {Promise<Snapshot>}
   */
  async load() {
    throw new Error('Not implemented');
  }

  /**
   * Writes `write`. Callers use {@link Store#change} or
   * {@link Store#changeAll}, which plan the write on the latest data.
   * @abstract
   * @param {LogWrite} _write
   * @returns {Promise<void>}
   */
  async apply(_write) {
    throw new Error('Not implemented');
  }

  /**
   * Writes `write` to the `Metrics` tab. Callers use
   * {@link Store#changeMetrics}, which plans the write on the latest data.
   * @abstract
   * @param {MetricsWrite} _write
   * @returns {Promise<void>}
   */
  async applyMetrics(_write) {
    throw new Error('Not implemented');
  }

  /**
   * Reads the latest data, writes the changes of `plan` to the `Metrics` tab,
   * sets the rules again and reads the data again. The last load adds the `Log`
   * column of a new metric.
   *
   * The rules follow the new kinds and the new columns. See
   * {@link Store#refreshRules}.
   * @param {(metricsTable: MetricsTable) => MetricsWrite[]} plan
   * @returns {Promise<Snapshot>}
   */
  async changeMetrics(plan) {
    const writes = plan((await this.load()).metricsTable);
    for (const write of writes) {
      await this.applyMetrics(write);
    }
    if (writes.length > 0) await this.refreshRules();
    return this.load();
  }

  /**
   * Reads the latest data, writes the change of `plan` on it, and reads the
   * data again.
   *
   * The read before the write keeps row numbers correct after manual edits in
   * the sheet.
   * @param {LogPlan} plan
   * @returns {Promise<Snapshot>}
   */
  async change(plan) {
    return this.changeAll([plan]);
  }

  /**
   * Runs `plans` one after the other, each on the latest data. So a plan sees
   * the row that an earlier plan added for the same day.
   * @param {LogPlan[]} plans
   * @returns {Promise<Snapshot>}
   */
  async changeAll(plans) {
    let data = await this.load();
    for (const plan of plans) {
      const write = plan(data.log);
      if (write == null) continue;
      await this.apply(write);
      data = await this.load();
    }
    return data;
  }
}
