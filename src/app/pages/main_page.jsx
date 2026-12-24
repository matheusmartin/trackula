import { useEffect, useMemo, useState } from 'preact/hooks';
import { daysBetween } from '../../model/day.js';
import { formatNumber } from '../../model/format.js';
import {
  CALENDAR_DAYS,
  DayLayout,
  MainView,
  dayLayoutOf,
} from '../../model/main_view.js';
import { NumberMetric, groupOf, metricsOf } from '../../model/metric.js';
import { Route, Screen } from '../../model/route.js';
import { dayScores, pointsByMetric, pointsOf } from '../../model/score.js';
import { metricValues } from '../../model/summary.js';
import { useNavigator, useRoute } from '../navigation.js';
import { ActionBar } from '../components/action_bar.jsx';
import { useElementWidth } from '../components/element_width.js';
import { EmptyState } from '../components/empty_state.jsx';
import { GroupChips, groupLabel } from '../components/group_chips.jsx';
import { HabitTable, tableDays } from '../components/habit_table.jsx';
import { Notice, NoticeKind } from '../components/notice.jsx';
import { Button } from '../components/button.jsx';
import { SegmentedButtons } from '../components/segmented_buttons.jsx';
import { Snackbar } from '../components/snackbar.jsx';
import { TodayTiles } from '../components/today_tiles.jsx';
import { MiniChart } from '../charts/mini_chart.jsx';
import { MetricDetail } from './metric_detail.jsx';
import { MetricsPage } from './metrics_page.jsx';
import { ScorePage } from './score_page.jsx';
import { useSheetData } from './sheet_data.js';
import './main_page.css';

/** @import { JSX } from 'preact' */
/** @import { Day } from '../../model/day.js' */
/** @import { Metric } from '../../model/metric.js' */
/** @import { Snapshot, Store } from '../../data/store.js' */

/**
 * The main page: the metrics in Today tiles, a table or calendars, where the
 * user records values, or the score only. The screen comes from the address
 * (see `Route`): a view of the navigation, the detail screen of a metric, or
 * the metrics screen and its forms. The page needs the `Navigator` of the App
 * in `NavigatorContext`. `useSheetData` loads the sheet and writes the inputs.
 * @param {object} props
 * @param {Store} props.store The store of the sheet. The page keeps the first
 *     one.
 * @param {Day} props.today
 * @param {() => boolean} props.expired True after the Google sign-in expired.
 *     Then `onExpired` runs instead of a store call.
 * @param {() => void} props.onExpired
 * @param {number} [props.reloads] The number of presses of the reload button. A
 *     new number loads the sheet again. Default: 0.
 * @param {(busy: boolean) => void} props.onBusy Called when a load or a write
 *     starts and ends. The app bar shows a progress circle while it is true.
 * @param {(key: string) => string | null} props.readPref
 * @param {(key: string, value: string | null) => void} props.writePref The
 *     group filter stays in local storage. The filter also selects the score:
 *     of all metrics, or of the metrics of the selected group.
 * @param {boolean} [props.hasMouse] True if the device has a mouse. Then a drag
 *     moves a metric on the metrics screen, not arrow buttons.
 * @returns {JSX.Element}
 */
