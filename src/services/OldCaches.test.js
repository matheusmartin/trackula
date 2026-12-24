// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { deleteOldCaches } from './OldCaches.js';

const SCOPE = 'https://example.com/trackula/';
const OLD = 'trackula-0123456789ab';
const NEW = `workbox-precache-v2-${SCOPE}`;
const OTHER_APP = 'workbox-precache-v2-https://example.com/other/';

/**
 * Sets the caches and the service workers of the browser.
 * @param {string[]} names The names of the caches.
 * @param {object} [workers] The service workers of the registration.
 * @returns {Set<string>} The names of the caches that stay.
 */
function browserWith(names, workers = { active: {} }) {
  const left = new Set(names);
  vi.stubGlobal('caches', { keys: async () => [...left], delete: async (/** @type {string} */ n) => left.delete(n) });
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { getRegistration: async () => ({ scope: SCOPE, ...workers }) },
  });
  return left;
}

describe('deleteOldCaches', () => {
  beforeEach(() => vi.unstubAllGlobals());
  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, 'serviceWorker');
  });

  test('deletes only the caches of the first service worker', async () => {
    const left = browserWith([OLD, NEW, OTHER_APP, 'trackula-notes']);
    await deleteOldCaches();
    expect([...left]).toEqual([NEW, OTHER_APP, 'trackula-notes']);
  });

  test('keeps them while the new service worker waits', async () => {
    const left = browserWith([OLD, NEW], { active: {}, waiting: {} });
    await deleteOldCaches();
    expect(left.has(OLD)).toBe(true);
  });

  test('keeps them before the new service worker has its files', async () => {
    const left = browserWith([OLD, OTHER_APP]);
    await deleteOldCaches();
    expect(left.has(OLD)).toBe(true);
  });

  test('does not throw when the browser blocks the storage', async () => {
    browserWith([]);
    vi.stubGlobal('caches', { keys: () => Promise.reject(new DOMException('Blocked.', 'SecurityError')) });
    await expect(deleteOldCaches()).resolves.toBeUndefined();
  });
});
