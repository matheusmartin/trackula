import { Fragment } from 'preact';
import { weekRows } from '../../model/day.js';
import { formatNumber, weekdayNames, weekLabels } from '../../model/format.js';
import { DayLayout, tableDayCount } from '../../model/main_view.js';
import { AppCard } from './app_card.jsx';
import { useDayCells } from './day_cells.jsx';
import { useElementWidth } from './element_width.js';
import { MetricIcon } from './metric_icon.jsx';
import { outset } from './outset.js';
import { useDayText } from './day_text.js';
import './habit_table.css';

/** @import { ComponentChildren, JSX } from 'preact' */
/** @import { Day } from '../../model/day.js' */
/**
 * @import { CountStep, LogTable, MetricDay } from '../../model/log_entry.js'
 */
/** @import { DayLayout as Layout } from '../../model/main_view.js' */
/** @import { Metric, NumberMetric } from '../../model/metric.js' */

/**
 * The smallest and the largest size of a day cell of the table, the largest
 * size on a phone, and the space between two cells and at the edges of the
 * table, in CSS pixels. The cells are as large as the width allows. On a phone
 * they are smaller, so that the metric names have the space. See "Day cell" in
 * docs/design.md.
 */
const MIN_CELL = 28;
const MAX_CELL = 36;
const NARROW_MAX_CELL = 32;
const CELL_GAP = 4;

/**
 * The width of the name column that the cells leave when the width allows it,
 * and its smallest width. The number of days keeps `NAME_FOR_DAYS` for the
 * names, so that most names fit on one line.
 */
const NAME_WIDTH = 136;
const NAME_MIN = 104;
const NAME_FOR_DAYS = 160;

/**
 * The padding of a card at each side, in CSS pixels, and the smaller padding of
 * the table card on a phone.
 */
const CARD_PADDING = 12;
const NARROW_CARD_PADDING = 4;

/**
 * The largest width of a table card with the smaller padding, in CSS pixels: a
 * phone.
 */
const NARROW = 599;

/** The height of the bar of a score of 100%, in CSS pixels. */
const BAR_HEIGHT = 72;

/**
 * The smallest width of a score bar column that holds the score above the bar,
 * for example "64.3".
 */
const VALUE_COLUMN = 30;

/**
 * The number of days that a table of `width` CSS pixels holds: 5 on a phone, up
 * to 14 on a wide screen. See `tableDayCount`.
 * @param {number} width
 * @returns {number}
 */
export function tableDays(width) {
  return tableDayCount(
    width - 2 * tablePadding(width) - 2 * CELL_GAP,
    NAME_FOR_DAYS,
    maxCell(width) + CELL_GAP,
  );
}

/**
 * The padding of the table card at each side: smaller on a phone, so that the
 * metric names have the space.
 * @param {number} width The width of the card, in CSS pixels.
 * @returns {number}
 */
function tablePadding(width) {
  return width <= NARROW ? NARROW_CARD_PADDING : CARD_PADDING;
}

/**
 * The largest size of a day cell in a table card of `width` CSS pixels: smaller
 * on a phone.
 * @param {number} width
 * @returns {number}
 */
function maxCell(width) {
  return width <= NARROW ? NARROW_MAX_CELL : MAX_CELL;
}

/**
 * The size of the day cells and the width of the name column of a table card of
 * `width` CSS pixels with `days` day columns. The table has a space of
 * `CELL_GAP` between the columns and at its two edges, so it fills the card
 * exactly. Example: a card of 380 px (a phone of 412 px) with 5 days gives
 * cells of 32 px and a name column of 184 px.
 * @param {number} width
 * @param {number} days
 * @returns {{ cell: number, nameWidth: number }}
 */
export function tableLayout(width, days) {
  const inner = width - 2 * tablePadding(width) - (days + 2) * CELL_GAP;
  const cell = Math.min(
    maxCell(width),
    Math.max(MIN_CELL, Math.floor((inner - NAME_WIDTH) / days)),
  );
  return { cell, nameWidth: Math.max(NAME_MIN, inner - cell * days) };
}