export function MainPage({
  store,
  today,
  expired,
  onExpired,
  reloads = 0,
  onBusy,
  readPref,
  writePref,
  hasMouse = false,
}) {
  const {
    data,
    busy,
    error,
    pending,
    undo,
    record,
    count,
    undoLast,
    writeMetrics,
    load,
  } = useSheetData({
    store,
    today,
    expired,
    onExpired,
    onBusy,
    reloads,
  });
  const navigator = useNavigator();
  const route = useRoute(navigator);
  // The view of the navigation. The other screens show on top of it.
  const view = route.view ?? MainView.TODAY;
  // The id of the metric with the open detail screen. Null shows the view.
  const detailId = route.screen === Screen.METRIC ? route.param : null;
  const managing = route.isMetrics;
  // The selected group, or null for all groups.
  const [group, setGroup] = useState(() => readPref('group'));
  // The layout of the Days view. It stays in local storage, as the group.
  const [dayLayout, setDayLayout] = useState(() =>
    dayLayoutOf(readPref('days-layout')),
  );
  // The width of the Days view: the table shows as many days as it holds.
  const [measureDays, daysWidth] = useElementWidth();

  const metrics = data?.metrics ?? NO_METRICS;
  const groups = useMemo(() => [...new Set(metrics.map(groupOf))], [metrics]);
  const selectedGroup = group != null && groups.includes(group) ? group : null;
  const shown = useMemo(
    () => metricsOf(metrics, selectedGroup),
    [metrics, selectedGroup],
  );

  // The points of the metrics that the group filter shows, and their scores.
  // They change only with the data, the taps, the day and the filter.
  const points = useMemo(
    () =>
      data == null
        ? new Map()
        : pointsOf(
            metrics,
            selectedGroup,
            pointsByMetric(metrics, data.log, today, pending),
          ),
    [data, today, pending, selectedGroup],
  );
  // Today is not over: without a value on today, today has no score yet, as in
  // the Days table.
  const scores = useMemo(() => {
    const all = dayScores(points);
    if (
      data == null ||
      !all.has(today) ||
      shown.some((m) => metricValues(m, data.log, pending).has(today))
    ) {
      return all;
    }
    const open = new Map(all);
    open.delete(today);
    return open;
  }, [points, data, shown, pending, today]);
  const scoreTitle =
    selectedGroup == null ? 'Score' : `Score · ${groupLabel(selectedGroup)}`;

  /** @param {Metric} m */
  function openDetail(m) {
    navigator.go(Route.metric(m.id));
  }

  function closeDetail() {
    navigator.back();
  }

  // The detail screen of one metric. If the metric is gone from the sheet, the
  // screen before shows again.
  const detailMetric = metrics.find((m) => m.id === detailId) ?? null;
  useEffect(() => {
    if (
      detailId != null &&
      data != null &&
      detailMetric == null &&
      navigator.route.equals(route)
    ) {
      closeDetail();
    }
  }, [detailId, detailMetric == null, data == null]);

  if (managing && data != null) {
    return (
      <MetricsPage
        data={data}
        busy={busy}
        error={error}
        hasMouse={hasMouse}
        onWrite={writeMetrics}
      />
    );
  }

  // The message of the last write, above the bottom navigation bar.
  const undoBar =
    undo == null ? null : (
      <ActionBar>
        <Snackbar text={undo.text} action="Undo" onAction={undoLast} />
      </ActionBar>
    );

  if (data != null && detailMetric != null) {
    return (
      <div class="main-page">
        {error != null && <Notice text={error} kind={NoticeKind.ERROR} />}
        <MetricDetail
          key={detailMetric.id}
          metric={detailMetric}
          log={data.log}
          today={today}
          busy={busy}
          onRecord={record}
          pending={pending}
          onCount={count}
          onBack={closeDetail}
        />
        {undoBar}
      </div>
    );
  }

  /**
   * The content of the view: the tiles, the table, the calendars or the score.
   * @param {Snapshot} snapshot
   * @returns {JSX.Element}
   */
  function viewContent(snapshot) {
    if (view === MainView.TODAY) {
      return (
        <TodayTiles
          metrics={shown}
          log={snapshot.log}
          today={today}
          busy={busy}
          onRecord={record}
          onCount={count}
          pending={pending}
          points={points}
        />
      );
    }
    if (view === MainView.SCORE) {
      return (
        <ScorePage
          key={selectedGroup ?? ''}
          title={scoreTitle}
          scores={scores}
          today={today}
          metrics={shown}
          points={points}
        />
      );
    }
    const dayCount =
      dayLayout === DayLayout.CALENDARS ? CALENDAR_DAYS : tableDays(daysWidth);
    const days = daysBetween(today.addDays(1 - dayCount), today);
    return (
      <>
        <SegmentedButtons
          label="Layout of the days"
          segments={DAY_LAYOUTS}
          selected={dayLayout}
          onSelect={(value) => {
            const layout = dayLayoutOf(value);
            setDayLayout(layout);
            writePref('days-layout', layout);
          }}
        />
        <HabitTable
          metrics={shown}
          log={snapshot.log}
          today={today}
          days={days}
          layout={dayLayout}
          busy={busy}
          onRecord={record}
          pending={pending}
          onCount={count}
          onOpen={openDetail}
          scores={scores}
          scoreTitle={scoreTitle}
          onScore={() => navigator.show(Route.SCORE)}
          // Number metrics also get a line chart of the same days.
          calendarExtra={(m, values) =>
            m instanceof NumberMetric ? (
              <MiniChart
                days={days}
                values={values}
                unit={m.unit}
                showsBars={m.isCount}
              />
            ) : null
          }
        />
      </>
    );
  }

  return (
    <div class="main-page">
      {/* One line for all problems of the sheet. Show opens the metrics screen,
          which lists them. */}
      {data != null && data.warnings.length > 0 && (
        <Notice
          text={problemsText(data.warnings.length)}
          kind={NoticeKind.WARNING}
          action="Show"
          onAction={() => navigator.go(Route.METRICS)}
        />
      )}
      {groups.length > 1 && (
        <GroupChips
          groups={groups}
          selected={selectedGroup}
          onSelect={(g) => {
            setGroup(g);
            writePref('group', g);
          }}
        />
      )}
      {/* Above the content, so that the error of a save shows next to the top of
          the page. Try again loads the sheet. */}
      {error != null && (
        <Notice
          text={error}
          kind={NoticeKind.ERROR}
          action="Try again"
          onAction={load}
        />
      )}
      {data == null && error == null && <Loading />}
      {data != null && metrics.length === 0 && (
        <NoMetrics onAdd={() => navigator.go(Route.METRICS)} />
      )}
      {data != null && metrics.length > 0 && (
        // A short fade between the views of the navigation.
        <div
          key={view.name}
          ref={view === MainView.DAYS ? measureDays : undefined}
          class="main-page-view"
        >
          {viewContent(data)}
        </div>
      )}
      {undoBar}
    </div>
  );
}

