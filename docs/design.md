# Design

This file gives the look of the app: colours, type, space, layout, components, number formats and interaction.
`docs/product.md` gives the behaviour and the words. "Open items" at the end lists the rules that the code does not
follow yet.

The tokens are CSS variables: the colours in `src/app/themes.css`, the others in `src/app/tokens.css`. A rule of the app
uses a token, not a fixed value. Example: `gap: var(--space-3)`, not `gap: 12px`.

## Colour roles

Each colour has one role, the same on all screens. The table gives the light and the dark value.

| Role | Tokens | Light | Dark | Use for | Do not use for |
|---|---|---|---|---|---|
| Brand | `--header-start`, `--header-end` | `#dc4a0c` → `#be123c` | the same | The app bar. | Data. |
| Main action | `--action-start`, `--action-end` | `#c2410c` → `#9f1239` | the same | The one main button of a screen. Example: "Sign in with Google". Also, mixed with the surface, the light behind the logo of the sign-in screen. | Other buttons. |
| Accent | `--primary` | `#b8321a` | `#ff8c66` | Links, text buttons, the focus ring. | Data, warnings. |
| Selected | `--primary-container` | `#ffdfd4` | `#7a2a14` | The selected item of the navigation and of the chips. | Data. |
| Data | `--cell-image`, `--cell`, `--on-cell` | `#c3540a` → `#b5470a`, `#bd4e0a`, white | the same gradient, `#ec7a3b` | The day cells (`--cell-image`), the bars, lines and dots of the charts (`--cell`), the fill of a Today tile, the score, a change for the better. | Text. |
| Soft data | `--data-soft` | `#f4b393` | `#834a2d` | The second marks of the data: the start of the colour scale of the score bars in the day strip. | The main data. |
| Score ground | `--cell-value` | `#e2e6eb` | `#323c49` | A score cell: the colour of 0%, below the gradient of a higher score. | The day cells of a metric. |
| Contrast | `--data-contrast` | `#7a2439` (wine) | `#b5596a` | The colour next to the data: "less" in the score tables, a bar below 0. | The main data. |
| Warning | `--warning`, `--warning-container` | `#b45309`, `#fde7cf` | `#f0a35a`, `#4d2c0a` | Sheet warnings, the warning sign of a tile over a limit. | Day cells, charts. |
| Error | `--error`, `--error-container` | `#ba1a1a`, `#ffdad6` | `#ffb4ab`, `#93000a` | A failed write or load, an invalid field. | Data. |
| Neutral | `--surface…`, `--on-surface…`, `--outline…` | slate grey | slate blue | Pages, cards, text, borders. | — |
| Groups | `--group-1` to `--group-4` | `#732500`, `#b14c00`, `#e97e2b`, `#ffc394` | `#842c00`, `#c35401`, `#f78a3b`, `#ffd5b4` | The parts of each group in a stacked chart: tones of the data orange, deep to light. | Other data. |

Rules:

- **Decision (owner):** the data has the colour of the brand. The day cells, the bars of the charts and the score all
  use it, in the same way. Example: a done day and a day with a score of 100% are the same full brand cell.
- **Decision (owner, 2026-11-28):** the data colour is the deep orange of the brand gradient (`#c3540a` → `#b5470a`),
  not its red: red on all data was too strong. Option B of the colour mocks. An orange this dark keeps white text at
  4.5:1 or more.
