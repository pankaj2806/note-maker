/* PWA: registers the service worker (offline support + installability).
 * Only on http(s): not from file://, and not inside the Chrome extension build. */
'use strict';
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker not registered:', err));
}
