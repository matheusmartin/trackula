// The key numbers and the charts of one metric in the time window of the detail
// screen.
import { CheckMetric } from '../../model/metric.js';
import {
  dayLabel,
  dayText,
  formatDays,
  formatFixed,
  formatNumber,
  formatPercent,
  formatValue,
  formatValueChange,
  weekdayNames,
  withUnit,
} from '../../model/format.js';
import { stepDecimals } from '../../model/number_input.js';
import { roundHalfAwayFromZero } from '../../model/numbers.js';
import {
  countStats,
  numberStats,
  streakLengths,
  streakRanges,
  withoutOpenToday,
  checkStats,
} from '../../model/stats.js';
import { Aggregate, zoomBars } from '../../model/zoom.js';
import { ChartGrid, KeyNumbers } from './chart_parts.jsx';
import { BarChart, LineChart, TimeBars } from './charts.jsx';
import { Symbol } from '../components/symbol.jsx';
import './metric_charts.css';

/** @import { JSX } from 'preact' */
/** @import { Day } from '../../model/day.js' */
/** @import { Metric, NumberMetric } from '../../model/metric.js' */
/** @import { CountStats, DayValue, NumberStats } from '../../model/stats.js' */
/** @import { CheckStats } from '../../model/stats.js' */
/** @import { ZoomBar, ZoomWindow } from '../../model/zoom.js' */
/** @import { ChartItem } from './chart_parts.jsx' */

/**
 * The key numbers and the charts of one metric in the time `window` of the
 * detail screen. The score has its own numbers and charts: see `ScoreCharts`.
 *
 * - `values`: the value of each day with a value. For check metrics: 1 for `x`,
 *   as the rate bars expect.
 * - `points`: the points of the metric on each day that it counts in the score.
 *   See `pointsByMetric`. The streaks and the strength of a check metric use
 *   them: they count the days that reach the goal.
 * - `onBar`: a click on a bar over time calls it with the bar. Example: the
 *   calendar shows the month of the bar.
 *
 * Today is not over: without a value on today, the key numbers and the charts
 * do not count today. See `withoutOpenToday`.
 * @param {object} props
 * @param {Metric} props.metric
 * @param {ZoomWindow} props.window
 * @param {Map<Day, number>} props.values
 * @param {Map<Day, number>} props.points
 * @param {((bar: ZoomBar) => void) | null} [props.onBar] Default: null, no
 *     clicks.
 * @returns {JSX.Element}
 */
export function MetricCharts({ metric, window, values, points, onBar = null }) {
  const days = withoutOpenToday(window.days, values, window.today);
  /** @type {JSX.Element} */
  let content;
  if (values.size === 0) {
    // No value on any day: one card that tells what to do, not many empty
    // charts.
    content = <NoData score={false} />;
  } else if (metric instanceof CheckMetric) {
    content = (
      <CheckCharts
        metric={metric}
        window={window}
        days={days}
        values={values}
        stats={checkStats(new Set(values.keys()), points, days)}
        onBar={onBar}
      />
    );
  } else if (metric.isCount) {
    content = (
      <CountCharts
        metric={metric}
        window={window}
        days={days}
        values={values}
        stats={countStats(values, days)}
        onBar={onBar}
      />
    );
  } else {
    content = (
      <NumberCharts
        metric={metric}
        window={window}
        days={days}
        values={values}
        stats={numberStats(values, days)}
        onBar={onBar}
      />
    );
  }
  return <div class="metric-charts">{content}</div>;
}

/**
 * The card of a metric with no value on any day.
 * @param {object} props
 * @param {boolean} props.score True for the score.
 * @returns {JSX.Element}
 */
export function NoData({ score }) {
  return (
    <div class="metric-charts-no-data">
      <Symbol name="show_chart" size={32} colour="var(--on-surface-variant)" />
      <h3 class="metric-charts-no-data-title title-medium">
        {score ? 'No score yet' : 'No values yet'}
      </h3>
      <p class="metric-charts-no-data-text body-medium">
        {score
          ? 'Record a day on the Today page. Then the score and its charts show here.'
          : 'Record a day in the calendar below. Then the numbers and the charts show here.'}
      </p>
    </div>
  );
}

/**
 * The name of a bar unit in a description, for example "week".
 * @param {ZoomWindow} window
 * @returns {string}
 */
export function unitName(window) {
  return window.unit.toLowerCase();
}

/**
 * The sentence of a bar chart that shows a month in the calendar on a click.
 */
const BAR_TAP = 'Tap a bar to show its month in the calendar.';

