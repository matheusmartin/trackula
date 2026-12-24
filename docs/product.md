# Product

This file gives the behaviour of the app and its words. The owner decided the items marked **Decision**.
`docs/data-model.md` gives the sheet format, `docs/design.md` the look and `docs/architecture.md` the code.

## Purpose

Trackula is a personal tracker for daily habits and body measurements. Each day, you record a few values: a check
(`x`) for a thing that occurred, a count, or a measurement. Each metric has a goal. The app shows how near you are to your goals, day by day, as a
score from 0 to 100%. All data stays in one Google Sheet that you own. You can read and change the sheet by hand.

## User and devices

- One user: the owner of the sheet. There are no accounts, no sharing and no backend.
- **Decision:** the phone and the desktop are equal. Each screen has a layout for a narrow window (360 px to 839 px)
  and a layout for a wide window (840 px or more). A wide layout uses the width. It is not a phone layout in the
  centre of the window, and it is not a phone layout made wider.
- Each action works with touch, with a mouse and with the keyboard.

## Principles

1. **The sheet belongs to you.** The app is a view of the sheet and a fast way to change it. A person can read the
   sheet without the app: clear headers, one row for each day, words and numbers. **Decision:** the sheet format can
   change, but only to a format that is equally easy to read and change by hand. The app accepts changes by hand.
2. **One tap records a value.** **Decision:** a change goes to the sheet at once, on each screen. There is no Save
   button. After each write, the app shows a message with an Undo button.
3. **One meaning for each colour.** **Decision:** the Ember brand colours stay. The data has the brand colour: the day
   cells, the bars of the charts and the score, in the same way. A warning, an error and a selected item each get
   their own colour, the same on all screens. The current day has no special colour.
4. **The same thing looks and works the same everywhere.** A day cell, a chart card, a button and a number each have
   one component and one format.
5. **Each screen has an address.** A reload shows the same screen. You can keep a link to a metric.
6. **The app explains itself.** Each chart has a title and one sentence that tells what it shows. Each value has a
   tooltip. The texts use the words of the list in "Words".
7. **Fast and light.** The first open downloads less than 0.5 MB with gzip.
8. **Clear text.** All text for the user is in ASD-STE100 Simplified Technical English. Each kind of number has one
   format (see "Numbers").

## Words

The app uses these words, in the texts for the user, in the docs and in the code. The right column gives the words
that the app must not use for the same thing.

| Word | Meaning | Do not use |
|---|---|---|
| Metric | A thing that you track each day. Examples: Weight, Meditate. | habit (except as an example), item, measure |
| Kind | The kind of a metric: check, number or count. | type, yes/no |
| Value | What you record for a metric on a day: `x` or a number. | entry, record (noun), log entry |
| Record | To set the value of a metric on a day. | log (verb), enter |
| No value | A day without a value for a metric. For a check metric, the thing did not occur on the day. The score counts it: see "Score" in `docs/data-model.md`. | no entry, empty, missing |
| Checked | A day with `x` for a check metric: the thing occurred. With the goal `no`, a checked day is over the limit. | done, completed, yes |
| Goal | The value that you want: a target, a limit or both. Examples: `at least 8`, `no`, `between 7 and 9`. | objective |
| Target | A goal that you must reach: `yes`, `at least` and the first number of `between`. | — |
| Limit | A goal that you must not go over: `no`, `at most` and the second number of `between`. | — |
| Points | 0 to 1, from the goal of a metric on a day. | — |
| Score | The average of the points of a day, from 0 to 100%. | — |
| Strength | A slow average of the score, or of the days of a check metric that reach its goal. | habit strength |
| Group | A set of metrics, from the `group` column. | category |
| Period | The days that a screen or a chart shows. | window, range |
| Sheet | The Google Sheet with the data. | spreadsheet, file |

The texts of the app use this list. Some names in the code still use other words, for example `ZoomWindow` for a
period.

## Numbers

**Decision.** `docs/design.md` gives the exact formats, and `format.js` makes them.

- A value uses the decimals of the step of its metric. Example: step 0.1 gives `82.6`, step 1 gives `8`.
- A score always has 1 decimal: `57.0%`. A change of a score has 1 decimal and a sign: `+4.0%`.
- Today is not over. Before you record a value on today, a chart shows no bar for today, and the key numbers do not
  count today. Example: in the morning, the check rate of a check metric does not go down.
- A day alone has the year only if it is not this year. Example: "30 Dec 2025".

## Write model

**Decision:** instant writes, with Undo, on all screens.

