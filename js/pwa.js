/* PWA: registers the service worker (offline support + installability). */
'use strict';
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker not registered:', err));
}
