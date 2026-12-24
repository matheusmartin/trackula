# Trackula: repository rules

Trackula is a web app that tracks daily habits and body measurements. `README.md` tells what it does.

- `docs/development.md` gives the commands, the configuration and the deploy.
- `docs/product.md` gives the behaviour of the app and its words.
- `docs/design.md` gives the look: the colour roles, the tokens, the layout, the components and the number formats.
- `docs/data-model.md` gives the sheet format and the score rules.
- `docs/architecture.md` gives the technology, the layers, the project structure and the code conventions.

## The same pattern as Ghostreader

The repository `matheusmartin/ghostreader` is organised in the same way. Keep it so:

- **The documentation:** the logo, the sections and the pictures of the README, `docs/development.md` for the developer
  detail, `docs/architecture.md` for the code, one more file in `docs/` for each other subject, and the pictures in
  `docs/images/`. This file has the same sections in both.
- **The code:** Preact, a strict type check, a `Platform` with a fake for the UI tests, and four layers: `model`,
  `data`, `services` and `app`. `src/app/` has `pages/`, `components/` and `charts/`, one CSS file for each component,
  and `tokens.css`, `themes.css` and `base.css`.
- **The tools:** the names of the npm scripts, the versions of the packages, the rules of ESLint and Prettier, the tests
  next to the code, `ci.yml`, and `deploy.yml` with the Content Security Policy.
- **The text:** British spelling and Simplified Technical English.

These differences are on purpose:

- Only the README of Ghostreader has a section "How it does it".
- Ghostreader has `src/app/screens/`, one component for each type of screen in a book.
- Each app has its own files in `docs/` for its subjects, and its own scripts for its content.

If you change this pattern here, make the same change in Ghostreader if the session has that repository. If not, say in your
last message that Ghostreader needs it.

## Keep the documentation true

A change is not finished until the documentation agrees with it. Update the documentation in the same commit as the
change, without being asked. Before you finish, go through this table:

| You changed | Update |
|---|---|
| Something that the user sees or does: a screen, a gesture, a chart, the setup | `README.md` and its pictures (below) |
| The behaviour of a screen, or a text for the user | `docs/product.md`, with the words of its list |
| A command, a requirement, the configuration, the build or the deploy | `docs/development.md` |
| The sheet format (tabs, columns, values), a goal or a score rule | `docs/data-model.md`; the tables and the steps in `README.md` |
| A colour, a token, a layout or a shared component | `docs/design.md`. If the code does not follow a rule of it yet, add the rule to "Open items" there |
| A file of the project structure, a layer, a package or a convention | `docs/architecture.md` |
| The icon (`public/logo.svg`) or the logo | the icon files and the logo of `README.md`, with `npm run build:icons` |

Check each statement against the code. Remove what is no longer true; do not only add. In your last message, say which
documents and pictures you changed, or that none needed a change.

## README.md

It is for a person who wants to use the app, not for a developer. Keep these sections, in this order:

1. **Logo, title, then what the app does.** The logo is `docs/images/logo.png`, 120 pixels high, above the title. After
   the title, start directly with the text: no introduction, heading, other picture or table of contents before it. Do
   not link to the deployed app or mention it in the README.
2. **Use the app**: mostly screenshots. No tables, labels or subheadings: a short paragraph, two to four lines, then its
   pictures in a centred `<p>`, each with `width="150"`. Put two or four pictures in a `<p>`, never more: a phone then
   shows two in a row, and a computer four. Every picture is 724 × 1324 pixels. The paragraph leads the reader from one
   part to the next. Do not describe each picture.
3. **Set up your sheet**: what the user needs, the steps, and how to change the sheet by hand.

Developer detail goes in `docs/development.md`, never in the README. Write in short, simple sentences.

## Pictures

The pictures of the README are in `docs/images/`. `scripts/build-screenshots.js` makes all of them from the app, except
the logo. Never make or edit one by hand.

- **A screen in a picture looks different now**: make that picture again. Example:
  `npm run build:screenshots -- today score`. A change to a token or a shared part (the app bar, the navigation, the day
  cell) can change many pictures: then make all of them, `npm run build:screenshots`.
- **A new feature that the user sees**: add an entry to `STILLS` in the script, make the picture, and show it in "Use the
  app".
- **A feature that is gone**: delete its entry, its picture and its place in the README.
- **Still pictures only**: no GIF or other moving picture. Describe a gesture in the text.
- **Sample data only**: the pictures come from `SampleStore` and a fixed day. Never use the sheet of a person. If the
  sample data changes, make all the pictures again.
- **The logo**: `npm run build:icons` makes it from the drawing of the app icon. Its word must be readable on the light and the dark pages of GitHub.

Look at every new picture before you commit it. Check that it shows what its paragraph and its `alt` text say, and that
no animation is half done. Commit only the pictures that needed a change. The script also reports pictures that the
README does not show, and pictures that are missing.

## Standards

