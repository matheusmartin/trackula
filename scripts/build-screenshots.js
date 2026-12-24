// Makes the pictures of README.md in docs/images/ from the app itself, on a
// Vite development server.
//
//   npm run build:screenshots                  every picture
//   npm run build:screenshots -- today score   only these (the names in STILLS)
//
// The app runs with the fake platform of the UI tests: no Google sign-in, the
// sample metrics of SampleStore and a fixed day. So a picture never shows the
// data of a person, and it changes only when the app changes.
//
// To add a picture: add an entry to STILLS, run the script with its name, and
// show the file in README.md. The logo (logo.png) comes from
// scripts/build-icons.js.
//
// Exit codes: 0 = done, 1 = a picture failed, or README.md and docs/images/ do
// not match.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { createServer } from 'vite';

/** @import { Browser, Page } from 'playwright' */

/**
 * The window of a phone, in CSS pixels. With the scale of 2 and the border, a
 * picture has 724 x 1324 pixels.
 */
const SIZE = { width: 360, height: 660 };
const SCALE = 2;
const BORDER = { width: 2, colour: '#c9cacc' };

/**
 * Today in the pictures: year, month, day. Late in a month, so that the
 * calendars have values.
 */
const TODAY = [2026, 10, 29];

/**
 * The time for the app to load the sample data, and for an animation to end, in
 * milliseconds.
 */
const SETTLE = 700;

/**
 * The distance from the top of the window to a heading below the app bar, in
 * CSS pixels.
 */
const HEADING_TOP = 84;

/** The longest wait for an element, in milliseconds. */
const TIMEOUT = 10000;

const PORT = 5319;
const WORKERS = 4;

const root = resolve(import.meta.dirname, '..');
const out = join(root, 'docs/images');

/**
 * A screen of the app: its address, and what to do there before the picture.
 * @typedef {{ hash: string, act?: (page: Page) => Promise<unknown> }} Still
 */

/**
 * One picture each.
 * @type {Record<string, Still>}
 */
const STILLS = {
  today: { hash: '#/today' },
  'today-recorded': { hash: '#/today', act: recordToday },
  days: { hash: '#/days' },
  'days-edit': {
    hash: '#/days',
    act: (page) =>
      page
        .getByRole('button', { name: /^Weight/ })
        .last()
        .tap(),
  },
  'days-group': {
    hash: '#/days',
    act: (page) => page.getByRole('button', { name: 'Activities' }).tap(),
  },
  calendars: {
    hash: '#/days',
    act: (page) => page.getByRole('button', { name: 'Calendars' }).tap(),
  },
  number: { hash: '#/metric/weight' },
  'number-charts': {
    hash: '#/metric/weight',
    act: (page) => scrollTo(page, 'Averages and range'),
  },
  count: { hash: '#/metric/water', act: (page) => scrollTo(page, 'Totals') },
  check: {
    hash: '#/metric/meditate',
    act: (page) => scrollTo(page, 'Streak lengths'),
  },
  score: { hash: '#/score' },
  'score-groups': {
    hash: '#/score',
    act: (page) => scrollTo(page, 'Score by group'),
  },
  'score-weekdays': {
    hash: '#/score',
    act: (page) => scrollTo(page, 'Weekday averages'),
  },
  'score-days': { hash: '#/score', act: (page) => scrollTo(page, 'Days') },
  metrics: { hash: '#/metrics' },
  'metric-form': { hash: '#/metrics/edit/water' },
  'metric-kind': {
    hash: '#/metrics/edit/water',
    act: (page) => scrollTo(page, 'Group'),
  },
  'metric-goal': {
    hash: '#/metrics/edit/water',
    act: (page) => scrollTo(page, 'Goal'),
  },
};

/**
 * Scrolls the page until the heading `text` is just below the app bar.
 * @param {Page} page
 * @param {string} text
 * @returns {Promise<void>}
 */
async function scrollTo(page, text) {
  const heading = page
    .getByRole('heading', { name: text, exact: true })
    .first();
  await heading.evaluate((element, top) => {
    element.style.scrollMarginTop = `${top}px`;
    element.scrollIntoView();
  }, HEADING_TOP);
}

/**
 * Records some values on the Today screen, as a person does during the day.
 * @param {Page} page
 * @returns {Promise<void>}
 */
