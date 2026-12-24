// Removes the service worker of earlier versions. The app has no service worker
// now: it always comes from the network. No page registers this file. A browser
// that has the old service worker looks for a new sw.js at the old address when
// it opens the app. It gets this file, which deletes the kept files and removes
// itself. Do not delete this file: a browser that has the old service worker
// would then keep it.

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => event.waitUntil(removeAll()));

/**
 * Deletes the caches of this app and removes this worker. Other apps can be on
 * the same origin: their caches stay.
 */
async function removeAll() {
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => /^trackula-[0-9a-f]{12}$/.test(name))
      .map((name) => caches.delete(name)),
  );
  await self.registration.unregister();
}