/** The metrics before the first load. */
const NO_METRICS = /** @type {Metric[]} */ ([]);

/** The choices of the layout switch of the Days view. */
const DAY_LAYOUTS = [
  { value: DayLayout.TABLE, label: 'Table', icon: 'table_rows' },
  { value: DayLayout.CALENDARS, label: 'Calendars', icon: 'calendar_month' },
];

/**
 * The first load of the sheet: a progress circle in the page. The app bar also
 * shows a small one.
 * @returns {JSX.Element}
 */
function Loading() {
  return (
    <div class="main-page-loading">
      <progress class="circle" aria-hidden="true" />
      <p class="main-page-quiet">Loading your data…</p>
    </div>
  );
}

/**
 * A sheet without metrics: what the app needs, and the button that opens the
 * metrics screen.
 * @param {object} props
 * @param {() => void} props.onAdd
 * @returns {JSX.Element}
 */
function NoMetrics({ onAdd }) {
  return (
    <EmptyState
      icon="tune"
      title="No metrics yet"
      text="A metric is a thing that you record each day, for example your weight or a habit."
    >
      <Button variant="filled" text="Add a metric" onClick={onAdd} />
    </EmptyState>
  );
}

/**
 * The text of the line of the sheet problems. Examples: "1 problem in the
 * sheet.", "3 problems in the sheet."
 * @param {number} count
 * @returns {string}
 */
function problemsText(count) {
  return `${formatNumber(count)} ${count === 1 ? 'problem' : 'problems'} in the sheet.`;
}
