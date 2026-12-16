// Fa aprire l'app anche senza internet: tiene una copia dei file dell'app sul telefono.
const CACHE = 'birrario-v10';
const SHELL = ['./', './index.html', './config.js', './manifest.json', './icon-180.png', './icon-192.png', './icon-512.png',
  'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { mode: u.startsWith('http') ? 'cors' : 'same-origin' })).catch(() => {})))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // i dati e le foto passano sempre da internet (i dati sono già salvati dall'app)
  if (/script\.google(usercontent)?\.com$|drive\.google\.com$|googleusercontent\.com$/.test(url.hostname)) return;
  const mine = url.origin === location.origin || /cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.hostname);
  if (!mine) return;
  // copia salvata subito (si apre anche offline), aggiornamento in sottofondo
  e.respondWith(caches.open(CACHE).then(async c => {
    const key = req.mode === 'navigate' ? './index.html' : req;
    const hit = await c.match(key, { ignoreSearch: req.mode === 'navigate' });
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(key, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || new Response('Senza connessione', { status: 503 });
  }));
});
