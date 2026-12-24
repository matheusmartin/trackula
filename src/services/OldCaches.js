// Deletes the files that the first service worker of the app kept. The service worker of vite-plugin-pwa keeps its files
// in other caches, and does not know the old ones.

/** The name of a cache of the first service worker: `trackula-` and the ID of the build. */
const OLD_CACHE = /^trackula-[0-9a-f]{12}$/;

/**
 * Deletes the caches of the first service worker, when the new one controls the app. Before that, the old service worker
 * needs them to open the app without a network.
 * @returns {Promise<void>}
 */
export async function deleteOldCaches() {
  if (!('serviceWorker' in navigator) || !('caches' in window)) return;
  try {
    const old = (await caches.keys()).filter((name) => OLD_CACHE.test(name));
    if (old.length === 0 || !(await isNewWorkerActive())) return;
    await Promise.all(old.map((name) => caches.delete(name)));
  } catch {
    // The browser blocks the storage. The old files stay, and the app works.
  }
}

/**
 * True if the new service worker is active: its files are in the cache, and no service worker waits to replace another.
 * @returns {Promise<boolean>}
 */
async function isNewWorkerActive() {
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration?.active || registration.installing || registration.waiting) return false;
  return (await caches.keys()).some((name) => name.includes('-precache-') && name.endsWith(registration.scope));
}
