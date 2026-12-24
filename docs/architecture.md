# Architecture

This file gives the technology of the app, its layers, its project structure and the conventions of the code.
`docs/product.md` gives the behavior, `docs/design.md` the look and `docs/data-model.md` the sheet format.
`docs/development.md` gives the commands, the configuration and the deploy, and `CLAUDE.md` the rules for a change.

## Stack

- **Language: JavaScript** (ES2022 modules). JSDoc comments give the types, and TypeScript checks them
  (`npm run typecheck`, with `checkJs` and `strict`). The only TypeScript file is `src/globals.d.ts`: it declares the
  build values.
- **UI: Preact 10** with JSX and hooks: function components. No other UI library. The app uses normal HTML elements,
  so the browser gives text selection, find in page, tooltips, the keyboard and screen readers.
- **Styles: plain CSS.** No CSS framework. `src/app/base.css` gives the base look of the HTML elements, in the cascade
  layer `base`: a rule of the app replaces a base rule without a more specific selector. `src/app/theme.css` has the
  tokens, the type classes and the progress circle. Each component has its own CSS file next to it.
- **Icons: Material Symbols**, in a font that the app serves itself: `src/app/symbols.woff2` (0.33 MB), outlined,
  weight 400. It has only the glyphs of the list in `design/symbols/make.py`. To add an icon, add its name to that list
  and run the script.
- **Text font: Roboto** from `@fontsource/roboto`, served by the app: the weights 400, 500 and 700, with the subsets
  `latin` and `latin-ext` (`src/app/roboto.css`).
- **Emojis: the font of the device.** The app downloads no emoji font. The emoji picker of the metric form gets its
  list (`src/app/components/emoji.txt`, from `design/emoji/make.py`) with a dynamic import, only when it opens.
- **Scroll: the page of the browser.** The app bar stays at the top and the navigation bar at the bottom
  (`position: sticky`).
- **Charts: SVG.** Each bar, dot and day has a `<title>`, so the browser shows a tooltip.
- **Build: Vite.** **Tests: Vitest**: Node.js for `model`, `sheets` and `services`, and happy-dom with Testing Library
  for `app` (the projects `logic` and `ui` in `vite.config.js`). **Checks: ESLint, Prettier and the type check.**
