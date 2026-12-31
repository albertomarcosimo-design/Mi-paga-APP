// Mi paga: service worker para uso sin conexión.
// Al publicar una versión nueva de index.html, cambia el número de V.
const V = 'mipaga-lara-v1';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const PDF = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(V).then(async c => {
      await c.addAll(CORE);
      try { await c.add(new Request(PDF, { mode: 'cors' })); } catch (_) {}
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('mipaga-lara-') && k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Caché primero (rápido y sin conexión) y actualización en segundo plano.
// Las peticiones a tu servidor de sincronización no se tocan.
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || !(u.origin === location.origin || r.url === PDF)) return;
  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(hit => {
      const net = fetch(r).then(res => {
        if (res.ok && !u.search) caches.open(V).then(c => c.put(r, res.clone()));
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
