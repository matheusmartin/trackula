// Build, development server and tests. See docs/development.md, "Commands".
import { existsSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * The build values: from the environment variables, else from `config.env`. Empty if they are missing: then the app
 * shows a message and does not start the sign-in. They are public in the built app.
 * @param {string} name The name of the value, for example `GOOGLE_CLIENT_ID`.
 * @returns {string} The value, or an empty text.
 */
function buildValue(name) {
  const fromEnvironment = process.env[name];
  if (fromEnvironment) return fromEnvironment;
  if (!existsSync('config.env')) return '';
  for (const line of readFileSync('config.env', 'utf8').split('\n')) {
    const match = /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (match && match[1] === name) return match[2].replace(/^["']|["']$/g, '');
  }
  return '';
}

/**
 * The manifest and the service worker of the app, so that you can install it and open it without a network. See "Service
 * worker" in docs/architecture.md.
 * @returns {import('vite').PluginOption}
 */
function installableApp() {
  return VitePWA({
    // A script file, not a script in the page: the Content Security Policy of the deploy allows no script in the page.
    injectRegister: 'script-defer',
    // A new service worker waits until all windows of the app close. So an open app keeps the files of its build.
    registerType: 'prompt',
    manifest: {
      name: 'Trackula',
      short_name: 'Trackula',
      id: './',
      start_url: './',
      scope: './',
      display: 'standalone',
      background_color: '#f8f9fb',
      theme_color: '#cd2e24',
      icons: [
        { src: 'images/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: 'images/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: 'images/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
      // The page itself comes from the network, so a new deploy shows at the next open. Without a network, it comes from
      // the kept files. These two options stop the default, which always gives the kept page.
      navigateFallback: null,
      directoryIndex: null,
      runtimeCaching: [
        {
          urlPattern: ({ request }) => request.mode === 'navigate',
          handler: 'NetworkOnly',
          options: {
            precacheFallback: { fallbackURL: 'index.html' },
            // GitHub Pages lets the browser keep a page for 10 minutes. An old page asks for files of an old build.
            plugins: [{ requestWillFetch: async ({ request }) => new Request(request.url, { cache: 'no-cache' }) }],
          },
        },
      ],
    },
  });
}

export default defineConfig({
  // Relative paths: the app can be in a folder of the site, for example on GitHub Pages.
  base: './',
  plugins: [preact(), installableApp()],
  define: {
    __GOOGLE_CLIENT_ID__: JSON.stringify(buildValue('GOOGLE_CLIENT_ID')),
    __GOOGLE_API_KEY__: JSON.stringify(buildValue('GOOGLE_API_KEY')),
  },
  server: { port: 8080 },
  test: {
    projects: [
      {
        extends: true,
        test: { name: 'logic', include: ['src/{model,sheets,services}/**/*.test.js'], environment: 'node' },
      },
      {
        extends: true,
        test: { name: 'ui', include: ['src/app/**/*.test.{js,jsx}'], environment: 'happy-dom' },
      },
    ],
  },
});
