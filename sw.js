/* Membuat aplikasi tetap bisa dibuka tanpa sinyal. Versi terbaru dari internet selalu didahulukan. */
const SIMPAN = 'asiik-1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SIMPAN).then(c => c.add(new Request('./', { cache: 'no-cache' }))).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('asiik-') && x !== SIMPAN).map(x => caches.delete(x)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return; // data ke spreadsheet tidak pernah disimpan di sini
  if (r.mode === 'navigate') {
    if (u.pathname === new URL('./', self.location).pathname || u.pathname.endsWith('/index.html')) e.respondWith(halaman(e));
  } else if (/^(cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com)$/.test(u.hostname)) e.respondWith(pustaka(e));
});

async function halaman(e) {
  const c = await caches.open(SIMPAN), lama = await c.match('./');
  const baru = fetch(e.request.url, { cache: 'no-cache' }).then(async x => { if (x.ok) await c.put('./', x.clone()); return x; });
  e.waitUntil(baru.catch(() => {}));
  if (!lama) return baru;
  const tunggu = new Promise(ok => setTimeout(() => ok(lama), 5000)); // sinyal lemah: pakai yang tersimpan
  return Promise.race([baru.then(x => x.ok ? x : lama).catch(() => lama), tunggu]).then(x => x.clone());
}
async function pustaka(e) {
  const c = await caches.open(SIMPAN), ada = await c.match(e.request);
  if (ada) return ada;
  const x = await fetch(e.request);
  if (x.ok || x.type === 'opaque') e.waitUntil(c.put(e.request, x.clone()));
  return x;
}