- Check: a tap writes `x`, and a second tap clears the day. The value goes to the sheet at once. A check cell or tile
  waits while a write runs, so that a second tap reads the new value. The goal does not change what a tap writes:
  `x` is always "it occurred".
- Count: a tap adds the step. A right-click or a double tap subtracts it. The taps go to the sheet at once, in one
  write for each cell (see `CountQueue`). There is no reset: a count goes to no value only with subtractions.
- Number: the ruler and the text field change the value on the screen. The value goes to the sheet when you release
  the ruler, press Enter, or move the focus out of the editor. A press on the ruler without a move confirms the value.
  An empty field clears the day. In a table or a calendar, Enter also closes the editor, and the editor has Close and
  Clear buttons.
- An input that comes while a write runs waits, and goes in the next write.
- After each write, a message shows at the bottom for 6 seconds. Example: "Weight: 82.4 kg on 26 Nov." with an Undo
  button. Undo writes the value before the change. A new input removes the message. Inputs that wait for the next
  write share one message: Undo writes the values before all of them. Example: 3 quick taps on Water, then Undo, give
  the value before the first tap.
- If a write fails, the cells and the tiles show the value of the sheet again, and a message gives the error with
  "Try again". A number editor keeps the value of the user, so that Enter sends it again.
- The Today screen stays on Today after a write.

## Screens

| Screen | Address | How you open it | What it does |
|---|---|---|---|
| Sign-in | — | First open | The logo, the name, one line about the app ("Record your habits and numbers each day, and see your score.") and the Google sign-in button. A note below it: the data stays in the Google Sheet of the user. |
| Setup | — | After the sign-in, without a sheet | "Choose a sheet": pick a sheet with the Google Picker. The app adds the tabs that are missing, without metrics. |
| Today | `#/today` | Navigation | One tile for each metric. A number tile has a ruler. A check tile is a checkbox. A count tile adds its step at each tap. See "Today tiles". |
| Days | `#/days` | Navigation | The recent days in one of two layouts. Table: one card with the score bars on top, then one row for each metric and one column for each day, 5 to 14 days. Calendars: the score bars of the days, then a month grid for each metric for 31 days, and a chart of each number or count metric. A full cell is an `x` or a number: what you recorded. |
| Score | `#/score` | Navigation | The score of a period: the period panel (span chips, dates, a bar for each day), key numbers, 4 charts and tables, and the Days card with the score of each day. A tap on a bar over time shows its month in the Days card. |
| Metric detail | `#/metric/<id>` | A tap on a metric name | The values of a period: the period panel (span chips, dates, a bar for each day), key numbers, 3 to 5 charts, and the Days card: a month calendar to see and edit the days. A tap on a bar over time shows its month in the calendar. |
| Metrics | `#/metrics` | `tune` button in the app bar, or Show in the line of the sheet problems | The problems of the sheet first, then the list of metrics, in order. Add, move and delete metrics. Restore deleted metrics. Fix the rows with problems. |
| Metric form | `#/metrics/new`, `#/metrics/edit/<id>`, `#/metrics/fix/<row>`, `#/metrics/restore/<column>` | A tap on a metric, Add metric, Fix or Restore | 4 panels: "Name and icon", "Group", "Kind and unit" ("Kind" for a check metric) and "Goal". The group panel has the chips of the other groups, a field for a new group, and a help text: the group is optional. The goal of a number or count metric is "At least" or "At most" with a target, or "Between" with a lowest and a highest number. The form shows the goal as in the sheet, and a "Points" table: example values on the left, their points on the right. Example for `at least 8`: "4 glasses" and "0.5 points". For "Between", a value out of the range gets 1 point if it is nearer to the range than the value before it, else 0. On a wide screen it shows next to the list. The goal shows only here. |
| More menu | — | App bar | Change sheet, Sign out. |

Shared parts: the group chips filter Today, Days and Score. The goal of a metric shows only in the metric form: the
other screens show the values, the marks of the Today tiles and the score. Each input writes at once, with an Undo message. When the
sheet has problems, the navigation screens show one line with their number and a Show button.

### Today tiles

- The fill of a check or count tile shows the value of today, as a day cell: full for an `x` or a count, else a
  thin outline.