/**
 * The days of all metrics, in a table or in calendars. See "Days" in
 * docs/design.md.
 *
 * - Table: one card. Its first row has the score bars, each bar above the cells
 *   of its day. Then the day headers, and one row for each metric, today on the
 *   right.
 * - Calendars: the score bars of the days first, in one card, then one calendar
 *   card for each metric, in the card grid. On a wide screen, all calendar
 *   cards have the same size.
 *
 * The cells and their inputs: see `useDayCells`. The editor of a number metric
 * opens below the metric.
 *
 * A score bar of a Saturday or a Sunday is lighter. Today is not over: without
 * a value on today, today has no score bar.
 * @param {object} props
 * @param {Metric[]} props.metrics
 * @param {LogTable} props.log
 * @param {Day} props.today
 * @param {Day[]} props.days The days of the table or of the calendars, oldest
 *     first.
 * @param {Layout} props.layout
 * @param {boolean} props.busy
 * @param {(metric: Metric, day: Day, value: number | null) => void}
 *     props.onRecord Sets the value of a day: 1 for `x` of a check metric. Null
 *     clears the day. See `planValue`.
 * @param {Map<MetricDay, CountStep[]>} props.pending Count taps that are not
 *     written yet. The table shows them at once.
 * @param {(metric: NumberMetric, day: Day, step: CountStep) => void}
 *     props.onCount
 * @param {((metric: Metric) => void) | null} [props.onOpen] Opens the detail
 *     screen of a metric. Null: the metric names are not links.
 * @param {Map<Day, number> | null} [props.scores] The score of each day (see
 *     `dayScores`), for the score bars of the table and of the calendars. Null:
 *     no score.
 * @param {string} [props.scoreTitle] The name of the score. Example: "Score ·
 *     Habits". Default: "Score".
 * @param {(() => void) | null} [props.onScore] Opens the Score screen. Null:
 *     the score name is not a link.
 * @param {((metric: Metric, values: Map<Day, number>) => ComponentChildren) |
 *     null} [props.calendarExtra] More content below each calendar, for example
 *     a chart of the metric. The table has none.
 * @returns {JSX.Element}
 */
