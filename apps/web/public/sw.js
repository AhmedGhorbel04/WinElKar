const cacheName = 'winelkar-shell-v1'
const shell = [
  '/offline.html',
  '/offline.js',
  '/offline.css',
  '/icon-192.png',
  '/icon-512.png',
  '/manifest.webmanifest',
]
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      await cache.addAll(shell.map((path) => new Request(path, { credentials: 'omit' })))
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith('winelkar-shell-') && name !== cacheName) await caches.delete(name)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('/offline.html')))
  } else if (shell.includes(url.pathname) && !url.search) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req)))
  }
})
