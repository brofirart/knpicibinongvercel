// Jaringan lebih dulu, agar pembaruan langsung terlihat; cache dipakai saat offline.
const CACHE = 'knpi-v1';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.add('/')));
  self.skipWaiting();
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const boleh = url.origin === location.origin ? !url.pathname.startsWith('/api/') && !/^\/(berita|kegiatan|mitra|beranda)/.test(url.pathname)
    : /(^|\.)(gstatic|googleapis)\.com$/.test(url.hostname) && url.hostname !== 'firestore.googleapis.com' && !/identitytoolkit|securetoken/.test(url.hostname);
  if (e.request.method !== 'GET' || !boleh) return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok || res.type === 'opaque') { const salin = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, salin))); }
    return res;
  }).catch(async () => (await caches.match(e.request)) || Response.error()));
});
