// Pass-through worker for /david-katie/ only. It gives this folder its own scope so the
// site-root worker never caches this page in place of the main map. No caching here.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
