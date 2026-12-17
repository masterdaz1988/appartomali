// Service worker minimal : permet l'installation et une page "hors connexion".
// Il ne met JAMAIS en cache les pages, ni les données (comptes, réservations, reçus).
const V = 'aom-pwa-1';
const FICHIERS = ['offline.html', 'pwa-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('offline.html')));
  }
});