- **Decision (owner, 2026-11-28):** the fill of a day cell shows the value, not the points: a `yes` or a number is
  full, a `no` or no value has only a border. With the points, a day over a limit was grey. Example: Coffee `yes` with
  the goal `no` looked like a day without a value. Option "Before" of the day cell canvas
  (https://claude.ai/artifact/57TE8HCghpyWJZMsEim2WE). The score bars and the score cells still show the points.
- **Decision (owner, 2026-12-09):** the yes/no kind is now `check`, and it stores only `x`. The words `yes` and `no`
  of the decisions above are now `x` and no value. A check metric has no `no` days, so the detail screen has no chart
  of yes, no and no value, and the wine colour has no `no` days to show.
- **Decision (owner, 2026-11-28):** the goal of a metric shows only in the metric form. The Days table, the
  calendars, the title of the detail screen, the metric list and the Today tiles do not show it. The marks of a Today
  tile (a check mark, a warning sign) stay.
- **Decision (owner, 2026-11-28):** the bars of the day strip of a metric have one colour, and their height is the
  value, scaled to the data of the metric. Rule 1 of the height comparison
  (https://claude.ai/artifact/LVq9kKXT7HEDMLA2832jKT): the owner preferred it to a height by points or by the goal.
- **Decision (owner, 2026-11-28):** scheme R05, "Mono ember", of the colour schemes canvas
  (https://claude.ai/artifact/C17UorNzgi5P3sugCKVU8N): one hue for the data. The second marks use the soft orange,
  not grey. "Less" and "no" use wine. The groups are 4 tones of the data orange, so they match the brand. The other
  colours of the app stay.
- The charts have no grey marks and no other hue next to the data: `--tertiary` (`#b45309`) is almost the data
  orange, and grey bars blend with the cards.
- The group tones differ only in lightness: a chart with groups always shows their names (a legend in the order of the
  stack) and a 2 px gap between the parts. A fifth group gets the first tone again.
- A score bar of a Saturday or a Sunday is lighter (50% opacity), so that the weeks show.
- The score has no own theme: it uses the Data role, as each day cell does.
- The current day has no special colour and no ring. It is the last column of the table, or its day number in a
  calendar.
- Each text has a contrast of 4.5:1 or more on its background. Each border of a control, and each chart mark, has 3:1
  or more.

## Day cell

The day cell is the same component in the Days table, in the calendars and in the Days card of the metric detail. Its
fill shows the value of the day: what you recorded. The goal does not change it. The score bars show how near the days
are to the goals.

| State | Look | Example |
|---|---|---|
| No value | No fill. A 1 px border in `--outline`. | You did not record Water on that day. |
| Checked | `--cell-image` fill. No text. | Meditate `x`. Coffee `x` with the goal `no`. |
| A number | `--cell-image` fill. The value in `--on-cell`. | Water 5 for `at least 8`. Weight 84.1. |
| After today | No cell. | — |

- A cell shows the value of a number or count metric, and no text for a check metric. A check metric has no `no`: a
  day without `x` is a day without a value.
- The current day looks like the other days (see "Colour roles").
- A check or count tile of the Today screen has the same fill: full for an `x` or a count, else a thin outline. Its
  mark shows the goal: a check mark for a target reached, a warning sign over a limit.
- Size: in the Days table 28 to 36 px, as large as the width allows, and at most 32 px on a phone, so that the metric
  names fit on one line (decision of the owner, 2026-11-29: on a Pixel 8a, 36 px cells broke 3 of their names into
  two lines); in the small calendars of the Days screen 26 px, with 11 px text; in the Days card of a metric or of the
  score 34 px. Corners: `--radius-s`.
- The Days table fills its card exactly: the cells, a space of 4 px between the columns and at the edges, and the name
  column. On a phone the card has 4 px of side padding, so that the names have the space. The number of days keeps
  160 px for the names.
- Tooltip: the metric, the day, the value and the points. Example: "Water, 26 Nov: 5 glasses, 0.6 points". Over a
  limit: "Coffee, 24 Nov: 3 cups, over the limit, 0 points".

The score cell (the Days card of the Score screen) shows the score of the day on a scale:

| Score | Look |
|---|---|
| No score | No fill. A 1 px border in `--outline`. |
| 0% | `--cell-value` fill. |
| 1% to 99% | `--cell-value`, with `--cell-image` on it at an opacity of 0.1 + 0.6 × score (10% to 70%). Example: 73.1% is a strong tint. |
| 100% | The full `--cell-image`, the score in `--on-cell`. |

- Text on a score cell: dark up to 70%, white on the full fill. In the dark theme the text is light on all fills.

## Type

One font: Roboto, with the weights 400, 500 and 700. The app serves it itself.

| Class | Size / line | Weight | Use for |
|---|---|---|---|
| `.headline-small` | 24 / 32 px | 400 | The title of a screen. |
| `.title-large` | 22 / 28 px | 400 | Key numbers. |
| `.title-medium` | 16 / 24 px | 500 | The title of a card. |
| `.title-small` | 14 / 20 px | 500 | Table headers, small titles. |
| `.body-large` | 16 / 24 px | 400 | Text fields, long text. |
| `.body-medium` | 14 / 20 px | 400 | Most text. |
| `.body-small` | 12 / 16 px | 400 | The description of a card, chart labels, the labels of key numbers. |
| `.label-large` | 14 / 20 px | 500 | Buttons and chips. |
| `.label-medium` | 12 / 16 px | 500 | The labels of the navigation. Text in a day cell. |

- No other font size, except the ruler, the value field of the number editor (28 px, 22 px in a table), the logo of
  the sign-in screen, the day number in a cell of a month calendar (10 / 12 px, weight 400), and the text in a cell of
  the small calendars of the Days screen (11 / 14 px).
- Numbers that line up in columns use `font-variant-numeric: tabular-nums`: tables, cells, key numbers and axes.
- Text starts with a capital letter, and the other words are in lowercase ("Add metric", not "Add Metric").

## Space, corners and sizes

| Token | Value | Use for |
|---|---|---|
| `--space-1` | 4 px | The space between an icon and its text. |
| `--space-2` | 8 px | The space between the cells and the chips. |
| `--space-3` | 12 px | The space between the cards. The space in a small card. |
| `--space-4` | 16 px | The padding of a card. The side margin of a page on a phone. |
| `--space-5` | 24 px | The space between the sections of a screen. The side margin of a page on a desktop. |
| `--space-6` | 32 px | The space above the title of a screen. |
| `--space-7` | 48 px | The space around an empty state. |
| `--radius-s` | 8 px | Day cells, text fields, menus. |
| `--radius-m` | 12 px | Cards, tiles. |
| `--radius-l` | 16 px | Dialogs. |
| `--radius-full` | 999 px | Buttons, chips, the navigation indicator. |
| `--touch-target` | 48 px | The smallest touch target. |

- A border or a line can be 1 px or 2 px. Other spaces use the tokens.
- Cards have no shadow. Only the menus, the dialogs and the Undo message have a shadow (`--elevate2`).

## Layout

- Two window classes: narrow (less than 840 px) and wide (840 px or more). A narrow window has the bottom navigation
  bar. A wide window has the navigation rail.
- The content of a page is 1200 px wide or less (`--page-max-width`). A form is 640 px wide or less (`--form-width`).
- Cards go in a grid: `repeat(auto-fill, minmax(var(--card-min-width), 1fr))`, with `--card-min-width` 340 px. So a
  phone shows 1 column and a desktop 2 or 3 columns. A small chart does not fill a wide card: the grid gives it a
  narrow column.
- Each part of a screen is a card with a title and one sentence that tells what it shows. Also the calendars.
- The period panel (P9 of the canvas): the span chips (1W to 5Y and All), the dates with arrows, and the day strip:
  one bar for each day of all data, a lighter bar on a Saturday or a Sunday, a box on the period. A strip too narrow
  for days (less than 1.5 px a day) shows weeks. When the page scrolls past the panel, a thin row with the span, the
  dates and the bars of the period stays below the app bar. A tap on it opens the panel.
- The day bars of a metric: an `x` is a full bar, and a day without `x` has no bar; a count and a number have the
  height of their value, scaled to the data of the metric (from 0 to the highest count, or from a little below the
  lowest number to the highest). A week bar of a check metric has the share of its days with `x` as its height. Each bar has the data colour: the colour does not show the goal. No value: a thin line. The day bars of
  the score have the height of the score, and their colour goes from the soft data colour (0%) to the data colour
  (100%).

| Screen | Narrow | Wide |
|---|---|---|
| Today | Number tiles in 1 column. Check and count tiles in 2 columns. The tiles keep the order of the metrics: each run of the same kind is one grid. | Number tiles in 2 columns. Check and count tiles in 4 to 6 columns (`--tile-min-width` 160 px). A ruler is not wider than its tile. |
| Days, table | One card. Its first row has the score bars, each bar in the column of its day, so that a bar is exactly above the cells of its day. Then the day headers and one row for each metric. 5 days. | The same card, with as many days as the width holds, up to 14. |
| Days, calendars | The score bars first, in one card, as in the table. Then 1 calendar card for each metric. | The same, with the card grid: 2 or 3 calendars in each row, all of the same size. |
| Score, metric detail | The period panel (chips, then the dates, then the strip), the key numbers in 2 columns, then the cards in 1 column. | The period panel (chips and dates in one row), the key numbers in one row, then the card grid. The last small card of a row that is not full fills the row. |
| Metric detail, Days card | One month, with arrows to change it. Each cell shows its day number and its value. | Up to 3 months side by side, each with its name. A tap on a bar over time shows its month in the card. |
| Metrics | The list. A tap opens the form as a screen. | From a content width of 920 px: the list on the left and the form on the right. The list marks the metric of the form with the selected colour. Without a form, the right side asks to pick a metric. |
| Sign-in | The logo, the name and one line about the app in the middle of the space above the button. The button and the note on the data at the bottom, near the thumb. | All parts as one group in the middle. |
| Setup | An empty state with the main button below it. | The same. |

## Components

The shared components, in `src/app/components/`, and the charts, in `src/app/charts/`. A screen uses them, and does not make its own version.

| Component | File | Variants and use |
|---|---|---|
| `Button` | `button.jsx` | `main` (the main action, the gradient), `filled`, `outlined`, `text`; 40 or 48 px high; tones primary, error, neutral, inverse, inherit. |
| `AppIconButton` | `app_icon_button.jsx` | An icon button with a tooltip. |
| `FilterChip` | `group_chips.jsx` | One or more selected. The group chips, the span chips of the period panel, the kind and goal chips of the form. |
| `SegmentedButtons` | `segmented_buttons.jsx` | One selected. The layouts of the Days screen, the Week and Month switch. |
| `AppCard`, `ChartCard` | `app_card.jsx`, `chart_parts.jsx` | A card. `ChartCard` has a title, one sentence and an action. |
| `KeyNumbers` | `chart_parts.jsx` | The key numbers of a period. |
| `DayCell`, `ScoreCell` | `day_cell.jsx` | See "Day cell". `useDayCells` (`day_cells.jsx`) gives the cells and the inputs of the metrics. |
| `MonthsCard` | `month_calendar.jsx` | The Days card: 1 to 3 months of day cells. `MonthCalendar` (editable) and `ScoreCalendar` (read-only) use it. |
| `PeriodBar` | `period.jsx` | The period panel and its thin row, with `DayStrip`. |
| `Notice` | `notice.jsx` | Info, warning, error. |
| `Snackbar` | `snackbar.jsx` | The message after a write, with Undo or Try again. |
| `ConfirmDialog` | `dialog.jsx` | A question before a delete, or before a form with changes closes. |
| `TextField` | `text_field.jsx` | The text and number fields of the form. |
| `NumberEditor` | `number_editor.jsx` | The ruler and the value field of a number metric. The value field is not a `TextField`: it has no label, it shows a large value next to the unit, and Enter writes the value. |
| `EmptyState` | `empty_state.jsx` | A screen without content: the Today screen without metrics, the metrics screen without a form, the setup screen. |

The charts (`TimeBars`, `LineChart`, `RangeBars`, `Distribution`, `StackedBars`, `ChangeTable`) use the Data role
(`--cell`) for a metric and for the score. The `ChangeTable` tints a better cell with `--cell` and a worse cell with
`--data-contrast`. The number on a cell is black or white, the one with the higher contrast: on each fill this is 4.5:1 or
more.

## Numbers and dates

`format.js` gives each format.

| Kind | Rule | Example |
|---|---|---|
| Value | The decimals of the step of the metric, then the unit. | `82.6 kg`, `8 glasses` |
| Large value | A comma between the thousands, from 10,000. | `12,500 steps` |
| Score | 1 decimal and `%`. | `57.0%` |
| Change of a score | A sign, 1 decimal and `%`. | `+4.0%`, `−1.2%` |
| Rate (a part of the days) | No decimals and `%`. | `86%` |
| Change of a value | A sign, the decimals of the step, the unit. | `−1.4 kg` |
| Points | 1 decimal. | `0.6 points` |
| Days | A whole number and the word. | `105 days`, `1 day` |
| No number | An en dash. | `–` |
| Day | Day and month. The year only if it is not this year. | `26 Nov`, `26 Nov 2025` |
| Period | Two days and the year. | `30 Jul – 26 Nov 2026` |
| Month | The month and the year. | `November 2026` |
| Weekday | Two letters. | `Mo` |

- The minus sign is `−` (U+2212), not a hyphen.
- Today is not over. If today has no value yet, a chart shows no bar and no label for it, not a 0.

## Interaction

| State | Look |
|---|---|
| Hover | A layer of the text colour at 10% on the element. |
| Focus | A 2 px ring in `--primary`, 2 px outside the element, and the hover layer. |
| Pressed | No layer while the element is pressed. |
| Selected | `--primary-container` with `--on-primary-container`. |
| Disabled | 38% opacity. No hover. |
| Dragged | `--elevate2` and the hover layer. |

- A write: the new value shows at once. The app bar shows a progress circle while the write runs. When the write
  ends, the Undo message shows at the bottom, above the navigation bar: `--inverse-surface`, `--radius-s`,
  `--elevate2`, the text and an Undo button in `--inverse-primary`. It has `role="status"`.
- An error: the cell shows the value of the sheet again. The message shows the error and a "Try again" button.
- Loading: a progress circle in the page and in the app bar. No skeleton.
- Empty: an icon, a title, one sentence and one button (`EmptyState`). Example: "No metrics yet" with "Add a metric".
- Motion: `--duration-short` (150 ms) for a state, `--duration-medium` (250 ms) for a new view or the Undo message,
  with `--easing-standard`. With `prefers-reduced-motion`, there is no movement: only fades.

## Accessibility

- Each action works with touch, a mouse and the keyboard. The focus is always visible.
- Each icon button has a `title` and an `aria-label`. Each cell, tile and chart mark with a value has a `title`.
- A colour is never the only sign. Example: an over-limit tile also has a warning icon, and a done tile a check mark.
- Touch targets are 48 px or more, except the day cells (see "Day cell").

## Base styles

The app has no CSS framework. `src/app/base.css` gives the base look of the HTML elements, in the cascade layer
`base`: a rule of the app replaces a base rule without a more specific selector.

- No browser margins and paddings, and `box-sizing: border-box`.
- A heading has the font of the text around it. A type class gives its size.
- A `button` has no look of its own, only a state layer: the text colour at 10% while the mouse is on it or it has the
  keyboard focus.
- Thin scroll bars with a mouse.

`base.css` also has the type classes and the progress circle, not in a layer. Each component sets the rest of its look
in its own CSS file.

## Open items

The rules of this file that the code does not follow yet. None now.