- **Install and offline: `vite-plugin-pwa`.** See [Service worker](#service-worker).
- **Icons and pictures of `README.md`: Playwright and sharp**, only in `scripts/`. The app and the tests do not
  use them.
- **Hosting: static files.** The deploy (`.github/workflows/deploy.yml`) adds the Content Security Policy to
  `index.html`. It lets the page load code and data only from Google sign-in, the Google Picker and the Sheets API. The
  development server and a local build do not have it. If you add a script, a font or an API from another origin, add
  the origin to the policy in `deploy.yml`.

## Layers

All code is in `src/`, with one folder for each layer. A layer uses only the layers above it in this list. ESLint
checks this (`no-restricted-imports` in `eslint.config.js`).

| Layer | Can use | Has |
|---|---|---|
| `src/model/` | nothing: no package, no browser API | The data model, the parsing and the checks of the sheet, the write plans, the score, the statistics, the formats and the routes. |
| `src/sheets/` | `model`, `fetch` | The `Store` class. `SheetsStore` and `SheetsClient` call the Sheets REST API. |
| `src/services/` | `model`, `sheets`, browser APIs | The build values (`Config`), Google sign-in (`Session`, `AccessToken`), the Google Picker, browser storage (`Prefs`), the browser history (`History`), today's date, the count input and the double tap logic. |
| `src/app/` | all layers above, Preact | The UI. It gets the browser parts through `Platform`, so the UI tests can use a fake. |

Put logic in `src/model/` when you can: there, a test needs no browser.

## Project structure

- `src/model/`. Examples: `Metric.js` (the metric kinds and goals), `Parse.js` (the tabs), `LogEntry.js` and
  `MetricsWrite.js` (the write plans), `CountQueue.js` (the count taps that wait for a write), `Score.js` and
  `ScoreStats.js` (the day score and its statistics), `Stats.js` (the numbers of a metric), `Zoom.js` (the periods and
  the bars over time), `DayBars.js` (the bars of the day strip), `CellFill.js` (the fill of a day cell), `Format.js`
  (the text of the numbers and the dates), `Route.js` (the screens and their addresses), `MainView.js` (the views of
  the navigation and the layouts of the Days view), `Emoji.js` (the list of the emoji picker).
- `src/sheets/`: `Store.js`, `SheetsStore.js`, `SheetsClient.js`. `testing/FakeSheets.js`: an in-memory sheet for the
  tests of `SheetsStore`. `testing/SampleStore.js`: a store with sample metrics and 120 days of sample values in
  memory, for the UI tests.
- `src/services/`: one file for each service.
- `src/app/`: `main.jsx` starts the app. `App.jsx` shows the sign-in page, then the setup page, then the main page.
  `Navigation.js` keeps the screen and the address of the browser tab the same. `Platform.js` describes the browser
  parts, `BrowserPlatform.js` is the browser version and `testing/FakePlatform.js` the fake.
  - `pages/`: `MainPage.jsx` shows the screen of the address: the views of the navigation, `MetricDetail.jsx`,
    `ScorePage.jsx` and `MetricsPage.jsx` with `MetricList.jsx` and `MetricForm.jsx`. `SheetData.js` (`useSheetData`)
    loads the sheet and does the writes for it. `SignInPage.jsx` and `SetupPage.jsx`.
  - `components/`: the shared components (see "Components" in `docs/design.md`) and the charts.
  - `base.css`, `theme.css`, `roboto.css`, `symbols.woff2`.
- `index.html`: the page, with a start screen while the browser loads the app. `public/`: the icons, and the script that
  the page loads as it is (`splash.js`).
- `design/`: the scripts that make the icon font and the emoji list, and the logo files. `logo/word.svg` is the word
  "Trackula" as a shape.
- `scripts/build-icons.js`: makes the icons in `public/` and the logo files from `public/logo.svg`.
- `scripts/build-screenshots.js`: makes the pictures of `README.md` in `docs/images/`. It runs the app with
  `FakePlatform`.
- `package.json` and `package-lock.json`: the packages, with exact versions. `vite.config.js`: the build, the
  development server, the service worker and the test settings. `eslint.config.js`, `.prettierrc.json` and
  `tsconfig.json`: the checks.

## Data flow

- A load reads the two tabs (`Store.load`) and parses them (`parseMetrics`, `parseLog`). The result is a `Snapshot`:
  the metrics, the log and the warnings.
- The screens calculate the scores from the snapshot and the count taps that wait for a write (`pointsByMetric` and
  `dayScores` in `Score.js`). The sheet does not keep them.
- A write starts as a plan of the model, for example `planValue` or `planSaveMetric`. The store reads the data again,
  makes the write from the plan and the latest rows, sends it, then loads again (`Store.change`,
  `Store.changeMetrics`). So manual edits in the sheet do not break a write.
- `useSheetData` writes one change at a time. An input that comes while a write runs waits for the next write. See
  "Write model" in `docs/product.md`.
- The reload button of the app bar adds 1 to `reloads` in the App. `useSheetData` loads the sheet again at each new
  number.

## Service worker

- `vite-plugin-pwa` makes the manifest, `dist/sw.js` and `dist/registerSW.js` in the production build. See
  `installableApp` in `vite.config.js`. The development server has no service worker, so it always gives new files.
- The service worker keeps all files of its build. It gives the code, style, font and image files from the kept files.
- The page itself (`index.html`) always comes from the network, so a new deploy shows at the next open. Without a
  network, the service worker gives the kept page. Google sign-in, the Picker and the Sheets API do not go through it.
- A new service worker waits until all windows of the app close. So an open app and an offline open always use the files
  of one build.
- `src/services/OldCaches.js` deletes the files of the first service worker of the app, which was in `web/sw.js` until
  December 2026.

## Code conventions

- Use `null` for "no value", not `undefined`.
- `Day` (`src/model/Day.js`): there is one object for each date, from `Day.of`, `Day.tryParse` or the other static
  functions, never from `new`. So `===` compares days, and a day can be a `Map` key. Compare with `isBefore` and
  `isAfter`, not with `<`.
- A class with methods, getters or default values is frozen (`Object.freeze`). Other records are a JSDoc `@typedef` of
  a plain object, made with `{ row, date, … }`. Tests compare them with `toEqual`.
- A constructor with default values, or with more than 3 fields, takes one object: `new NumberMetric({ id, name, icon,
  goal, isCount: true })`. `copy(changes)` gives a copy with other values.
- A union of classes is a `@typedef`. Example: `Metric` is `CheckMetric | NumberMetric`. The code checks the type with
  `instanceof`, and TypeScript then knows the class.
- An enumeration is a class with one static instance for each value and `entries`, as `MainView`, or a frozen object
  of texts, as `Screen` in `Route.js`.
- A `Map` key of two values is a text. Example: `metricDayKey(metricId, day)`, and `parseMetricDay(key)` gives the two
  values back.
- An error that code catches by its type is a subclass of `Error`. Example: `InvalidMetricException`.
- Text for the user comes from `Format.js`, never from `toString()` of a number. A day alone uses `dayText(day,
  today)`, or `useDayText()` of `DayText.js` in a component without `today`: the App gives today in `TodayContext`.

## History

The app was a Dart app with Jaspr (last version: commit `0902f54`), then a Kotlin Multiplatform app with Compose
(last version: commit `2da8d89`, folder `kmp/`). The notes of the two ports were `docs/kotlin-port.md` and
`docs/js-port.md`: the last commit with them is `5cc3655`. In November 2026, a consolidation in 6 phases made the
product, the look, the code and the docs agree (pull requests 28 and later).
