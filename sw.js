/* Offline support: app files are cached on install; pictures are cached the
   first time they're shown, and then all of them in the background. */
const VERSION = "v24";
const APP = `app-${VERSION}`;
const IMG = "img-v2"; // change this when pictures are replaced under the same or new names, so old copies are cleared
const SHELL = ["./", "index.html", "app.css", "data/data.json", "data/villagers.json", "data/critters.json", "data/goods.json", "data/titles.json", "data/ranks.json", "data/shops.json", "manifest.webmanifest",
               "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png",
  // every file in js/ must be listed here to work offline
  "js/cooking.js", "js/data.js", "js/icons.js", "js/main.js",
  "js/router.js", "js/screens/all-trends.js", "js/screens/backup.js", "js/screens/bugs.js", "js/screens/character.js",
  "js/screens/characters.js", "js/screens/cook.js", "js/screens/credits.js", "js/screens/crop.js",
  "js/screens/crops.js", "js/screens/fish.js", "js/screens/ingredient.js", "js/screens/ingredients.js",
  "js/screens/outfits.js", "js/screens/ranks.js", "js/screens/shops.js", "js/screens/recipe.js", "js/screens/search.js", "js/screens/titles.js", "js/screens/recipes.js", "js/screens/trend.js", "js/screens/trends.js", "js/screens/windmill.js",
  "js/state.js", "js/ui/catch-list.js", "js/ui/craft-button.js", "js/ui/parts.js", "js/ui/price-card.js", "js/ui/rows.js", "js/ui/storage-button.js",
  "js/ui/usage-list.js", "js/ui/windmill-groups.js", "js/util.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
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
    const { critters } = await (await caches.match("data/critters.json")).json();
    const { goods, windmill } = await (await caches.match("data/goods.json")).json();
    const { shops, outfits } = await (await caches.match("data/shops.json")).json();
    const names = new Set([...shops, ...shops.flatMap(s => s.sections.flatMap(x => x.rows)), ...outfits, ...goods, ...windmill, ...critters, ...critters.flatMap(c => c.places.map(p => ({ img: p.map }))), ...data.recipes, ...data.crops, ...data.ingredients, ...people.villagers, ...Object.values(people.items)].map(x => x.img).filter(Boolean));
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
  // app files: ask the site for the newest copy when online (never a stale browser copy, so files always match
  // each other), and fall back to the saved ones offline
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(APP).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
});