- A check or count tile with a value has a mark: a check mark if the value reaches a target, a warning sign if the
  value is over a limit. A value within a limit has no mark: the day is not over. Examples: Water `at least 8` with 8
  gets a check mark. Coffee `no` with `x`, and Coffee `at most 2` with 3, get a warning sign. Coffee `at most 2`
  with 1 gets no mark. Coffee `between 1 and 2` with 1 gets a check mark, and with 3 a warning sign. The mark
  follows the value, not the points: Coffee `between 1 and 2` with 3 after 4 the day before gets 1 point and a
  warning sign.
- The tiles do not show the score.

### Score screen

The score only, for a period. Each part shows different data, so that no part shows again the days or the weekdays
of another part. There is no total: the score of a day is a percentage. The score bars of the days are also at the
top of the Days screen.

- Key numbers: "per day" (the average of the days with a score), "change", "best day" and "best weekday".
- "change" compares the first half of the period with the second half. Example: in the 14 days from 1 Oct to 14 Oct,
  the days from 8 Oct to 14 Oct compare with the days from 1 Oct to 7 Oct. With an odd number of days, the second half
  has one day more. The change does not use the days before the period: at "All", there are none.
- "Average per day": one bar for each week, month or quarter of the period, with the average score of its days with a
  score. The scale is 0 to 100%. A tap on a bar shows its month in the Days card.
- "Strength (%)": how strong the habits are. Each day with a score moves the strength 5% of the way to the score of
  that day. So it goes up slowly on days with a high score and down slowly on days with a low score. One bad day
  changes it only a little. Example: 20 days at 100% give 64%. The strength uses the days before the period too.
- "Score by group": a table with one row for each group. A switch selects its columns:
  - Week: one column for each week, the 4 weeks before and this week (the last column). Each cell has the average
    score of the group on the same weekdays as this week. Example: on a Wednesday, each week counts its Monday to
    Wednesday.
  - Month: one column for each month, the 3 months before and this month (the last column), up to the end of the
    period. Each cell has the average score of the group in the days of that month. Example: on 10 Nov, the columns
    are Aug, Sep, Oct and Nov, and Nov counts 1 Nov to 10 Nov.
  - The colour of a cell shows the change from the column before: the data orange for more, wine for less, stronger
    for a larger change. A cell of the first column, or without change, is grey. A column without a score of the
    group shows "–". The score of a group is the average of the points of its metrics on a day, as a percentage. A
    group without a score in these weeks or months has no row. With a group selected, or with only one group, the
    table is by metric: "Score by metric", with one row for each metric. The score of a metric is its points as a
    percentage. "This week" and "this month" are the week and the month of the end of the period.
- "Weekday averages": the average score on each weekday. For the score of all metrics, with 2 or more groups, each bar
  stacks the part of each group, in one tone of the data orange for each group. The part of a group on a day is the
  sum of the points of its metrics, divided by the number of metrics that count on that day. So the parts of a weekday
  add up to its average. The legend names the groups.
- "Days": month calendars with the score of each day, read-only. Today has no score until a metric has a value on
  today. The card shows the month of the end of the period, and its arrows show the other months.
- The group filter also applies to the score. With a group selected, the score bars and the Score screen show the
  score of the metrics of that group only, and the title shows the group, for example "Score · Habits".

### Charts

The charts of the metric detail and of the Score screen:

| Kind | Key numbers | Charts | Days |
|---|---|---|---|
| check | checked days, rate, current streak, longest streak (goal `no`: "without x") | check rate, strength, weekday pattern, streak lengths | month calendar |
| count | total, per day, best day, days recorded | totals, running total, weekday averages, distribution | month calendar |
| number | latest, change, lowest, highest, average, days recorded | averages and range, values, distribution | month calendar |
| score | per day, change, best day, best weekday | average per day, strength, score by group (a Week and Month switch), weekday averages | month calendar |

The key number of one day has its date in the small line, next to the name. Example: "100.0%", and "best day · 27 Aug"
under it. So a narrow tile does not cut the date.

The streaks and the strength of a check metric follow its goal. They count the days that reach the goal: the days with
`x` for the goal `yes`, and the days without `x` for the goal `no`. Example: Coffee with the goal `no` shows "current
streak without x: 5 days" after 5 days without coffee. A streak of the goal `no` starts at the first value of the
`Log` tab at the earliest, as the score. The checked days, the rate and the weekday pattern always count the days with
`x`: for the goal `no`, lower is better.

## Out of scope

- More users, sharing, accounts or a backend.
- Other storage than one Google Sheet.
- Reminders and notifications.
- New metric kinds.
- Apps for Android or iOS. The installed web app stays.
- A change of the sheet format, unless a screen needs it. A new format must stay easy to read and change by hand.