/**
 * The options of {@link timeBarItem}.
 * @typedef {object} TimeBarOptions
 * @property {boolean} [fixedScale] True: the top of the scale comes from all
 *     bars, so that it does not change while the window moves. For sums.
 *     Default: false.
 * @property {boolean} [showsRange] Default: false.
 * @property {number | null} [max] Fixes the top of the scale, for example 100
 *     for percentages. Default: null.
 * @property {(value: number) => string} [format] The text of a value. Default:
 *     at most 1 decimal.
 * @property {((bar: ZoomBar) => void) | null} [onBar] A click on a bar calls
 *     it. The description then tells it. Default: null, no clicks.
 */

/**
 * The bars of the window, in a wide card.
 * @param {string} title
 * @param {string} description
 * @param {ZoomWindow} window
 * @param {Map<Day, number>} values
 * @param {Aggregate} aggregate
 * @param {TimeBarOptions} [options]
 * @returns {ChartItem}
 */
export function timeBarItem(
  title,
  description,
  window,
  values,
  aggregate,
  {
    fixedScale = false,
    showsRange = false,
    max = null,
    format = (v) => formatNumber(v),
    onBar = null,
  } = {},
) {
  return {
    key: title,
    wide: true,
    content: () => {
      const bars = zoomBars(
        values,
        aggregate,
        window.allStarts,
        window.unit,
        window.first,
        window.today,
      );
      const all = bars.flatMap((b) => (b.value == null ? [] : [b.value]));
      // A window without bars, for example with values only after today: the
      // card says that there are no values.
      const starts = window.starts;
      const firstInView =
        starts.length === 0 ? -1 : window.allStarts.indexOf(starts[0]);
      return (
        <TimeBars
          title={title}
          description={
            onBar == null ? description : `${description} ${BAR_TAP}`
          }
          bars={
            firstInView < 0
              ? []
              : bars.slice(firstInView, firstInView + starts.length)
          }
          barUnit={window.unit}
          format={format}
          max={max ?? (fixedScale && all.length > 0 ? Math.max(...all) : null)}
          showsRange={showsRange}
          onBar={onBar}
        />
      );
    },
  };
}

/**
 * The charts of a check metric. The streaks and the strength follow the goal:
 * with the goal `no`, a streak is a run of days without `x`. Examples: "current
 * streak", "current streak without x".
 * @param {object} props
 * @param {CheckMetric} props.metric
 * @param {ZoomWindow} props.window
 * @param {Day[]} props.days The days of the window, without today if today has
 *     no value.
 * @param {Map<Day, number>} props.values
 * @param {CheckStats} props.stats
 * @param {((bar: ZoomBar) => void) | null} props.onBar
 * @returns {JSX.Element}
 */
function CheckCharts({ metric, window, days, values, stats, onBar }) {
  // The days of a streak: the days that reach the goal.
  const without = metric.goalIsYes ? '' : ' without x';
  const streakDays = metric.goalIsYes ? 'checked days' : 'days without x';
  return (
    <>
      <KeyNumbers
        items={[
          ['checked days', formatNumber(stats.checked)],
          ['rate', formatPercent(stats.rate)],
          [
            window.atEnd
              ? `current streak${without}`
              : `streak${without} on ${dayText(window.to, window.today)}`,
            formatDays(stats.currentStreak),
          ],
          [`longest streak${without}`, formatDays(stats.longestStreak)],
        ]}
      />
      <ChartGrid
        items={[
          timeBarItem(
            'Check rate',
            `The percentage of checked days in each ${unitName(window)}.`,
            window,
            values,
            Aggregate.RATE,
            { max: 1, format: formatPercent, onBar },
          ),
          {
            key: 'strength',
            wide: true,
            content: () => (
              <LineChart
                title="Strength (%)"
                description={`It goes up on ${streakDays} and down on the other days.`}
                days={days}
                values={stats.strength.map((s) => s * 100)}
                dots={false}
                decimals={0}
                range={[0, 100]}
              />
            ),
          },
          {
            key: 'weekdays',
            wide: false,
            content: () => (
              <BarChart
                title="Weekday pattern"
                description="The percentage of checked days on each weekday."
                bars={stats.weekdayRates.map((rate, i) => ({
                  label: weekdayNames[i].substring(0, 1),
                  value: rate == null ? null : rate * 100,
                }))}
                max={100}
                format={(v) => `${formatNumber(roundHalfAwayFromZero(v), 0)}%`}
              />
            ),
          },
          {
            key: 'streaks',
            wide: true,
            content: () => (
              <BarChart
                title="Streak lengths"
                description={`The number of runs of ${streakDays} in a row, for each length in days.`}
                bars={streakLengths(stats.streaks).map((count, i) => {
                  const { from, to } = streakRanges[i];
                  const label =
                    to == null
                      ? `${formatNumber(from)}+`
                      : from === to
                        ? formatNumber(from)
                        : `${formatNumber(from)}–${formatNumber(to)}`;
                  return { label, value: count };
                })}
              />
            ),
          },
        ]}
      />
    </>
  );
}

