// Pass-through worker for /investors/ only, so the site-root worker never caches this page. No caching here.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
