import { useMemo } from 'preact/hooks';
import { StripKind, dayBars } from '../../model/day_bars.js';
import { monthOf } from '../../model/day.js';
import { CHECKED, formatPoints, formatValue } from '../../model/format.js';
import { CheckMetric } from '../../model/metric.js';
import { detailSummary } from '../../model/metric_draft.js';
import { pointsByMetric } from '../../model/score.js';
import { metricValues } from '../../model/summary.js';
import { defaultStepIndex } from '../../model/zoom.js';
import { AppIconButton } from '../components/app_icon_button.jsx';
import { useElementWidth } from '../components/element_width.js';
import { MetricCharts } from '../charts/metric_charts.jsx';
import { MetricIcon } from '../components/metric_icon.jsx';
import { MonthCalendar } from '../components/month_calendar.jsx';
import {
  ChartsArea,
  PeriodBar,
  useBarTap,
  usePeriod,
} from '../components/period.jsx';
import { WIDE_CONTENT } from '../components/sizes.js';
import './metric_detail.css';

/** @import { JSX } from 'preact' */
/** @import { Day } from '../../model/day.js' */
/**
 * @import { CountStep, LogTable, MetricDay } from '../../model/log_entry.js'
 */
/** @import { Metric, NumberMetric } from '../../model/metric.js' */
/** @import { DayBar } from '../../model/day_bars.js' */

/**
 * All data of one metric: key numbers and charts for one period, and the Days
 * card to see and edit its days.
 *
 * - Title: the icon, the name, and a line with the kind, the unit and the goal.
 * - Period: see `usePeriod` and `PeriodBar`. It opens at All for a metric of
 *   kind `number`, and at 3 months for the other kinds (see
 *   `defaultStepIndex`). All numbers and charts show the same period. The day
 *   strip of the panel has one bar for each day of all data: see `dayBars`.
 * - Days: any month, with the same day cells and inputs as the Days screen. Its
 *   last month is the month of the period end, until the arrows, a swipe or a
 *   tap on a bar over time change it. A tap on a bar also scrolls to the card.
 *
 * The parent gives the screen the key of the metric id: another metric starts
 * with its own period. The score has its own screen: see `ScorePage`.
 * @param {object} props
 * @param {Metric} props.metric
 * @param {LogTable} props.log
 * @param {Day} props.today
 * @param {boolean} props.busy
 * @param {(metric: Metric, day: Day, value: number | null) => void}
 *     props.onRecord Sets the value of a day. See `useDayCells`.
 * @param {Map<MetricDay, CountStep[]>} props.pending
 * @param {(metric: NumberMetric, day: Day, step: CountStep) => void}
 *     props.onCount
 * @param {() => void} props.onBack Closes the screen.
 * @returns {JSX.Element}
 */
export function MetricDetail({
  metric,
  log,
  today,
  busy,
  onRecord,
  pending,
  onCount,
  onBack,
}) {
  const [measure, width] = useElementWidth();
  // For check metrics: 1 for `x`, as the rate bars expect.
  const values = useMemo(
    () => metricValues(metric, log, pending),
    [metric, log, pending],
  );
  const period = usePeriod(values, today, (steps) =>
    defaultStepIndex(metric, steps),
  );
  const { calendar, onBar } = useBarTap(period);
  const window = period.window;
  const month = period.month ?? monthOf(window.to);
  const first = window.first;
  // The points of each day that the metric counts in the score: for the strip,
  // and the streaks of a check metric.
  const points = useMemo(
    () =>
      pointsByMetric([metric], log, today, pending).get(metric.id) ?? new Map(),
    [metric, log, today, pending],
  );
  const bars = useMemo(() => {
    const kind =
      metric instanceof CheckMetric
        ? StripKind.CHECK
        : metric.isCount
          ? StripKind.COUNT
          : StripKind.NUMBER;
    return dayBars(kind, values, points, first, today);
  }, [metric, values, points, first, today]);

  /**
   * The value of a bar of the day strip. Examples: "checked, 1 point", "6
   * glasses, 0.8 points", "0.6 points on average".
   * @param {DayBar} bar
   * @returns {string}
   */
  function barText(bar) {
    if (bar.start !== bar.end) {
      return `${formatPoints(bar.points ?? 0)} on average`;
    }
    const value = values.get(bar.start) ?? 0;
    const text =
      metric instanceof CheckMetric
        ? CHECKED
        : formatValue(value, metric.step, metric.unit);
    return `${text}, ${formatPoints(bar.points ?? 0)}`;
  }

  // On wide screens, the chart grid has more columns, so that the cards keep
  // their shape.
  return (
    <div ref={measure} class="metric-detail">
      <div class="metric-detail-header">
        <AppIconButton icon="arrow_back" title="Back" onClick={onBack} />
        <MetricIcon icon={metric.icon} large />
        <div class="metric-detail-titles">
          <h2 class="metric-detail-title headline-small">{metric.name}</h2>
          <p class="metric-detail-summary body-small">
            {detailSummary(metric)}
          </p>
        </div>
      </div>
      <PeriodBar
        period={period}
        bars={bars}
        valueText={barText}
        wide={width >= WIDE_CONTENT}
      />
      <ChartsArea period={period}>
        <MetricCharts
          metric={metric}
          window={window}
          values={values}
          points={points}
          onBar={onBar}
        />
      </ChartsArea>
      <div ref={calendar} class="metric-detail-days">
        <MonthCalendar
          metric={metric}
          log={log}
          today={today}
          busy={busy}
          onRecord={onRecord}
          pending={pending}
          onCount={onCount}
          month={month}
          onMonth={period.setMonth}
        />
      </div>
    </div>
  );
}
