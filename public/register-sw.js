// Registers the service worker (sw.js). Not on localhost: there, `npm run dev` gives development files, and the cache
// must not keep them. Test the worker with the production build on 127.0.0.1. See
// docs/development.md.
if ('serviceWorker' in navigator && location.hostname !== 'localhost') {
  navigator.serviceWorker.register('sw.js');
}
