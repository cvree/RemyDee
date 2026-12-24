/* The site's offline copy.

   The page is asked for from the network first, so a release reaches players the
   next time they open the game, and the stored copy answers only when the
   network does not, or has not within four seconds. Everything else the page
   uses (the fonts, the effects libraries, the icons) is answered from the store
   and refreshed behind it. The game needs none of those to run. */
const STORE = 'remy-dee-v1';
const SHELL = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];
const OUTSIDE = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com', 'unpkg.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(STORE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // other pages share this origin, so only this game's own old stores are cleared
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('remy-dee-') && k !== STORE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function page(e) {
  const store = await caches.open(STORE);
  const live = fetch(e.request).then(async (r) => {
    if (r.ok) await store.put('./', r.clone());
    return r;
  });
  e.waitUntil(live.catch(() => {}));
  const late = new Promise((done) => setTimeout(done, 4000));
  const first = await Promise.race([live.catch(() => null), late]);
  if (first) return first;
  return (await store.match('./')) || live;
}

async function part(e) {
  const store = await caches.open(STORE);
  const held = await store.match(e.request);
  const live = fetch(e.request).then(async (r) => {
    if (r.ok || r.type === 'opaque') await store.put(e.request, r.clone());
    return r;
  });
  if (!held) return live;
  e.waitUntil(live.catch(() => {}));
  return held;
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (e.request.mode === 'navigate') e.respondWith(page(e));
  else if (url.origin === location.origin || OUTSIDE.includes(url.host)) e.respondWith(part(e));
});
