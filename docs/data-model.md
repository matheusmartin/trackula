# Data model

This file gives the format of the sheet and the rules that the app follows when it reads and writes it.
`docs/product.md` gives what the app shows.

## Overview

- Storage is one Google Sheet.
- The sheet has 2 tabs:
  - `Metrics`: the list of things you track. You edit it in the [metrics screen](#metrics-screen) of the app, or by
    hand.
  - `Log`: one row for each day, one column for each metric, and the `Score` column. The app writes it. You can edit
    the metric columns by hand.
- Row 1 of each tab is the header row. Do not change the header names.
- The tab names are `Metrics` and `Log`, with a capital first letter. Older app versions used `metrics` and `log`: rename these tabs.

## Tab `Metrics`

One row for each metric. The row order is the display order in the app.

| Column    | Type    | Required | Values                  | Description |
|-----------|---------|----------|-------------------------|-------------|
| `id`      | text    | Yes      | lowercase, `a-z0-9_-`   | Stable key. It is the column header in the `Log` tab. Do not change it after first use. |
| `name`    | text    | Yes      | any                     | Name that the app shows. You can change it at any time. |
| `kind`    | text    | Yes      | `check`, `number`, `count` | `check`: a thing that occurs on a day or does not occur, for example meditation or a coffee. `number`: a measurement, for example a weight. `count`: an amount of the day, for example glasses of water. The kind sets the input and the charts of the app: see "Write model" in `docs/product.md`. |
| `unit`    | text    | No       | any                     | Example: `kg`, `glasses`, `steps`. Empty for `check`. |
| `step`    | number  | No       | > 0                     | Input step for `number` and `count`. Example: `0.1` for weight. Default: `1`. |
| `group`   | text    | No       | any                     | Groups metrics on the screen. Example: `habits`, `body`. |
| `icon`    | text    | Yes      | Material Symbols name or emoji | Icon next to the name, and in the title of the detail screen. A lowercase name (`a-z`, `0-9`, `_`) is a [Material Symbols](https://fonts.google.com/icons) icon, for example `water_drop`. Other text shows as it is, for example `💧`. A row without icon is invalid: the app shows a warning and does not show the metric. |
| `goal`    | text    | Yes      | `check`: `yes`, `no`. `number`, `count`: for example `at least 8`, `at most 80`, `between 7 and 9` | The goal. It gives the points of the metric in the [score](#score). See [Goal](#goal). Each metric must have a goal. A row without goal or with an invalid goal is invalid: the app shows a warning and does not show the metric. |

Rules:

- To hide a metric, delete its row. Its `Log` column and values stay in the sheet, and the app ignores them. To show the metric again, add the row again with the same `id`. The metrics screen does both: Delete and Restore.
- The app ignores other columns. Older sheets have `per_day` and `active` columns: you can delete them.
- Older sheets can have no `icon` column. Then the app shows an error. Add the column with an icon in each row.
- Older app versions wrote the kind `yesno`. The app reads it as `check`. A save in the metrics screen writes `check`.
  The `kind` rule marks `yesno` as invalid: change it to `check` in the sheet.
- Older sheets can have no `goal` column, or rows without goal. Older app versions accepted them: an empty goal was `yes` for `check`, and no goal for `number` and `count`. Now these rows are invalid. Fix them in the [metrics screen](#metrics-screen): "Fix" opens each row, and the first save adds the `goal` column. Or add the goals in the sheet.

Example:

| id       | name     | kind   | unit    | step | group  | icon             | goal               |
|----------|----------|--------|---------|------|--------|------------------|--------------------|
| weight   | Weight   | number | kg      | 0.1  | body   | monitor_weight   | between 75 and 80  |
| waist    | Waist    | number | cm      | 0.5  | body   | straighten       | at most 90         |
| meditate | Meditate | check  |         |      | habits | self_improvement | yes                |
| water    | Water    | count  | glasses | 1    | habits | 💧               | at least 8         |
| reading  | Reading  | count  | min     | 5    | habits | menu_book        | at least 20        |

### Metrics screen

The metrics screen of the app changes the `Metrics` tab, so you do not need to open the sheet. These are its changes
to the tab:

- Move: an arrow puts the row before the row of the metric above it, or after the row of the metric below it. A drag
  puts the row before the row of the metric at the drop place if it moves up, or after it if it moves down. Empty rows
  and invalid rows between them do not move.
- "Add metric" writes a new row after the last row. The app makes the `id` from the name: lowercase letters and
  digits, with `_` between the words. Example: "Morning teeth" gives `morning_teeth`. If a metric, an invalid row or
  a `Log` column has this id, a number goes after it: `morning_teeth_2`. So a new metric does not get the values of a
  deleted metric. The `id` does not change after that.
- Save writes only the columns of the table above. The other columns of the row do not change. The app writes text
  as it is, so a name such as `=1+1` stays text. The goal is in words: `at least 8`, `at most 80`,
  `between 7 and 9`.
- A metric with values cannot change between `check` and the other kinds: its values would become invalid. `number`
  and `count` use the same values, so a change between them is always possible.
- Delete removes the row of the metric. Its `Log` column and values stay. "Deleted metrics" lists the `Log` columns
  without a metric, with their number of values and the last day. Restore writes a new row with the `id` of the
  column, so the metric shows again with all its values.
- "Rows with problems" lists the rows that the app cannot read, with the problem. Examples: no icon, no goal, an
  invalid goal, a duplicate `id`. "Fix" opens the row in the form, and Save writes the same row. A row with an
  invalid or a duplicate `id` gets a new `id` from its name.
- If the `Metrics` tab has no `goal` column, the first save adds it.
- The form has no text field for the icon. Its emoji grid writes the emoji in the `icon` cell. The grid has the
  emojis that the emoji font of the app can show, with the default skin tone. Example: 👋. A Material Symbols name
  or an emoji with another skin tone can go only in the sheet. The form shows that icon, and keeps it if you do not
  pick an emoji.
- Each change reads the tab first and finds the row by its `id`, so manual edits in the sheet do not break it. After
  the change, the app sets the rules again and loads the sheet: a new metric gets its `Log` column, and a new goal
  gives new scores.

### Goal

The `goal` cell of a `check` metric is `yes` or `no`. Case does not matter.

- `yes`: do it. A day with `x` gives 1 point, a day without `x` 0 points. Example: meditate.
- `no`: stop it. A day without `x` gives 1 point, a day with `x` 0 points. Example: coffee. The `x` still means that
  the thing occurred: the goal does not change what you record.

The `goal` cell of a `number` or `count` metric has one of these 3 forms. Case does not matter. Use a period for
decimals: `at most 75.5`.

| Goal                 | Meaning | Points |
|----------------------|---------|--------|
| `at least` a number  | A higher value is better. The number is the target. | 1 at the target or above it. Below the target, the part of the way from 0 to the target. If the target is 0 or less, 0 below it. |
| `at most` a number   | A lower value is better. The number is a limit. | 1 at the limit or below it. 0 above it. |
| `between` a number `and` a higher number | A value from the first number to the second is best. | 1 from the first number to the second. Out of this range: 1 if the value is nearer to the range than the value before it, else 0. See below. |

Examples:

| Goal              | Points |
|-------------------|--------|
| `at least 8`      | 6 gives 0.75. 0 gives 0. 12 gives 1. |
| `at most 2`       | 2 gives 1. 3 gives 0. |
| `at most 80`      | 79.5 gives 1. 82.1 gives 0. |
| `between 7 and 9` | 7, 8 and 9 give 1. 6 after 5 gives 1. 10 after 9.5 gives 0. 6 as the first value gives 0. |
| `between 80 and 90` | 112.6 after 112.75 gives 1: it is nearer to 90. 113.4 after 112.6 gives 0. |

- A cell with only a number, for example `8`, is invalid. Older app versions read it as `at least 8`. Write
  `at least` or `at most` before the number, or fix the row in the metrics screen: "Fix" opens the row with
  "At least" and the number, so Save writes `at least 8`.
- The first number of `between` must be below the second. Example: `between 9 and 7` is invalid.
- `between` compares a value out of the range with the value before it: the value of the metric on the last day
  before it in the `Log` tab. A day without a value does not change it. The distance to the range is the distance to
  the nearer number of the range. Examples for `between 80 and 90`: 93 has the distance 3, 78 has the distance 2.
  - A smaller distance than the value before gives 1. A value that moves into the range also gives 1: it is in the
    range.
  - The same distance or a larger distance gives 0.
  - The first value of the metric gives 0 if it is out of the range: no value is before it.
  - A change of a past value also changes the points of the next value.
  - `at least` and `at most` do not use the value before.
- Older app versions wrote `>=` and `<=`, for example `<= 80`. The app does not accept them now: such a goal is
  invalid. Write `at least` in place of `>=`, and `at most` in place of `<=`: `at most 80`.
- Older app versions also had a start after `from`, for example `at most 80 from 83`, and a last part `trend`. The app
  does not accept them now: such a goal is invalid. Remove them from the cell, or fix the row in the metrics screen.
- The goals `yes` and `at least` are targets. The goals `no` and `at most` are limits. The goal `between` is a target
  and a limit. "Today tiles" in `docs/product.md` tells how the app marks them.

## Tab `Log`

One row for each day, one column for each metric. Rows are not sorted. The app sorts them.

| Column          | Type   | Required | Values        | Description |
|-----------------|--------|----------|---------------|-------------|
| A: `date`       | date   | Yes      | a date, shown as `YYYY-MM-DD` | The day. Maximum one row for each day. Can be a past day. |
| B, C, …: metric `id` | number, or `x` | No | number, `x` | The value of the metric on that day. Empty means no value. For `check`: `x`. |
| `Score`         | number | No       | 0 to 100      | The [score](#score) of the day of the row. The app writes it. Do not edit it: the app writes it again. |

Rules:

- The header of each metric column is the metric `id`, not the name.
- The app adds a column at the end when a metric has no column, or when the tab has no `Score` column. The app does
  this when it loads the sheet.
- The column order does not matter. You can move columns.
- `check`: `x` means that the thing occurred on the day. Case does not matter. An empty cell means that it did not
  occur: there is no value for "not". The [score](#score) counts the empty cell. A tap in the app writes `x`, and a
  second tap clears the cell.
  - Old app versions wrote `yes` and `no`, and before that `1` and `0`, or `TRUE` and `FALSE`. When the app opens
    the sheet, it changes `yes`, `1` and `TRUE` to `x`, and clears `no`, `0` and `FALSE`. It does not change empty
    cells, or other values: the app shows a warning for them.
- `number` and `count`: one value for each day. For an amount, for example glasses of water, it is the total of the
  day. The sheet does not keep each tap.
- The app adds a row when a day has no row. It does not delete rows. A row with only a date is valid.

Example:

| date       | weight | meditate | water | reading | Score |
|------------|--------|----------|-------|---------|-------|
| 2026-09-29 | 79.8   |          | 8     | 20      | 75    |
| 2026-09-30 | 80.4   | x        | 5     | 25      | 65.6  |

Result in the app for 2026-09-30: weight 80.4 kg, meditate checked, water 5 glasses, reading 25 min, score 65.6%.

## Score

The score of a day is a percentage from 0 to 100. Each metric has a goal, and gives 0 to 1 point on a day. The score
is the average of these points, as a percentage with 1 decimal. You do not record it: the app calculates it from the
values and the goals.

Which metrics count on a day:

- A `check` or `count` metric counts on each day from the first value of the `Log` tab to today, and on each later
  day with a row, for example a row of a day after today. The first value of the `Log` tab is the first day with a
  value of any metric. So a metric counts also before its own first value. A day without a value is a day without
  `x` for `check`, and 0 for `count`. This is also true for a day without a row. Examples: the goal `yes` gives 0,
  the goal `no` gives 1, `at least 8` gives 0, `at most 2` gives 1.
- So a new `check` or `count` metric also counts on all past days from the first value of the `Log` tab. It changes
  the scores of these days. Example: a new metric with the goal `yes` lowers them, and one with the goal `no` raises
  them.
- A `number` metric counts only on the days with a value. It is a measurement, not a task for each day. For an amount
  for each day, for example minutes of reading, use `count`.
- A day where no metric counts has no score. Example: the days before the first value.

| Kind     | Points | Example |
|----------|--------|---------|
| `check`  | 1 for `x` with the goal `yes`, or for no `x` with the goal `no`. Else 0. | Goal `yes`: `x` gives 1, no `x` gives 0. Goal `no`: no `x` gives 1, `x` gives 0. |
| `count`  | The points of the goal: see [Goal](#goal). No value is 0. | `at least 8`: 5 gives 0.625, 10 gives 1, no value gives 0. `at most 2`: no value gives 1. `between 1 and 2`: no value gives 0, because 0 is not nearer to the range than a count before it. |
| `number` | The same as `count`, but only on the days with a value. | `between 75 and 80`: 79.8 gives 1. 80.4 after 79.8 gives 0. 80.2 after 80.4 gives 1. |

Example, with the metrics above, for 2026-09-30: weight 80.4 is above 80 and farther from the range than 79.8 the day
before (0), meditate `x` (1), water 5 of 8 (0.625), reading 25 for at least 20 (1). The average is
(0 + 1 + 0.625 + 1) / 4 = 0.65625, so the score is 65.6. On 2026-09-29, meditate has no `x` (0), but it counts: 2026-09-29 is the first value
of the `Log` tab. Weight 79.8 gives 1, water 1 and reading 1: (1 + 0 + 1 + 1) / 4 = 0.75, so the score is 75. Waist has
no value: it is a `number` metric, so it does not count.

Rules:

- The app writes the score in the `Score` column of each `Log` row. A row of a day without a score has an empty
  score. A score as text, for example `'3`, changes to the number.
- If a day has 2 or more rows, each row has the score of the day. The app uses the last row of the day, as it does
  for the values.
- A day without a row has a score in the app, for example 0, but no `Score` cell: the app does not add rows for it.
- The app calculates all scores again each time it loads the sheet: when it opens the sheet, after the reload button,
  and after each write of the app. It writes only the cells that changed. So the scores follow:
  - a new or changed value, also of a past day, in the app or by hand in the sheet,
  - a new goal, a new `kind` or a deleted metric in the `Metrics` tab. A new goal also changes the score of the past
    days.
  - a new first value of the `Log` tab also changes the score of the days after it: each `check` and `count` metric
    counts on them.
- If you change the sheet by hand while the app is open, the scores change at the next load. Use the reload button.
- If the app cannot write the scores, for example in a view-only sheet or at the request limit of the Sheets API, it
  shows a warning and continues. The next load tries again.
- The app does not read the `Score` column. It shows the scores that it calculates, also for count taps that it did not
  write yet.
- The `Score` column always has the score of all metrics. The app can also show the score of one group: see "Score
  screen" in `docs/product.md`.

## Consistency

- Google Sheets has no schema, foreign keys, unique constraints or transactions.
- 3 layers protect the data:

| Layer | Protects against | Strength |
|-------|------------------|----------|
| 1. App validates before it writes | App bugs | Strong. Main protection. |
| 2. Sheet data validation, mode "Reject input" | Manual edits in the Sheets UI | Medium |
| 3. App validates when it reads | All other invalid rows | Last defense |

### Layer 1: app writes

- The model makes only valid writes. Example: a `CheckMetric` writes only `x`, or clears the cell.
- The app reads the `Log` tab again before each write. This keeps row numbers correct after manual edits.

### Layer 2: sheet data validation

The app adds these rules when it adds a missing tab or a missing `Log` column, and sets the `Metrics` and `Log` rules again each time it opens the sheet:

| Range                 | Rule                                                                               | Similar DB constraint |
|-----------------------|------------------------------------------------------------------------------------|-----------------------|
| `Log!A2:A`            | Valid date. Sheets also shows a date picker.                                       | Column type           |
| `Log` `number` or `count` column | Custom formula: `=ISNUMBER(B2)`                                         | Column type           |
| `Log` `Score` column  | Custom formula: `=ISNUMBER(G2)`                                                    | Column type           |
| `Log` `check` column  | Dropdown: `x`                                                                      | Enum                  |
| `Metrics` column `kind`    | Dropdown: `check`, `number`, `count`                                          | Enum                  |
| `Metrics` column `icon`    | Custom formula: `=OR(REGEXMATCH(I2, "^[a-z0-9_]+$"), LEN(I2) <= 16)`          | Check constraint      |
| `Metrics` column `goal`    | Custom formula: `=REGEXMATCH(LOWER(TO_TEXT(J2)), "^ *(yes\|no\|(at +least\|at +most) *-?[0-9]+([.][0-9]+)?\|between +-?[0-9]+([.][0-9]+)? +and +-?[0-9]+([.][0-9]+)?) *$")` | Check constraint |

The `Metrics` rules:

- The app finds the columns by header name. The column letters can change. The `icon` example uses column `I`, the
  `goal` example column `J`.
- The `goal` rule does not compare the goal with the `kind`, and it does not compare the 2 numbers of `between`.
  Examples: it accepts `yes` for a `number` metric and `between 9 and 7`. Then the app shows a warning when it reads
  the row.
- The `goal` rule does not accept a number alone, such as `8`: `TO_TEXT` makes it the text `8`, and the text needs
  `at least`, `at most` or `between`.
- Sheets does not check empty cells, so the `goal` rule accepts an empty goal. Then the app shows a warning when it
  reads the row.
- The app sets the rules again each time it opens the sheet. So a sheet from an older app version accepts new values, for example `count`, and a new column gets its rule, for example `icon`.
- Before that, the app removes all validation rules below row 1 of the `Metrics` tab. So a moved column leaves no old rule behind. Do not add your own rules to this tab: the app removes them.

The `Log` rules:

- Each metric column gets the rule of its metric `kind` each time the app opens the sheet. So a changed `kind` also changes the rule, and a sheet from an older app version accepts `x`.
- The `Score` column gets the number rule.
- Do not add your own rules to the metric columns: the app replaces them.

Other setup:

- Freeze row 1 in both tabs.
- Format `Log!A2:A` as a date with the pattern `yyyy-mm-dd`. So the dates show the same in every locale.
- Older app versions stored the dates as text. When the app opens the sheet, it changes them to real dates once.

Limits:

- API writes skip data validation. Sheets accepts the value and marks the cell as invalid. Layer 1 is necessary.
- No cascade: a changed metric `id` breaks the link to its `Log` column. If you must change it, rename the column header too. The app does not warn: it does not show the values of the old column.
- No transactions: "read, then update" is not atomic.

### Layer 3: app reads

- The app shows the number of warnings in one line at the top of the views, and lists them in the metrics screen: the
  invalid `Metrics` rows under "Rows with problems", the others under "Other problems in the sheet".
- The app ignores a `Log` row with an invalid `date`, and shows a warning.
- The app ignores a `Log` cell that is not a number (or not `x` for `check`), and shows a warning.
- The app ignores a `Log` column with no metric, for example of a deleted metric. It shows no warning.
- If a day has 2 or more rows, the app uses the last row and shows a warning. Sheets does not block a second row for the same day: a cell can have only one rule, and the date column uses the valid-date rule.
- The app ignores a `Metrics` row with a missing or invalid `id`, `kind` or `goal`, or without `icon`, and shows a
  warning.
