<img src="design/logo/trackula-logo.png" alt="Trackula logo" width="400">

# Trackula

Trackula is a personal tracker for daily habits and body measurements. Each day, you record a few values: a yes or a
no, a count, or a measurement. Each metric has a goal, and the app shows how near you are to your goals, day by day,
as a score from 0 to 100%. All data stays in one Google Sheet that you own, and you can read and change it by hand.
The app is for one person, on a phone and on a desktop. It has no server.

## What it does

- **Today:** one tile for each metric. A tap records yes or adds a count, and a number tile has a ruler. Each value
  goes to the sheet at once, with an Undo message.
- **Days:** the recent days of all metrics, as a table or as month calendars, to check and change them. The color of
  a day shows its points.
- **Score:** the score of a period: key numbers, the average per day, the strength, the score of each group and the
  score of each weekday.
- **Metric detail:** a tap on a metric name shows its numbers and charts for a period, and a calendar to change any
  day.
- **Metrics:** add, change, move, delete and restore metrics, and fix the rows with problems, without the sheet.
- **Goals:** in words, for example `yes`, `at least 8` or `at most 80 from 83 trend`. A goal gives 0 to 1 point on a
  day, and the score is the average of the points.
- **Groups:** a `group` column groups the metrics. The group chips filter the screens and the score.
- **Install and offline:** you can install the app. It opens without a network, and demo mode works without one.

`docs/product.md` gives the full behavior.

## Documentation

- [docs/product.md](docs/product.md): the behavior of the app, its screens and its words.
- [docs/design.md](docs/design.md): the look: color roles, type, space, layout, components and number formats.
- [docs/data-model.md](docs/data-model.md): the sheet format, the goals and the score rules.
- [docs/architecture.md](docs/architecture.md): the technology, the layers, the project structure and the code
  conventions.
- [CLAUDE.md](CLAUDE.md): the rules for a change.

## Install the app

- On Android (Chrome): menu → "Install app" or "Add to Home screen". On iOS (Safari): Share → "Add to Home Screen". On
  a computer (Chrome or Edge): the install icon in the address bar.
- The app opens without a network: its service worker keeps the last good copy of each app file. A new deploy shows
  at the next open. Google sign-in, the Picker and the Sheets API need a network: without one, the app shows their
  errors.
- To test the service worker, build the app and open it on `127.0.0.1`, not on `localhost`. Example: `npm run build`,
  then `npx vite preview --host 127.0.0.1`.

## Requirements

- Node.js 22 or later, with npm.
- A browser: Chrome or Edge 111, Firefox 114, Safari 16.4 or later.

## Configuration

- The app needs the Google OAuth client ID and the Picker API key. They are build values, not values in the code.
- These values are public in the built app. Git ignores them only to keep them out of the repository. Never add the OAuth client secret.
- Vite reads them when it builds the app or runs the development server: from the environment variables
  `GOOGLE_CLIENT_ID` and `GOOGLE_API_KEY`, else from `config.env`. See `buildValue` in `vite.config.js`.
- Local:
  1. Copy `config.example.env` to `config.env`. Git ignores `config.env`.
  2. Set `GOOGLE_CLIENT_ID` and `GOOGLE_API_KEY`.
- GitHub Actions: set the repository secrets `GOOGLE_CLIENT_ID` and `GOOGLE_API_KEY` in Settings → Secrets and variables → Actions → Secrets. The deploy fails if they are not set.
- If a value is missing, the app shows a message and does not start the sign-in.

## Commands

Run all commands in the root folder.

- Install the packages: `npm ci`.
- Run the development server: `npm run dev`. It serves the app on `http://localhost:8080/`.
- Demo mode: add `?demo` to the URL. Example: `http://localhost:8080/?demo`. Sample data in memory, no Google sign-in, no writes to a sheet. A reload starts again from the sample data. Use it to test the UI.
- Check the code as CI does: `npm run check`. It runs ESLint, Prettier, the type check (`npm run typecheck`), the
  tests (`npm test`) and the build. `.github/workflows/ci.yml` runs it on each pull request and on each push to
  `main`.
- Correct the format: `npm run format`.
- Run the tests while you change the code: `npm run test:watch`.
- Build for production: `npm run build`. The output goes to `dist/`.
- Make the icon font, the emoji list or the logo files again: `design/symbols/make.py`, `design/emoji/make.py`,
  `design/logo/make.py`.
