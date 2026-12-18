self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  if (new URL(event.request.url).pathname.startsWith('/local-photos/')) {
    event.respondWith(caches.open('qurm-photos').then(async cache =>
      await cache.match(event.request) || new Response('Photo unavailable', {status:404})));
  }
});
