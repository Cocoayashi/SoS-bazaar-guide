/* Offline support: app files are cached on install; pictures are cached the
   first time they're shown, and then all of them in the background. */
const VERSION = "v3";
const APP = `app-${VERSION}`;
const IMG = "img-v1";
const SHELL = ["./", "index.html", "app.css", "app.js", "data/data.json", "data/villagers.json", "manifest.webmanifest",
               "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== APP && k !== IMG) await caches.delete(k);
    await self.clients.claim();
    fillImages(); // not awaited: runs in the background
  })());
});

// sent by the app each time it opens: finish any pictures still missing
self.addEventListener("message", e => {
  if (e.data === "cache-images") e.waitUntil(fillImages());
});

let filling = null; // only one download run at a time
const fillImages = () => filling ||= cacheAllImages().finally(() => { filling = null; });

async function cacheAllImages() {
  try {
    const data = await (await caches.match("data/data.json")).json();
    const people = await (await caches.match("data/villagers.json")).json();
    const names = new Set([...data.recipes, ...data.crops, ...data.ingredients, ...people.villagers, ...Object.values(people.items)].map(x => x.img).filter(Boolean));
    const cache = await caches.open(IMG);
    for (const n of names) {
      const url = new URL(`img/${n}`, self.registration.scope).href;
      if (!(await cache.match(url))) { try { await cache.add(url); } catch { /* try again next time */ } }
    }
  } catch { /* offline or no data yet */ }
}

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.includes("/img/")) {
    e.respondWith(caches.open(IMG).then(async c => (await c.match(e.request)) ||
      fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  // app files: use the network when online so updates show up, fall back to the cache
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(APP).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
});