No tool checks all of these rules. Before you finish, read your diff against "Standards", "Accessibility and speed" and
"Commits", and correct what does not agree. In your last message, name each rule that you could not follow.

- Follow *Clean Code* by Robert C. Martin.
- Follow the style guides of Google: the
  [TypeScript guide](https://github.com/google/styleguide/blob/gh-pages/tsguide.md), then the
  [JavaScript guide](https://github.com/google/styleguide/blob/gh-pages/jsguide.md) where the first has no rule. Where
  this file says something different, this file wins. Example: Google recommends `.ts` files, but these apps have none.
- Prettier gives the format: the maximum line length is 120, with single quotes. See `.prettierrc.json`. Run
  `npm run format`; do not format by hand. Google's limit is 80, but 120 stays until a
  separate change sets the limit for all files.
- Write all JSDoc, comments and commit messages in ASD-STE100 Simplified Technical English, as in `README.md`.
  - The JSDoc of a boolean starts with "True if", "True while" or a similar phrase, not with "Whether".
    Example: "True if the window shows the newest bar."
  - A JSDoc can have more than one short sentence before its first blank line, as STE text does.
- Use British spelling in the text for the user, the documentation, the comments and the names in the code. The words of
  CSS, HTML and the browser keep their own spelling. Examples: `style={{ color: colour }}`, `align="center"`.
- A new file in `src/` has a name in `snake_case`, as Google asks. Example: `cell_fill.js`. The older files are in
  PascalCase, as in `CellFill.js`: keep their names until a separate change renames all of them. A test or a CSS file
  has the name of its component, also when that name is in PascalCase.
- Do not use default exports in `src/`.
- Each exported function, class and component has a JSDoc with the types of its parameters and of its return value. A
  private function has the types that TypeScript cannot find itself. TypeScript checks them (`npm run typecheck`). Do
  not write `.ts` files.
- `npm run check` must pass: ESLint, Prettier, the type check, the tests and the build.
- Text for the user never uses `toString()` of a number when the format matters. Use the functions in `Format.js`.
  Example: `formatNumber(3)` gives "3".
- Use `null` for "no value", not `undefined`. Only an optional field, prop or parameter that is missing is `undefined`.

## Accessibility and speed

- Follow WCAG 2.2, level AA. For each screen that you change:
  - The accessible name of a control contains its visible text. Example: a button that shows "1W" cannot have only the
    name "1 week", because a person who uses voice control says what they see.
  - Text has a contrast of 4.5:1 or more, and large text, the border of a control and a chart mark 3:1 or more.
  - A touch target is 24 × 24 CSS pixels or more, or has that much space around it.
  - Each action works with the keyboard, and nothing hides the element that has the focus.
- Keep the limits of the Core Web Vitals: the main content shows in 2.5 s or less, the app reacts in 200 ms or less, and
  the layout shift is 0.1 or less. Give each image a size, load large data only when a screen needs it, and compare the
  sizes that `npm run build` prints before you add a package.
- If a screen that you change breaks one of these rules already, correct it in the same change, or say it in your last
  message.

## Dependencies between layers

ESLint checks these rules (`no-restricted-imports` in `eslint.config.js`).

- `src/model/` uses no other layer, no package and no browser API. You can test it in Node.js. Put logic here when you
  can.
- `src/data/` can use `model` and `fetch`.
- `src/services/` can use `model` and `data`, and the browser APIs.
- `src/app/` can use all the layers above and Preact. It gets the browser parts through `Platform`, so the UI tests
  can use a fake.
- If you add a layer or a package, add it to this list and to `docs/architecture.md`.
- Give each package an exact version in `package.json`, and commit `package-lock.json`.

## UI

- Use Preact function components and hooks. Follow `docs/design.md`: use its colour roles and its tokens (`--space-*`,
  `--radius-*`), not fixed colours or sizes. `base.css` gives the base look of the HTML elements; a component sets
  the rest in its own CSS file.
- Each icon button has a `title` (a tooltip) and an `aria-label`. Each cell, tile and chart mark that has a value has a
  `title`.
- The app works with a mouse, with touch and with the keyboard. The keyboard focus is visible.

## Tests

- The tests of `<Name>.js` are in `<Name>.test.js` in the same folder. Example: `src/model/Zoom.test.js` tests
  `src/model/Zoom.js`. A UI test is in `src/app/` and ends with `.test.jsx`.
- The UI tests use Testing Library (`@testing-library/preact`) and `FakePlatform`. Find elements by their role and their
  name.
- A new service and a new component have tests.
- When you change code that has tests, change or add tests in the same commit.

## Commits

- Use Conventional Commits: `type(scope): summary`. Types: `feat`, `fix`, `refactor`, `test`, `docs`, `style`, `chore`.
  Scopes: `ui`, `data`. Example: `feat(data): require a metric icon and show it in the detail title`.
- Write the summary in lowercase, in the imperative.
- This applies to each commit and to the title of a pull request. Before you push, read the titles with
  `git log --oneline origin/main..` and correct the ones that you have not pushed.
