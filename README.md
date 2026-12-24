<img src="docs/images/logo.png" alt="Trackula logo" width="400">

# Trackula

You want to drink more water, read each day and lose some weight. After some weeks, you do not know if you
are nearer to these goals. In Trackula, you record a few values each day. The app compares them with your
goals, and gives each day a **score** from 0 to 100%.

- **One tap records a value.** There is no Save button, and each change has an Undo.
- **Your data is yours.** All values stay in one Google Sheet that you own. You can read and change it by hand.
- **It shows if you improve.** Charts show each metric and the score, by day, week and month.
- **It is for one person.** There are no other users and no sharing.

Each thing that you track is a metric. A metric has one of three kinds, and a goal:

| Kind | You record | Example | Example of a goal |
|---|---|---|---|
| **Check** | That it occurred | Meditate | `yes` |
| **Count** | An amount of the day | Water, in glasses | `at least 8` |
| **Number** | A measurement | Weight, in kg | `at most 80` |

A goal can also be `no`, for a thing that you want to stop, or a range, such as `between 7 and 9`.

## How it does it

```mermaid
flowchart LR
    A["You<br/>one tap"] --> B["App<br/>in your browser"]
    B <--> C["Your Google Sheet<br/>one row for each day"]
    C <--> D["You<br/>changes by hand"]
    B --> E["Score and charts"]
```

1. **You record a value.** The app writes it to your sheet at once.
2. **The goal gives points.** Each metric gets 0 to 1 point on a day. For example, 4 glasses of water with the
   goal `at least 8` give 0.5 points.
3. **The points give the score.** The score of a day is the average of its points, as a percentage.
4. **The app has no server.** Your browser reads and writes the sheet directly, with your Google account.

## Use the app

The app opens on today, with one tile for each metric. Tap a tile to check it or to add to its count, and
move the ruler to set a number. If you make a mistake, tap Undo, or double-tap a count to subtract.

<p align="center">
  <img src="docs/images/today.png" width="150" alt="The Today screen in the morning: rulers for Weight and Waist, and empty tiles">
  <img src="docs/images/today-recorded.png" width="150" alt="The Today screen later: full tiles for the recorded metrics, and a message with an Undo button">
</p>

Did you forget a day? The Days screen shows the last days of all metrics, with the score of each day on top.
Tap a cell to change its value. Select a group to see only its metrics, or change to calendars to see a month.

<p align="center">
  <img src="docs/images/days.png" width="150" alt="A table with one row for each metric and one column for each of the last 5 days">
  <img src="docs/images/days-edit.png" width="150" alt="The ruler to change the weight of a day, open below its row">
  <img src="docs/images/days-group.png" width="150" alt="The table with only the metrics of the group Activities, and their score">
  <img src="docs/images/calendars.png" width="150" alt="The score of each day as bars, and a month calendar for Weight">
</p>

Tap the name of a metric to see its history. You select the period, from one week to all days. The charts
follow the kind: a trend for a number, totals for a count, streaks for a check.

<p align="center">
  <img src="docs/images/number.png" width="150" alt="Weight: the period, and key numbers such as the latest value and the change">
  <img src="docs/images/number-charts.png" width="150" alt="Weight: the range of each week, and a line of all values">
  <img src="docs/images/count.png" width="150" alt="Water: the total of each week, and the running total">
  <img src="docs/images/check.png" width="150" alt="Meditate: the streak lengths, and a month calendar of the checked days">
</p>

The Score screen puts all metrics together. It shows if you improve, which group of metrics goes up or down,
and which weekdays are difficult.

<p align="center">
  <img src="docs/images/score.png" width="150" alt="The score of a period: average per day, change, best day and best weekday">
  <img src="docs/images/score-groups.png" width="150" alt="A table with the score of each group in the last 5 weeks">
  <img src="docs/images/score-weekdays.png" width="150" alt="The average score of each weekday, with one tone for each group">
  <img src="docs/images/score-days.png" width="150" alt="A month calendar with the score of each day">
</p>

To change what you track, tap the button with the sliders at the top. Add a metric, move it or delete it. Its
form sets the name, the icon, the group, the kind and the goal, and shows how many points a value gives.

<p align="center">
  <img src="docs/images/metrics.png" width="150" alt="The list of metrics, with arrows to move them and a button to add one">
  <img src="docs/images/metric-form.png" width="150" alt="The form of the metric Water: its name, and emojis for the icon">
  <img src="docs/images/metric-kind.png" width="150" alt="The form: the group, and the kind and unit">
  <img src="docs/images/metric-goal.png" width="150" alt="The form: the goal at least 8, and the points for 8, 4 and 0 glasses">
</p>

To install the app, use your browser: **Install app** in Chrome's menu, or **Share**, then **Add to Home
Screen** in Safari on an iPhone or iPad. The installed app opens without a network, but it needs one to read
and write your sheet.

The pictures show sample data.

## Set up your sheet

You do not make the tables by hand. The app adds them to a sheet that you choose.

### What you need

- **A Google account**, and an empty Google Sheet in its Drive.
- **A copy of the app.** To run or publish your own, see [Development](docs/development.md).
- **A recent browser**: Chrome or Edge 111, Firefox 114, Safari 16.4 or later.

### Steps

1. **Sign in.** Open the app and tap **Sign in with Google**. The access lasts 1 hour. Then the app asks you to
   sign in again.
2. **Choose your sheet.** The app adds two tabs, `Metrics` and `Log`. It does not change your other tabs.
3. **Add your metrics.** For each one, give a name, an icon, a kind and a goal. The unit and the group are
   optional.
4. **Record your first values** on the Today screen.

### Change the sheet by hand

The `Log` tab has one row for each day and one column for each metric:

| date | weight | meditate | water |
|---|---|---|---|
| 2026-09-29 | 79.8 | | 8 |
| 2026-09-30 | 80.4 | x | 5 |

You can change any value there. Tap the reload button in the app to see the change. If the app cannot read a
row, it tells you which one and why. All the rules: [data-model.md](docs/data-model.md).