async function recordToday(page) {
  for (const name of ['Morning teeth', 'Morning shower', 'Read']) {
    await page.getByRole('checkbox', { name }).tap();
    await page.waitForTimeout(SETTLE);
  }
  for (const [name, taps] of /** @type {const} */ ([
    ['Water', 8],
    ['Walk', 2],
  ])) {
    for (let i = 0; i < taps; i++) {
      // The name of a count tile starts with its value: "3 Water".
      await page
        .getByRole('button', { name: new RegExp(`^\\d+ ${name}$`) })
        .tap();
      // A faster second tap is a double tap: it subtracts.
      await page.waitForTimeout(SETTLE);
    }
  }
}

/**
 * Gives the app the fake platform in place of the browser platform. The app
 * itself does not change.
 * @returns {import('vite').Plugin}
 */
function fakePlatform() {
  const id = '\0fake-platform';
  return {
    name: 'trackula-fake-platform',
    enforce: 'pre',
    resolveId: (source) => (source === './browser_platform.js' ? id : null),
    load: (loaded) =>
      loaded === id
        ? `import { Day } from '/src/model/day.js';
           import { FakePlatform, FakeSession } from '/src/app/testing/fake_platform.js';
           export const browserPlatform = new FakePlatform({ savedSpreadsheetId: 'sheet-1', hash: location.hash });
           browserPlatform.todayValue = Day.of(${TODAY.join(', ')});
           browserPlatform.session = new FakeSession(browserPlatform.todayValue);`
        : null,
  };
}

/**
 * Makes the picture `name` in docs/images/.
 * @param {Browser} browser
 * @param {string} app The address of the development server.
 * @param {string} name
 * @returns {Promise<void>}
 */
async function takeStill(browser, app, name) {
  const { hash, act } = STILLS[name];
  const context = await browser.newContext({
    viewport: SIZE,
    deviceScaleFactor: SCALE,
    hasTouch: true,
    isMobile: true,
    colorScheme: 'light',
  });
  try {
    context.setDefaultTimeout(TIMEOUT);
    const page = await context.newPage();
    await page.goto(`${app}${hash}`);
    await page.getByRole('button', { name: 'Sign in with Google' }).tap();
    await page.locator('#splash').waitFor({ state: 'detached' });
    await page.waitForTimeout(SETTLE);
    if (act) {
      await act(page);
      await page.waitForTimeout(SETTLE);
    }
    const { width, colour } = BORDER;
    await sharp(await page.screenshot())
      .removeAlpha()
      .extend({
        top: width,
        bottom: width,
        left: width,
        right: width,
        background: colour,
      })
      .png({ palette: true, colours: 256, dither: 0 })
      .toFile(join(out, `${name}.png`));
  } finally {
    await context.close();
  }
}

/**
 * The differences between the pictures that README.md shows and the files in
 * docs/images/.
 * @returns {string[]} One line for each problem.
 */
function readmeProblems() {
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  const shown = new Set(
    [...readme.matchAll(/docs\/images\/([\w.-]+)/g)].map((match) => match[1]),
  );
  const files = new Set(readdirSync(out));
  return [
    ...[...shown]
      .filter((f) => !files.has(f))
      .map((f) => `README.md shows ${f}, but docs/images/ does not have it`),
    ...[...files]
      .filter((f) => !shown.has(f))
      .map((f) => `docs/images/${f} is not in README.md: show it or delete it`),
  ];
}

const all = Object.keys(STILLS);
const asked = process.argv.slice(2);
const unknown = asked.filter((name) => !all.includes(name));
if (unknown.length > 0) {
  console.error(
    `build-screenshots: no picture ${unknown.join(', ')}. Names: ${all.join(', ')}`,
  );
  process.exit(1);
}

const server = await createServer({
  root,
  logLevel: 'silent',
  plugins: [fakePlatform()],
  server: { port: PORT, host: '127.0.0.1' },
});
await server.listen();
const app = server.resolvedUrls?.local[0] ?? '';
const browser = await chromium.launch();
const queue = asked.length > 0 ? asked : all;
let failed = false;

/** Makes pictures until the queue is empty. */
async function work() {
  for (let name = queue.shift(); name != null; name = queue.shift()) {
    try {
      await takeStill(browser, app, name);
      console.log(`${name}: done`);
    } catch (error) {
      failed = true;
      console.log(
        `${name}: FAILED, ${error instanceof Error ? error.message : error}`,
      );
    }
  }
}
await Promise.all(Array.from({ length: WORKERS }, work));
await browser.close();
await server.close();

const problems = readmeProblems();
for (const problem of problems) {
  console.log(problem);
}
process.exit(failed || problems.length > 0 ? 1 : 0);
