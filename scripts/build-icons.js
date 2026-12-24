// Makes the icon files and the logo of README.md from one drawing,
// public/logo.svg (the Fang T icon, Blood orange).
//
//   npm run build:icons
//
// The app bar and the sign-in page show public/logo.svg itself. The script
// writes:
//
// - public/favicon.ico: the icon at 32 x 32 (PNG data), for browsers without
//   SVG icons.
// - public/images/icon-192.png and icon-512.png: the icon of the installed app,
//   for public/manifest.webmanifest.
// - public/images/icon-maskable-512.png: the icon on a full square, for the
//   manifest. Android cuts it to its own shape. The T is in the inner 80%
//   circle, so no part of it is cut.
// - public/images/apple-touch-icon.png: the icon on a full square at 180 x 180,
//   for the iOS home screen. iOS rounds the corners.
// - docs/images/logo.png and design/logo/trackula-logo.svg: the icon and the
//   word "Trackula", 1200 x 360, on a transparent background. The word comes
//   from design/logo/word.svg. It is a shape, not text, so the logo is the same
//   on a computer without the font.
// - design/logo/trackula-icon-512.png and trackula-icon-square.svg: the icon,
//   and the icon without round corners.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(import.meta.dirname, '..');
const icon = readFileSync(join(root, 'public/logo.svg'), 'utf8');

/** The icon without its round corners. */
const square = icon.replace(' rx="112"', '');
if (square === icon) {
  throw new Error(
    'public/logo.svg has no round corners (rx="112"): change scripts/build-icons.js.',
  );
}

const word = readFileSync(join(root, 'design/logo/word.svg'), 'utf8');
const logo =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="360" viewBox="0 0 1200 360">' +
  `<g transform="translate(20 20) scale(0.625)">${icon.trim()}</g>${word.trim()}</svg>\n`;

writeFileSync(join(root, 'design/logo/trackula-icon-square.svg'), square);
writeFileSync(join(root, 'design/logo/trackula-logo.svg'), logo);

const browser = await chromium.launch();
const page = await browser.newPage();

/**
 * Writes `svg` as a PNG image with a transparent background.
 * @param {string} svg
 * @param {string} file The path from the root folder.
 * @param {number} width
 * @param {number} [height]
 * @returns {Promise<void>}
 */
async function writePng(svg, file, width, height = width) {
  await page.setViewportSize({ width, height });
  await page.setContent(
    `<style>body { margin: 0 } body > svg { display: block; width: ${width}px; height: ${height}px }</style>${svg}`,
  );
  await page.screenshot({
    path: join(root, file),
    type: 'png',
    omitBackground: true,
  });
  console.log(`${file}: ${width} x ${height}`);
}

await writePng(icon, 'public/favicon.ico', 32);
await writePng(icon, 'public/images/icon-192.png', 192);
await writePng(icon, 'public/images/icon-512.png', 512);
await writePng(square, 'public/images/icon-maskable-512.png', 512);
await writePng(square, 'public/images/apple-touch-icon.png', 180);
await writePng(icon, 'design/logo/trackula-icon-512.png', 512);
await writePng(logo, 'docs/images/logo.png', 1200, 360);
await browser.close();