/**
 * `value` with at most `decimals` decimals and the unit of `metric`. Example:
 * "82.1 kg".
 * @param {number} value
 * @param {NumberMetric} metric
 * @param {number} [decimals] Default: 1.
 * @returns {string}
 */
function withMetricUnit(value, metric, decimals = 1) {
  return withUnit(formatNumber(value, decimals), metric.unit);
}

/**
 * @param {object} props
 * @param {NumberMetric} props.metric
 * @param {ZoomWindow} props.window
 * @param {Day[]} props.days The days of the window, without today if today has
 *     no value.
 * @param {Map<Day, number>} props.values
 * @param {CountStats} props.stats
 * @param {((bar: ZoomBar) => void) | null} props.onBar
 * @returns {JSX.Element}
 */
function CountCharts({ metric, window, days, values, stats, onBar }) {
  const best = stats.best;
  const average = stats.average;
  return (
    <>
      <KeyNumbers
        items={[
          ['total', formatValue(stats.total, metric.step, metric.unit)],
          ['per day', average == null ? '–' : withMetricUnit(average, metric)],
          [
            dayLabel('best day', best?.day ?? null, window.today),
            best == null
              ? '–'
              : formatFixed(best.value, stepDecimals(metric.step)),
          ],
          ['days recorded', formatNumber(stats.logged)],
        ]}
      />
      <ChartGrid
        items={[
          timeBarItem(
            'Totals',
            `The total of each ${unitName(window)}.`,
            window,
            values,
            Aggregate.SUM,
            {
              fixedScale: true,
              onBar,
            },
          ),
          {
            key: 'running',
            wide: true,
            content: () => (
              <LineChart
                title="Running total"
                description="The sum of all values from the start of the period."
                days={days}
                values={stats.running}
                dots={false}
                decimals={0}
                range={[0, stats.total]}
              />
            ),
          },
          {
            key: 'weekdays',
            wide: false,
            content: () => (
              <BarChart
                title="Weekday averages"
                description="The average on each weekday, from the days with a value."
                bars={stats.weekdayAverages.map((average, i) => ({
                  label: weekdayNames[i].substring(0, 1),
                  value: average,
                }))}
              />
            ),
          },
          {
            key: 'distribution',
            wide: false,
            content: () => (
              <BarChart
                title="Distribution (days)"
                description="The number of days with each value."
                bars={stats.distribution.map((d) => ({
                  label: formatNumber(d.value),
                  value: d.days,
                }))}
              />
            ),
          },
        ]}
      />
    </>
  );
}

/**
 * The value of `dayValue` with the unit of `metric`, or "–" if there is no
 * value.
 * @param {DayValue | null} dayValue
 * @param {NumberMetric} metric
 * @returns {string}
 */
function dayValue(dayValue, metric) {
  return dayValue == null
    ? '–'
    : formatValue(dayValue.value, metric.step, metric.unit);
}

/**
 * @param {object} props
 * @param {NumberMetric} props.metric
 * @param {ZoomWindow} props.window
 * @param {Day[]} props.days The days of the window, without today if today has
 *     no value.
 * @param {Map<Day, number>} props.values
 * @param {NumberStats} props.stats
 * @param {((bar: ZoomBar) => void) | null} props.onBar
 * @returns {JSX.Element}
 */
function NumberCharts({ metric, window, days, values, stats, onBar }) {
  const average = stats.average;
  return (
    <>
      <KeyNumbers
        items={[
          [
            dayLabel('latest', stats.latest?.day ?? null, window.today),
            dayValue(stats.latest, metric),
          ],
          [
            'change',
            stats.change == null
              ? '–'
              : formatValueChange(stats.change, metric.step, metric.unit),
          ],
          [
            dayLabel('lowest', stats.low?.day ?? null, window.today),
            dayValue(stats.low, metric),
          ],
          [
            dayLabel('highest', stats.high?.day ?? null, window.today),
            dayValue(stats.high, metric),
          ],
          [
            'average',
            average == null ? '–' : withMetricUnit(average, metric, 2),
          ],
          ['days recorded', formatNumber(stats.logged)],
        ]}
      />
      <ChartGrid
        items={[
          timeBarItem(
            'Averages and range',
            `Each bar goes from the lowest to the highest value of a ${unitName(window)}. The dot is the average.`,
            window,
            values,
            Aggregate.AVERAGE,
            { showsRange: true, onBar },
          ),
          {
            key: 'values',
            wide: true,
            content: () => (
              <LineChart
                title="Values"
                description="Dots are the values of the days. The line joins them."
                days={days}
                values={stats.values}
              />
            ),
          },
          {
            key: 'distribution',
            wide: true,
            content: () => (
              <BarChart
                title="Distribution (days)"
                description="The number of days in each value range. The label is the start of the range."
                bars={stats.histogram.map((bin) => ({
                  label: formatNumber(bin.from),
                  value: bin.days,
                }))}
              />
            ),
          },
        ]}
      />
    </>
  );
}
