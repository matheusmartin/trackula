# Development

This file tells how to run, configure, check and deploy the app. For what the app does, see the
[README](../README.md).

The other files:

- [product.md](product.md): the behavior of the app, its screens and its words.
- [design.md](design.md): the look: color roles, type, space, layout, components and number formats.
- [data-model.md](data-model.md): the sheet format, the goals and the score rules.
- [architecture.md](architecture.md): the technology, the layers, the project structure and the code conventions.
- [CLAUDE.md](../CLAUDE.md): the rules for a change.

## Start

You need Node.js 22 or later, with npm. Run all commands in the root folder.

1. Install the packages:

   ```bash
   npm ci
   ```

2. Set the build values: see [Configuration](#configuration).
3. Run the development server. It serves the app on `http://localhost:8080/`:

   ```bash
   npm run dev
   ```

## Configuration

The app needs a Google OAuth client ID and a Picker API key. They are build values, not values in the code.

- These values are public in the built app. Git ignores them only to keep them out of the repository. Never add the
  OAuth client secret.
- Vite reads them when it builds the app or runs the development server: from the environment variables
  `GOOGLE_CLIENT_ID` and `GOOGLE_API_KEY`, else from `config.env`. See `buildValue` in `vite.config.js`.
- On your computer: copy `config.example.env` to `config.env`, and set the two values. Git ignores `config.env`.
- On GitHub Actions: see [Deploy](#deploy).
- If a value is missing, the app shows a message and does not start the sign-in.

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Development server |
| `npm run check` | All the checks of CI: ESLint, Prettier, the type check, the tests and the build |
| `npm run lint` | Only ESLint and Prettier |
| `npm run typecheck` | Only the type check |
| `npm test` | Only the tests |
| `npm run test:watch` | The tests again after each change of the code |
| `npm run format` | Correct the format |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the production build |
| `npm run build:icons` | Make the app icons, the favicon and the logo of the README from `public/logo.svg` |
| `npm run build:screenshots` | Make the pictures of the README in `docs/images/`. For some of them: `npm run build:screenshots -- today score` |

`design/symbols/make.py` makes the icon font again, and `design/emoji/make.py` the emoji list.

Before you push, run `npm run check`. `.github/workflows/ci.yml` runs it on each pull request and on each push to
`main`.

## Test the service worker

The development server has no service worker. Build the app and serve the build:

```bash
npm run build
npm run preview
```

Open the app one time, then stop the server and load the page again: the app opens without a network. Google sign-in, the
Picker and the Sheets API need a network: without one, the app shows their errors. See
[Service worker](architecture.md#service-worker).

## Update the README's pictures

The pictures are in `docs/images/`. `npm run build:icons` makes the logo. `scripts/build-screenshots.js` makes the others
from the app, with the sample data of the
UI tests (`SampleStore`) and a fixed day, so it needs no Google account and no build values. Make new pictures when a
screen in them changes. Example, after a change to the Today screen:

```bash
npm run build:screenshots -- today today-recorded
```

To add a picture, add an entry to `STILLS` in the script. [CLAUDE.md](../CLAUDE.md) has the rules for the README and
its pictures.

The scripts for the pictures and for the icons use Playwright's Chromium. `npm ci` installs Playwright, but not the
browser. If a script finds no Chromium, run:

```bash
npx playwright install chromium
```

## Deploy

`.github/workflows/deploy.yml` runs the checks, builds the app, adds the Content Security Policy, and publishes the app
to GitHub Pages. It runs on each push to `main`, and on demand from the Actions tab.

Set it up one time in the repository:

1. Settings → Pages: set Source to **GitHub Actions**.
2. Settings → Secrets and variables → Actions → Secrets: add `GOOGLE_CLIENT_ID` and `GOOGLE_API_KEY`. The deploy fails
   if they are not set.