export function HabitTable({
  metrics,
  log,
  today,
  days,
  layout,
  busy,
  onRecord,
  pending,
  onCount,
  onOpen = null,
  scores = null,
  scoreTitle = 'Score',
  onScore = null,
  calendarExtra = null,
}) {
  const [measure, width] = useElementWidth();
  const { valuesOf, cell, editorOf, todayOpen } = useDayCells({
    metrics,
    log,
    today,
    busy,
    onRecord,
    pending,
    onCount,
  });

  /**
   * The score of `d`. Null if it has no score, also for today without a value.
   * @param {Day} d
   * @returns {number | null}
   */
  const scoreOf = (d) =>
    d === today && todayOpen ? null : (scores?.get(d) ?? null);

  if (layout === DayLayout.CALENDARS) {
    // The scores show above the bars only if each column has the space for
    // them.
    const roomy =
      (width - 2 * CARD_PADDING + CELL_GAP) / days.length - CELL_GAP >=
      VALUE_COLUMN;
    return (
      <div ref={measure} class="habit-calendars-view">
        {scores != null && (
          <AppCard class="habit-scores-card">
            <div class="habit-table-head">
              <ScoreName
                title={scoreTitle}
                onScore={onScore}
                withUnit={false}
              />
              <p class="habit-table-text body-small">
                The score of each day, in % of the points, as in the table. A
                weekend day is lighter.
              </p>
            </div>
            <div
              class="habit-scores"
              style={{
                gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
              }}
            >
              {days.map((d) => (
                <ScoreBar
                  key={d.toString()}
                  day={d}
                  score={scoreOf(d)}
                  withValue={roomy}
                />
              ))}
              {days.map((d) => (
                <ScoreDay
                  key={d.toString()}
                  day={d}
                  full={roomy}
                  first={d === days[0]}
                />
              ))}
            </div>
          </AppCard>
        )}
        <div class="habit-calendars">
          {metrics.map((m) => (
            <AppCard key={m.id} class="habit-calendar">
              <MetricName metric={m} onOpen={onOpen} />
              <MonthGrid days={days} cell={(d) => cell(m, d)} />
              {calendarExtra?.(m, valuesOf(m))}
              {editorOf(m)}
            </AppCard>
          ))}
        </div>
      </div>
    );
  }

  // The name column takes the space that the day columns leave. The table
  // scrolls sideways in its card only if the card is too narrow for the
  // smallest cells.
  const { cell: cellSize, nameWidth } = tableLayout(width, days.length);
  return (
    <div ref={measure} class="habit-table-box">
      <AppCard
        class={
          width <= NARROW
            ? 'habit-table-card habit-table-card-narrow'
            : 'habit-table-card'
        }
      >
        <div class="habit-table-head">
          <h2 class="title-medium">{`Last ${formatNumber(days.length)} days`}</h2>
          <p class="habit-table-text body-small">
            The bars show the score of each day. Tap a cell to change its value.
            A full cell is an x or a number.
          </p>
        </div>
        <div class="habit-table-scroll">
          <table class="habit-table" style={{ '--cell-size': `${cellSize}px` }}>
            <colgroup>
              <col style={{ inlineSize: `${nameWidth}px` }} />
              {days.map((d) => (
                <col
                  key={d.toString()}
                  style={{ inlineSize: `${cellSize}px` }}
                />
              ))}
            </colgroup>
            <thead>
              {scores != null && (
                <tr class="habit-table-scores">
                  <th scope="row" class="habit-table-name">
                    <ScoreName title={scoreTitle} onScore={onScore} />
                  </th>
                  {days.map((d) => (
                    <td key={d.toString()}>
                      <ScoreBar day={d} score={scoreOf(d)} />
                    </td>
                  ))}
                </tr>
              )}
              <tr class="habit-table-days">
                <td />
                {days.map((d) => (
                  <DayHeader key={d.toString()} day={d} />
                ))}
              </tr>
            </thead>
            <tbody>
              {metrics.map((m) => {
                const shownEditor = editorOf(m);
                return (
                  <Fragment key={m.id}>
                    <tr class="habit-table-row">
                      <th scope="row" class="habit-table-name">
                        <MetricName metric={m} onOpen={onOpen} />
                      </th>
                      {days.map((d) => (
                        <td key={d.toString()}>{cell(m, d)}</td>
                      ))}
                    </tr>
                    {shownEditor != null && (
                      <tr class="habit-table-editor-row">
                        <td colSpan={days.length + 1}>{shownEditor}</td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </AppCard>
    </div>
  );
}

/**
 * The name of the score at the start of the score bars of the table, and above
 * the score bars of the calendars. With `withUnit`, the unit of the score below
 * the name. With `onScore`, a link to the Score screen.
 * @param {object} props
 * @param {string} props.title
 * @param {(() => void) | null} props.onScore
 * @param {boolean} [props.withUnit] Default: true.
 * @returns {JSX.Element}
 */
function ScoreName({ title, onScore, withUnit = true }) {
  const content = (
    <>
      <span class={withUnit ? 'title-small' : 'title-medium'}>{title}</span>
      {withUnit && (
        <span class="habit-table-text body-small">% of the points</span>
      )}
    </>
  );
  if (onScore == null) return <span class="score-name">{content}</span>;
  return (
    <button
      type="button"
      class="score-name score-name-link"
      style={outset(4, 4)}
      title="Show the Score screen"
      aria-label={`${title}: show the Score screen`}
      onClick={() => onScore()}
    >
      {content}
    </button>
  );
}

/**
 * The bar of the score of a day, with the score above it if `withValue`. The
 * bar of a Saturday or a Sunday is lighter, so that the weeks show. No score:
 * no bar.
 * @param {object} props
 * @param {Day} props.day
 * @param {number | null} props.score From 0 to 100.
 * @param {boolean} [props.withValue] Default: true.
 * @returns {JSX.Element}
 */
function ScoreBar({ day, score, withValue = true }) {
  const dayText = useDayText();
  if (score == null) return <div class="score-bar-box" />;
  const text = `${dayText(day)}: score ${formatNumber(score)}%`;
  return (
    <div class="score-bar-box" role="img" title={text} aria-label={text}>
      {withValue && (
        <span class="score-bar-value label-medium">{formatNumber(score)}</span>
      )}
      <span
        class={isWeekend(day) ? 'score-bar score-bar-weekend' : 'score-bar'}
        style={{
          blockSize: `${Math.max(2, Math.round((score / 100) * BAR_HEIGHT))}px`,
        }}
      />
    </div>
  );
}

/**
 * True if `day` is a Saturday or a Sunday.
 * @param {Day} day
 * @returns {boolean}
 */
function isWeekend(day) {
  return day.weekday >= 6;
}

/**
 * The day below a score bar of the calendars layout. With `full`, the weekday
 * and the day number. Else only the day number of the first day and of each
 * Monday, because the columns are narrow.
 * @param {object} props
 * @param {Day} props.day
 * @param {boolean} props.full
 * @param {boolean} props.first
 * @returns {JSX.Element}
 */
function ScoreDay({ day, full, first }) {
  if (!full) {
    return (
      <span class="score-day" aria-hidden="true">
        {first || day.weekday === 1 ? (
          <span class="score-day-number label-medium">{day.day}</span>
        ) : null}
      </span>
    );
  }
  return (
    <span class="score-day" aria-hidden="true">
      <span class="body-small day-header-weekday">
        {weekdayNames[day.weekday - 1]}
      </span>
      <span class="score-day-number label-medium">{day.day}</span>
    </span>
  );
}

/**
 * The weekday and the day number of a table column. Today looks as the other
 * days.
 * @param {object} props
 * @param {Day} props.day
 * @returns {JSX.Element}
 */
function DayHeader({ day }) {
  return (
    <th scope="col" class="day-header">
      <span class="day-header-weekday body-small">
        {weekdayNames[day.weekday - 1]}
      </span>
      <span class="day-header-day title-small">{day.day}</span>
    </th>
  );
}

/**
 * One colour of a cell legend: its text, and the opacity of the brand gradient
 * on the grey cell colour. Null: no fill, a thin border.
 * @typedef {object} LegendEntry
 * @property {string} label
 * @property {number | null} fill
 */

/**
 * The colours of the day cells of a metric: the fill shows the value. See
 * `isFilled`.
 */
export const VALUE_LEGEND = /** @type {LegendEntry[]} */ ([
  { label: 'No value', fill: null },
  { label: 'x, or a number', fill: 1 },
]);

/**
 * The colours of the score cells: the fill shows the score. See `scoreFill`.
 */
export const SCORE_LEGEND = /** @type {LegendEntry[]} */ ([
  { label: 'No score', fill: null },
  { label: '0%', fill: 0 },
  { label: 'Some', fill: 0.4 },
  { label: '100%', fill: 1 },
]);

/**
 * The colours of the day cells and their names.
 * @param {object} props
 * @param {LegendEntry[]} [props.entries] Default: {@link VALUE_LEGEND}.
 * @returns {JSX.Element}
 */
export function CellLegend({ entries = VALUE_LEGEND }) {
  return (
    <ul class="cell-legend" aria-label="Cell colours">
      {entries.map((e) => (
        <li key={e.label} class="cell-legend-item">
          <span
            class={
              e.fill == null
                ? 'cell-swatch day-cell-none'
                : 'cell-swatch day-cell-value'
            }
            style={e.fill == null ? undefined : { '--cell-fill': e.fill }}
          />
          {e.label}
        </li>
      ))}
    </ul>
  );
}

/**
 * The days of a month calendar: weekday letters on top, and the first day of
 * each week row on the left, with the month when it changes. Columns are Monday
 * to Sunday.
 * @param {object} props
 * @param {Day[]} props.days
 * @param {(day: Day) => ComponentChildren} props.cell
 * @returns {JSX.Element}
 */
export function MonthGrid({ days, cell }) {
  const weeks = weekRows(days);
  const labels = weekLabels(weeks);
  return (
    <div class="month-grid">
      <span />
      {weekdayNames.map((name) => (
        <span
          key={name}
          class="month-grid-label month-grid-weekday"
          aria-hidden="true"
        >
          {name.charAt(0)}
        </span>
      ))}
      {weeks.map((week, i) => (
        <Fragment key={labels[i]}>
          <span class="month-grid-label month-grid-week" aria-hidden="true">
            {labels[i]}
          </span>
          {week.map((day, j) => (
            <span key={j} class="month-grid-day">
              {day != null && cell(day)}
            </span>
          ))}
        </Fragment>
      ))}
    </div>
  );
}

/**
 * The icon and the name of `metric`. With `onOpen`, a link to its detail
 * screen.
 * @param {object} props
 * @param {Metric} props.metric
 * @param {((metric: Metric) => void) | null} [props.onOpen] Null: the name is
 *     not a link.
 * @returns {JSX.Element}
 */
export function MetricName({ metric, onOpen = null }) {
  const content = (
    <>
      <MetricIcon icon={metric.icon} />
      <span class="metric-name-texts">
        <span class="metric-name-text">{metric.name}</span>
      </span>
    </>
  );
  if (onOpen == null) return <span class="metric-name">{content}</span>;
  const description = `Show all data of ${metric.name}`;
  // 4 px, not more: the end padding of the name column is 4 px, and the day
  // cells come after it.
  return (
    <button
      type="button"
      class="metric-name metric-name-link"
      style={outset(4, 4)}
      title={description}
      aria-label={description}
      onClick={() => onOpen(metric)}
    >
      {content}
    </button>
  );
}
