// Service worker : installation + page hors connexion + cache des fichiers fixes.
// Il ne met JAMAIS en cache les pages HTML ni les données (comptes, réservations, reçus).
const V = 'aom-pwa-2';
const FICHIERS = ['offline.html', 'pwa-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
// Fichiers fixes du site : images du site, et CSS/JS dont l'adresse porte un numéro de version (?v=...).
const fixe = (u) => u.origin === self.location.origin && (/\.(png|jpg|svg|webp)$/.test(u.pathname) || (/\.(css|js)$/.test(u.pathname) && u.searchParams.has('v')));
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).catch(() => caches.match('offline.html'))); return; }
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (!fixe(u)) return;
  e.respondWith(caches.open(V).then((c) => c.match(r).then((hit) => {
    const reseau = fetch(r).then((rep) => { if (rep.ok) c.put(r, rep.clone()); return rep; }).catch(() => hit);
    return hit || reseau; // affiche tout de suite la copie gardée, la met à jour en arrière-plan
  })));
});
