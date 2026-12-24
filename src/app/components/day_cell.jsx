import { isFilled, isFullScore, scoreFill } from '../../model/cell_fill.js';
import {
  CHECKED,
  dayText,
  formatCompact,
  formatNumber,
  formatPoints,
  formatValue,
} from '../../model/format.js';
import { metricDayKey } from '../../model/log_entry.js';
import {
  CheckMetric,
  GoalMark,
  NumberMetric,
  goalMark,
} from '../../model/metric.js';
import { metricPoints } from '../../model/score.js';
import { countInputProps } from './count_input_modifier.js';
import './day_cell.css';

/** @import { JSX } from 'preact' */
/** @import { Day } from '../../model/day.js' */
/** @import { MetricDay } from '../../model/log_entry.js' */
/** @import { Metric } from '../../model/metric.js' */
/** @import { CountInput } from '../../services/count_input.js' */

/**
 * The day cell of a metric: its fill shows the value of the day, not the
 * points. See "Day cell" in docs/design.md.
 *
 * - An `x` or a number: the full brand gradient, whatever the goal. See
 *   `isFilled`.
 * - No value: no fill, a thin border.
 * - A day after today: no cell.
 *
 * A number or count cell shows its value. A check cell has no text. The tooltip
 * and the name for screen readers give the metric, the day, the value and the
 * points. With `countInput`, the cell is a count cell: it is not disabled
 * during a write, because taps queue and show at once. The cell of the open
 * editor has a ring around it. With `showsDay`, the day number is above the
 * value, for a month calendar.
 * @param {object} props
 * @param {Metric} props.metric
 * @param {Day} props.day
 * @param {Day} props.today
 * @param {number | null} props.value For a check metric: 1 for `x`. Null: no
 *     value.
 * @param {number | null} props.previous The last value before `day`. Null: no
 *     value before it. The goal `between` uses it for the points.
 * @param {boolean} props.selected
 * @param {boolean} props.enabled
 * @param {CountInput<MetricDay> | null} props.countInput
 * @param {(sign: number) => void} props.onAdd
 * @param {() => void} props.onClick
 * @param {boolean} [props.showsDay] Default: false.
 * @returns {JSX.Element}
 */
export function DayCell({
  metric,
  day,
  today,
  value,
  previous,
  selected,
  enabled,
  countInput,
  onAdd,
  onClick,
  showsDay = false,
}) {
  if (day.isAfter(today)) {
    return <span class="day-cell day-cell-after" aria-hidden="true" />;
  }
  const points = value == null ? null : metricPoints(metric, value, previous);
  const description = `${metric.name}, ${dayText(day, today)}: ${valueText(metric, value, points)}${hint(metric)}`;
  const filled = isFilled(value);
  const classes = [
    'day-cell',
    ...(filled ? ['day-cell-value', 'day-cell-full'] : ['day-cell-none']),
    selected ? 'day-cell-selected' : null,
    showsDay ? 'day-cell-with-day' : null,
  ].filter(Boolean);
  const text =
    metric instanceof NumberMetric && value != null
      ? formatCompact(value)
      : null;
  const input =
    countInput == null
      ? { onClick }
      : countInputProps(countInput, metricDayKey(metric.id, day), onAdd);
  return (
    <button
      type="button"
      class={classes.join(' ')}
      style={filled ? { '--cell-fill': 1 } : undefined}
      disabled={!enabled}
      title={description}
      aria-label={description}
      {...input}
    >
      {showsDay && (
        <span class="day-cell-day" aria-hidden="true">
          {day.day}
        </span>
      )}
      {text}
    </button>
  );
}

/**
 * The read-only day cell of the score: its fill shows the score of the day (0
 * to 100), the grey cell colour with the brand gradient on it. A higher score
 * gives a stronger gradient, and only 100 gives the full gradient. See
 * `scoreFill`. It shows the score. A day without a score has only a border. A
 * day after today has no cell. With `showsDay`, the day number is above the
 * score, for a month calendar.
 * @param {object} props
 * @param {Day} props.day
 * @param {Day} props.today
 * @param {number | null} props.score
 * @param {boolean} [props.showsDay] Default: false.
 * @returns {JSX.Element}
 */
export function ScoreCell({ day, today, score, showsDay = false }) {
  if (day.isAfter(today)) {
    return <span class="day-cell day-cell-after" aria-hidden="true" />;
  }
  const points = score == null ? null : score / 100;
  const description = `${dayText(day, today)}: ${score == null ? 'no score' : `score ${formatNumber(score)}%`}`;
  return (
    <span
      class={[
        'day-cell',
        ...scoreClasses(points),
        showsDay ? 'day-cell-with-day' : null,
      ]
        .filter(Boolean)
        .join(' ')}
      style={points == null ? undefined : { '--cell-fill': scoreFill(points) }}
      role="img"
      title={description}
      aria-label={description}
    >
      {showsDay && (
        <span class="day-cell-day" aria-hidden="true">
          {day.day}
        </span>
      )}
      {score == null ? null : formatNumber(score)}
    </span>
  );
}

/**
 * The classes of the fill of a score cell with `score`, from 0 to 1. Null: no
 * score.
 * @param {number | null} score
 * @returns {(string | null)[]}
 */
function scoreClasses(score) {
  if (score == null) return ['day-cell-none'];
  return ['day-cell-value', isFullScore(score) ? 'day-cell-full' : null];
}

/**
 * The value and the points in the cell description. Examples: "5 glasses, 0.6
 * points", "3 cups, over the limit, 0 points", "checked, 1 point", "no value".
 * @param {Metric} metric
 * @param {number | null} value
 * @param {number | null} points
 * @returns {string}
 */
function valueText(metric, value, points) {
  if (value == null || points == null) return 'no value';
  const text =
    metric instanceof CheckMetric
      ? CHECKED
      : formatValue(value, metric.step, metric.unit);
  const limit =
    goalMark(metric, value) === GoalMark.OVER_LIMIT ? ', over the limit' : '';
  return `${text}${limit}, ${formatPoints(points)}`;
}

/**
 * The input help in the cell description of count metrics.
 * @param {Metric} m
 * @returns {string}
 */
function hint(m) {
  if (!(m instanceof NumberMetric) || !m.isCount) return '';
  const step = formatNumber(m.step, 3);
  return ` · Click or tap: +${step}. Right-click or double-tap: −${step}.`;
}
