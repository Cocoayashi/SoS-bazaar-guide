/* ===== Grand Bazaar Guide — app ===== */
"use strict";

const SEASONS = ["Spring", "Summer", "Autumn", "Winter"];
const CATEGORIES = ["Salad", "Soup", "Side", "Main Dish", "Dessert", "Juice", "Tea", "Other"];
const STORE_KEY = "sosgb:v1";
const PAGE = 40; // rows shown before "Show more"

/* ---------- tiny helpers ---------- */
const $ = (sel, el = document) => el.querySelector(sel);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = n => n == null ? "—" : n.toLocaleString("en-US");
const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ'‘’]/g, ""); // accents and apostrophes don't matter when searching

const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  flame: '<svg class="flame" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 3.5-1.6 5.3-3 7.4C7.6 11.5 7 13 7 14.6 7 18.1 9.2 21 12 21s5-2.4 5-5.8c0-2-.9-3.6-1.9-4.8-.3 1.3-1 2.3-2.1 2.8.5-3.6-.2-8.4-1-11.2z"/></svg>',
  trends: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 2.5c1 3.5-1.6 5.3-3 7.4C7.6 12 7 13.4 7 15c0 3.4 2.2 6 5 6s5-2.4 5-5.8c0-2-.9-3.6-1.9-4.8-.3 1.3-1 2.3-2.1 2.8.5-3.6-.2-8-1-10.7z"/></svg>',
  recipes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M8 7c0-1.5 1-1.5 1-3M12 7c0-1.5 1-1.5 1-3M16 7c0-1.5 1-1.5 1-3"/></svg>',
  crops: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-9"/><path d="M12 12c0-4 3-7 8-7 0 4-3 7-8 7z"/><path d="M12 14c0-3-2.5-5.5-7-5.5 0 3 2.5 5.5 7 5.5z"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 7 4.5c2 0 3.6 1.2 5 3 1.4-1.8 3-3 5-3 3.6 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>',
  heartOutline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 7 4.5c2 0 3.6 1.2 5 3 1.4-1.8 3-3 5-3 3.6 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  fish: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12c2.5-4 6-6 10-6 4.5 0 7.5 3 8.5 6-1 3-4 6-8.5 6-4 0-7.5-2-10-6z"/><path d="M2.5 12L1 8.5M2.5 12L1 15.5"/><circle cx="16.5" cy="10.8" r="1" fill="currentColor"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 10.5L12 15l4.5-4.5"/><path d="M5 17v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2"/></svg>',
  ings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.3" fill="currentColor"/><circle cx="4.5" cy="12" r="1.3" fill="currentColor"/><circle cx="4.5" cy="18" r="1.3" fill="currentColor"/></svg>',
  characters: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.6"/><path d="M2.5 20c0-3.6 2.9-6 6.500-6s6.500 2.400 6.500 6"/><path d="M15.500 4.800a3.600 3.600 0 0 1 0 6.400M18 14.600c2.200.8 3.500 2.700 3.500 5.400"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  calc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8.5 7.5h7M9 12h.01M12 12h.01M15 12h.01M9 15.5h.01M12 15.5h.01M15 15.5h.01"/></svg>',
};

/* ---------- state (saved on the phone) ---------- */
const state = Object.assign({
  season: "Spring",
  active: [],          // active trend ids
  star: "5",           // star level used in lists
  recipeCat: "All",
  recipeSort: "price",
  recipeTrend: "",     // "" | "active" | trend id
  cropSeason: "All",
  showRare: false,
  calcBase: "",
  calcStar: "5",
  calcTrend: false,
  cooked: {},          // recipe id -> true
  favs: {},            // recipe id -> true
  caught: {},          // fish id -> true
  fishSeason: "All",
  fishSpot: "",
  fishSize: "",
  fishWeather: "",
  fishStatus: "",      // "" | "todo" | "done"
  fishSort: "name",
  showIng: false,      // show ingredients in recipe rows
  recipeStatus: "",    // "" | "todo" | "done"
  recipeOrigin: "",    // origin tag
  ingKind: "All",
  ingSeason: "All",    // season shown in ingredient lists (crops, fruit and fish)
  ingSort: "name",     // "name" | "uses"
  charKind: "All",
  pantry: {},          // ingredient id -> true: what you have, for "What can I cook?"
  cookTodo: false,     // only show recipes not cooked yet
  sub: {},             // tab -> the sub-tab used last
}, JSON.parse(localStorage.getItem(STORE_KEY) || "{}"));
const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(state));

const ui = { recipeQuery: "", cropQuery: "", fishQuery: "", ingQuery: "", cookQuery: "", teaQuery: "", charQuery: "", shown: {}, editTrends: false, quickCheck: false, quickFish: false };

const isCaught = f => !!state.caught[f.id];
function setCaught(id, on) {
  if (on) state.caught[id] = true; else delete state.caught[id];
  save();
}
const fact = (it, k) => (it.facts || []).find(([key]) => key === k)?.[1];

const isCooked = r => !!state.cooked[r.id];
const isFav = r => !!state.favs[r.id];
function setFav(id, on) {
  if (on) state.favs[id] = true; else delete state.favs[id];
  save();
}
function setCooked(id, on) {
  if (on) state.cooked[id] = true; else delete state.cooked[id];
  save();
}

/** Where a recipe comes from, as short tags, from the wiki's "Where to Learn" text. */
function originTags(learn) {
  const tags = new Set();
  for (const part of (learn || "").split(/\s*\d+\.\s+/).filter(Boolean)) {
    const shop = part.match(/Purchase from (.+?)(?:\s*\(|$)/);
    if (shop) tags.add(shop[1].replace(/^Cafe /, "Café ").trim());
    else if (/request/i.test(part)) tags.add("Villager request");
    else if (/bookshel/i.test(part)) tags.add("Bookshelf");
    else if (/Happy Shoppe/i.test(part)) tags.add("Happy Shoppe");
    else if (/from the start/i.test(part)) tags.add("From the start");
    else if (/letter|mail/i.test(part)) tags.add("Letter");
    else if (/festival|cook-off/i.test(part)) tags.add("Festival");
    else if (/gift/i.test(part)) tags.add("Gift");
    else tags.add("Other");
  }
  return [...tags];
}

/* ---------- data ---------- */
let D, STARS, R, C, I, T, ORIGINS, FISH, SPOTS, INGS;
let V = new Map();       // villager id -> villager
let GIFTS = {};          // gift item id -> { name, group, img }
const ASKED = new Map(); // recipe id -> { v, q }: the villager and request that reward it
const FISH_SIZES = ["Small Fish", "Medium Fish", "Large Fish", "Guardian"];
const BASE = new Map(); // upgraded item -> its normal version
const MAKES = new Map(); // raw input -> ingredients made from it

/**
 * How recipes use an item, split by how strictly they need it:
 *  needs      - this item (or one of its own upgrades) is the only choice for a slot
 *  choice     - one of several interchangeable choices (alts = the others)
 *  substitute - an upgrade that may replace its normal version (base)
 *  optional   - "Adapt Recipe" extra
 */
function usage(id) {
  const out = { needs: [], choice: [], substitute: [], optional: [] };
  const upgradesOf = x => new Set([...BASE].filter(([, b]) => b === x).map(([u]) => u));
  const mine = upgradesOf(id);
  for (const r of D.recipes) {
    let best = null; // strongest use across slots: needs > choice > substitute
    for (const s of r.slots) {
      if (!s.options.includes(id)) continue;
      const base = BASE.get(id);
      let use;
      if (base && s.options.includes(base)) use = { kind: "substitute", base };
      else {
        const others = s.options.filter(o => o !== id && !mine.has(o));
        // list alternatives without their own upgrades ("Buffalo Milk", not also "Buffalo Milk +")
        const alts = others.filter(o => !others.includes(BASE.get(o)));
        use = others.length ? { kind: "choice", alts } : { kind: "needs" };
      }
      const rank = { needs: 3, choice: 2, substitute: 1 };
      if (!best || rank[use.kind] > rank[best.kind]) best = use;
    }
    if (best) out[best.kind].push({ r, ...best });
    else if (r.optional.includes(id)) out.optional.push({ r });
  }
  for (const k in out) out[k].sort((a, b) => b.r.basePrice - a.r.basePrice);
  return out;
}

function usageSections(id) {
  const u = usage(id);
  const name = nameOf(id);
  const sec = (key, title, items, rowFn, note = "") => items.length
    ? `<div class="section-title">${title} <span class="count">${items.length}</span></div>${note}${pagedList(key + id, items, rowFn)}` : "";
  const altText = alts => "or " + (alts.length > 3 ? `${alts.slice(0, 3).map(nameOf).join(", ")} +${alts.length - 3} more` : alts.map(nameOf).join(", "));
  const any = u.needs.length + u.choice.length + u.substitute.length + u.optional.length;
  if (!any) return `<div class="section-title">Used in</div><div class="list"><div class="empty">Not used in any recipe.</div></div>`;
  return [
    sec("needs-", "Needs it", u.needs, x => recipeRow(x.r)),
    sec("choice-", "One of a few choices", u.choice, x => recipeRow(x.r, altText(x.alts))),
    sec("sub-", `Can stand in for ${esc(BASE.has(id) ? nameOf(BASE.get(id)) : "")}`, u.substitute, x => recipeRow(x.r),
      `<p class="hint">Any recipe that takes ${esc(nameOf(BASE.get(id) || ""))} can use ${esc(name)} instead.</p>`),
    sec("opt-", "Optional extra", u.optional, x => recipeRow(x.r)),
  ].join("");
}

function index(data, people) {
  D = data;
  V = new Map(people.villagers.map(v => [v.id, v]));
  GIFTS = people.items;
  for (const v of V.values()) for (const q of v.requests) if (q.recipe) ASKED.set(q.recipe, { v, q });
  STARS = Object.keys(D.starMultipliers).sort((a, b) => parseFloat(a) - parseFloat(b));
  R = new Map(D.recipes.map(x => [x.id, x]));
  C = new Map(D.crops.map(x => [x.id, x]));
  I = new Map(D.ingredients.map(x => [x.id, x]));
  T = new Map(D.trends.map(x => [x.id, x]));
  // windmill products -> crops they come from
  for (const c of D.crops) for (const p of c.processedInto || []) {
    const it = p.id && I.get(p.id);
    if (it) (it.madeFrom ||= []).push({ crop: c.id, windmill: p.windmill });
  }
  // raw inputs -> what they're made into (Buckwheat -> Buckwheat Flour)
  for (const it of D.ingredients) for (const s of it.inputs || []) for (const o of s.options) {
    if (!MAKES.has(o)) MAKES.set(o, []);
    if (!MAKES.get(o).includes(it.id)) MAKES.get(o).push(it.id);
  }
  // search text for recipes
  for (const r of D.recipes) {
    r.origins = originTags(r.learn);
    const ings = r.slots.flatMap(s => s.options).concat(r.optional).map(nameOf);
    r._search = searchText([r.name, r.category, ...ings, ...r.trends.map(t => T.get(t)?.name || "")].join(" "));
  }
  for (const c of D.crops) c._search = norm(c.name);
  FISH = D.ingredients.filter(i => i.isFish).sort((a, b) => a.name.localeCompare(b.name));
  for (const f of FISH) f._search = norm([f.name, fact(f, "Category"), ...(f.spots || [])].join(" "));
  SPOTS = [...new Set(FISH.flatMap(f => f.spots || []))].sort();
  // upgrades: rare crop -> normal crop, "x-plus" -> "x"
  for (const c of D.crops) if (c.kind === "rare" && c.variantOf) BASE.set(c.id, c.variantOf);
  for (const id of [...C.keys(), ...I.keys()]) if (id.endsWith("-plus") && (C.has(id.slice(0, -5)) || I.has(id.slice(0, -5)))) BASE.set(id, id.slice(0, -5));
  // everything recipes are made from (plus raw inputs like Buckwheat), for the ingredient lookup
  const uses = new Map();
  for (const r of D.recipes) for (const id of new Set([...r.slots.flatMap(s => s.options), ...r.optional])) uses.set(id, (uses.get(id) || 0) + 1);
  INGS = [...new Set([...uses.keys(), ...MAKES.keys()])].map(id => ({
    id, name: nameOf(id), uses: uses.get(id) || 0, kind: ingKind(id), plus: id.endsWith("-plus") || C.get(id)?.kind === "rare", _search: searchText(nameOf(id)),
  })).sort((a, b) => a.name.localeCompare(b.name));
  // drop saved trend ids that no longer exist
  state.active = state.active.filter(id => T.has(id));
  ORIGINS = [...new Set(D.recipes.flatMap(r => r.origins))].sort((a, b) =>
    D.recipes.filter(r => r.origins.includes(b)).length - D.recipes.filter(r => r.origins.includes(a)).length);
}

/* "butter +", "butter+" and "Butter +" all mean the same item */
const searchText = s => norm(s).replace(/\s*\+/g, "+");
const words = q => searchText(q.trim()).split(/\s+/).filter(Boolean);
const matches = (item, ws) => ws.every(w => item._search.includes(w));

const ING_KINDS = ["Crops & fruit", "Milk, eggs & dairy", "Fish", "Mushrooms & foraged", "Pantry", "Dishes"];
const SEASONAL = ["Crops & fruit", "Fish"]; // kinds that can be narrowed down by season
const inSeason = id => state.ingSeason === "All" || (C.get(id) || I.get(id))?.seasons?.includes(state.ingSeason);
const seasonSeg = () => `<div class="seg">${["All", ...SEASONS].map(s => `<button data-season="${s}" class="${s === state.ingSeason ? "on" : ""}">${s}</button>`).join("")}</div>`;
function ingKind(id) {
  if (C.has(id)) return "Crops & fruit";
  if (R.has(id)) return "Dishes";
  const it = I.get(id);
  if (it.section === "fishing-items") return "Fish";
  if (it.section === "animal-products" || /butter|cheese|yogurt|mayonnaise/i.test(it.name)) return "Milk, eggs & dairy";
  if (["mushrooms", "forageables", "bee-items"].includes(it.section)) return "Mushrooms & foraged";
  return "Pantry";
}

const nameOf = id => (C.get(id) || I.get(id) || R.get(id) || { name: id }).name;
const imgOf = id => (C.get(id) || I.get(id) || R.get(id) || {}).img;
const hrefOf = id => C.has(id) ? `#/crop/${id}` : R.has(id) ? `#/recipe/${id}` : `#/item/${id}`;

const isHot = item => item.trends?.some(t => state.active.includes(t));
const priceAt = (base, star, hot) => base == null ? null : Math.floor(base * D.starMultipliers[star] * (hot ? D.trendBonus : 1));
const trendsForSeason = s => D.trends.filter(t => t.season === s || t.season === "Any");
const seasonLabel = s => s === "Any" ? "Any season" : s;

/* ---------- reusable bits ---------- */
const thumb = img => `<div class="thumb">${img ? `<img src="img/${esc(img)}" alt="" loading="lazy">` : ""}</div>`;
const dots = seasons => `<span class="dots">${seasons.map(s => `<span class="dot s-${s}"></span>`).join("")}</span>`;
const starLabel = s => `★${s}`;

function starSelect(id, value) {
  return `<div class="select"><select id="${id}" aria-label="Star quality">${STARS.map(s =>
    `<option value="${s}"${s === value ? " selected" : ""}>Price at ★${s}</option>`).join("")}</select></div>`;
}

/** compact ingredient line: one item per slot, "+n" when the slot takes others too */
function ingLine(r) {
  return `<div class="row-ings">${r.slots.map(s => {
    // show the normal item (not a rare/"+" upgrade) and count the real alternatives
    const first = s.options.find(o => !BASE.has(o)) || s.options[0];
    const others = s.options.filter(o => o !== first && BASE.get(o) !== first && !s.options.includes(BASE.get(o))).length;
    return `<span class="ing-mini">${imgOf(first) ? `<img src="img/${esc(imgOf(first))}" alt="" loading="lazy">` : ""}${s.qty > 1 ? s.qty + "× " : ""}${esc(nameOf(first))}${others ? `<span class="plus">+${others}</span>` : ""}</span>`;
  }).join("")}</div>`;
}

/** note: extra words on the grey line; extra: html under it */
function recipeRow(r, note, extra = "") {
  const hot = isHot(r);
  const sub = [...new Set([r.category, ...r.trends.filter(t => state.active.includes(t)).map(t => T.get(t).name)]), ...(note ? [note] : [])].join(" · ");
  const done = isCooked(r);
  return `<a class="row${done ? " cooked" : ""}" href="#/recipe/${r.id}" data-recipe="${r.id}"><div class="thumb">${r.img ? `<img src="img/${esc(r.img)}" alt="" loading="lazy">` : ""}${done ? `<span class="tick" title="Cooked">${ICON.check}</span>` : ""}</div>
    <div class="row-main"><div class="row-title">${esc(r.name)}${isFav(r) ? `<span class="fav-mark" title="Favorite">${ICON.heart}</span>` : ""}</div><div class="row-sub">${hot ? ICON.flame + " " : ""}${esc(sub)}</div>${extra}${state.showIng ? ingLine(r) : ""}</div>
    <div class="row-price${hot ? " hot" : ""}">${fmt(priceAt(r.basePrice, state.star, hot))} G<small>${starLabel(state.star)}</small></div></a>`;
}

function cropRow(c) {
  const hot = isHot(c);
  const bits = [];
  if (c.kind === "rare") bits.push(`Rare ${c.variantOf ? "· " + esc(nameOf(c.variantOf)) : ""}`);
  else {
    if (c.seedPrice) bits.push(`Seed ${fmt(c.seedPrice)} G`);
    if (c.growDays) bits.push(`${c.growDays} days`);
    if (c.regrow && /^yes/i.test(c.regrow)) bits.push("regrows");
  }
  return `<a class="row" href="#/crop/${c.id}">${thumb(c.img)}
    <div class="row-main"><div class="row-title">${esc(c.name)}</div><div class="row-sub">${dots(c.seasons)}${hot ? ICON.flame + " " : ""}${bits.join(" · ")}</div></div>
    <div class="row-price${hot ? " hot" : ""}">${fmt(priceAt(c.basePrice, state.star, hot))} G<small>${starLabel(state.star)}</small></div></a>`;
}

function fishRow(f) {
  const hot = isHot(f);
  const done = isCaught(f);
  const sub = [fact(f, "Category"), fact(f, "Rarity"), (f.spots || []).length === 1 ? f.spots[0] : `${(f.spots || []).length} spots`].filter(Boolean).join(" · ");
  return `<a class="row${done ? " cooked" : ""}" href="#/item/${f.id}" data-fish="${f.id}"><div class="thumb">${f.img ? `<img src="img/${esc(f.img)}" alt="" loading="lazy">` : ""}${done ? `<span class="tick caught" title="Caught">${ICON.check}</span>` : ""}</div>
    <div class="row-main"><div class="row-title">${esc(f.name)}</div><div class="row-sub">${dots(f.seasons || [])}${hot ? ICON.flame + " " : ""}${esc(sub)}</div></div>
    <div class="row-price${hot ? " hot" : ""}">${fmt(priceAt(f.basePrice, state.star, hot))} G<small>${starLabel(state.star)}</small></div></a>`;
}

function itemRow(it) {
  return `<a class="row" href="${hrefOf(it.id)}">${thumb(it.img)}
    <div class="row-main"><div class="row-title">${esc(it.name)}</div><div class="row-sub">${esc(it.sub || "")}</div></div></a>`;
}

/* "In my storage" buttons: the same list as What can I cook? and Tea. Clicks are handled in one place, at the bottom of this file. */
const storeInner = (on, small) => `${on ? ICON.check : ICON.plus}${small ? "" : ` ${on ? "In my storage" : "Add to my storage"}`}`;
function storeButton(id, small = false) {
  if (!INGS.some(x => x.id === id)) return "";
  const on = !!state.pantry[id];
  return `<button class="${small ? "store-mini" : "cook-btn store"}${on ? " on" : ""}" data-store="${id}" aria-pressed="${on}"${small ? ` aria-label="${esc(nameOf(id))} is in my storage"` : ""}>${storeInner(on, small)}</button>`;
}

function ingRow(x) {
  const makes = MAKES.get(x.id);
  const sub = [x.kind, makes && `makes ${makes.map(nameOf).join(", ")}`].filter(Boolean).join(" · ");
  return `<a class="row" href="${hrefOf(x.id)}">${thumb(imgOf(x.id))}
    <div class="row-main"><div class="row-title">${esc(x.name)}</div><div class="row-sub">${esc(sub)}</div></div>
    <div class="row-price">${x.uses}<small>${x.uses === 1 ? "recipe" : "recipes"}</small></div>${storeButton(x.id, true)}</a>`;
}

const heartsLabel = q => q.hearts ? `${q.hearts}${ICON.heart}` : "";
const face = v => `<div class="thumb face"><img src="img/${esc(v.img)}" alt="" loading="lazy"></div>`;
const colorDot = c => `<span class="gift-color g-${esc(c)}"></span>`;

/** link from a recipe to the villager whose request rewards it */
function askedCard(id) {
  const a = ASKED.get(id);
  if (!a) return "";
  return `<a class="row asked" href="#/character/${a.v.id}">${face(a.v)}
    <div class="row-main"><div class="row-title">${esc(a.v.name)}${a.q.hearts ? ` <span class="hearts">${heartsLabel(a.q)}</span> request` : "’s request"}</div>
    <div class="row-sub">“${esc(a.q.title)}”</div></div><span class="chev">${ICON.chevron}</span></a>`;
}

function giftChip(id) {
  const g = GIFTS[id] || { name: id };
  const inner = `${g.img ? `<img src="img/${esc(g.img)}" alt="" loading="lazy">` : ""}${esc(g.name)}`;
  return C.has(id) || I.has(id) || R.has(id) ? `<a class="ing${g.img ? "" : " noimg"}" href="${hrefOf(id)}">${inner}</a>`
    : `<span class="ing${g.img ? "" : " noimg"}">${inner}</span>`;
}

/** kinds of gift where more than half the items are in the given list, e.g. [["Fish", 40, 45]] */
function giftKinds(ids) {
  const total = {}, got = {};
  for (const g of Object.values(GIFTS)) total[g.group] = (total[g.group] || 0) + 1;
  for (const id of ids) { const g = GIFTS[id].group; got[g] = (got[g] || 0) + 1; }
  return Object.keys(got).filter(g => g !== "Other" && got[g] / total[g] > 0.5)
    .sort((a, b) => got[b] / total[b] - got[a] / total[a] || total[b] - total[a]).map(g => [g, got[g], total[g]]);
}

/** list with "Show more"; key keeps how many are shown per list */
function pagedList(key, items, rowFn, empty = "Nothing here yet.") {
  if (!items.length) return `<div class="list"><div class="empty">${empty}</div></div>`;
  const n = ui.shown[key] || PAGE;
  const more = items.length > n ? `<button class="more" data-more="${key}">Show ${Math.min(PAGE, items.length - n)} more (${items.length - n} left)</button>` : "";
  return `<div class="list">${items.slice(0, n).map(x => rowFn(x)).join("")}${more}</div>`;
}

function trendChip(t, link = true) {
  const on = state.active.includes(t.id);
  const inner = `${on ? ICON.flame : `<span class="dot s-${t.season}"></span>`} ${esc(t.name)}`;
  return link ? `<a class="chip trend${on ? " on" : ""}" href="#/trend/${t.id}">${inner}</a>`
              : `<span class="chip trend${on ? " on" : ""}">${inner}</span>`;
}

function priceTable(base, item, sel = state.star, hot = isHot(item)) {
  const canTrend = item.trends?.length > 0;
  const rows = STARS.map(s => `<tr class="${s === sel ? "sel" : ""}">
      <td class="star">★ ${s}</td>
      <td class="${hot ? "" : "on-trend"}">${fmt(priceAt(base, s, false))} G</td>
      ${canTrend ? `<td class="t ${hot ? "on-trend" : ""}">${fmt(priceAt(base, s, true))} G</td>` : ""}</tr>`).join("");
  return `<table class="prices"><thead><tr><th>Quality</th><th>Normal</th>${canTrend ? `<th>Trending ×${D.trendBonus}</th>` : ""}</tr></thead><tbody>${rows}</tbody></table>`;
}

const ingChip = id => `<a class="ing${C.has(id) ? " crop" : ""}" href="${hrefOf(id)}">${imgOf(id) ? `<img src="img/${esc(imgOf(id))}" alt="" loading="lazy">` : ""}${esc(nameOf(id))}</a>`;

const foot = () => `<div class="foot">Data from StratsWiki · <a href="#/credits">Credits</a></div>`;

/* ---------- screens ---------- */
const screens = {};

screens.trends = () => {
  const list = trendsForSeason(state.season);
  const hasItems = t => t.recipes.length + t.crops.length + (t.fish || []).length > 0;
  const seasonal = list.filter(t => t.season !== "Any");
  const anyGroups = {};
  for (const t of list.filter(t => t.season === "Any" && hasItems(t))) (anyGroups[t.group || "Other"] ||= []).push(t);
  const empties = list.filter(t => t.season === "Any" && !hasItems(t));
  const chip = t => {
    const on = state.active.includes(t.id);
    const n = t.recipes.length + t.crops.length + (t.fish || []).length;
    return `<button class="chip trend${on ? " on" : ""}${n ? "" : " dim"}" data-trend="${t.id}">${on ? ICON.flame + " " : ""}${esc(t.name)}${n ? ` <span class="n">${n}</span>` : ""}</button>`;
  };

  const hotRecipes = D.recipes.filter(isHot).sort((a, b) => b.basePrice - a.basePrice);
  const hotCrops = D.crops.filter(c => isHot(c) && (state.showRare || c.kind !== "rare")).sort((a, b) => b.basePrice - a.basePrice);
  const hotFish = FISH.filter(isHot).sort((a, b) => b.basePrice - a.basePrice);
  const n = state.active.length;
  // favorites, trending ones first, then by price
  const favs = D.recipes.filter(isFav).sort((a, b) => (isHot(b) - isHot(a)) || b.basePrice - a.basePrice);
  const collapsed = n >= 4 && !ui.editTrends;

  const picker = collapsed ? `
      <div class="card">
        <div class="counter"><span><b>${n}</b> active trends</span><button class="link-btn" id="edit">Change</button></div>
        <div class="active-summary">${state.active.map(id => trendChip(T.get(id))).join("")}</div>
      </div>` : `
      <p class="hint">Tap the trends shown in-game (Bag → Bazaar Info). Items in any active trend sell for <b>×${D.trendBonus}</b>. They don't stack.</p>
      <div class="card">
        <div class="counter"><span><b>${n}</b> of 4 picked</span><span>${n ? `<button class="link-btn" id="clear">Clear</button>` : ""}${n >= 4 ? ` <button class="link-btn" id="done">Done</button>` : ""}</span></div>
        <div class="picker-label"><span class="dot s-${state.season}"></span>${state.season} only</div>
        <div class="chips wrap">${seasonal.map(chip).join("")}</div>
        ${Object.entries(anyGroups).map(([g, ts]) => `<div class="picker-label"><span class="dot s-Any"></span>${esc(g)}</div><div class="chips wrap">${ts.map(chip).join("")}</div>`).join("")}
        <details class="others"${empties.some(t => state.active.includes(t.id)) ? " open" : ""}><summary>Other trends: no recipes, crops or fish (${empties.length})</summary>
          <div class="chips wrap" style="margin-top:.4rem">${empties.map(chip).join("")}</div></details>
        <p class="hint" style="margin:.8rem 0 0">The number shows how many recipes, crops and fish are in each trend.</p>
      </div>`;

  return {
    title: "This Month's Trends",
    rows: true,
    html: `
      <div class="cols wide-left"><div class="col"><div class="${collapsed ? "sticky-col" : ""}">
      <div class="seg">${SEASONS.map(s => `<button data-season="${s}" class="${s === state.season ? "on" : ""}">${s}</button>`).join("")}</div>
      ${picker}
      </div></div><div class="col">
      ${n || favs.length ? `<div class="toolbar">${starSelect("star", state.star)}</div>` : ""}
      ${favs.length ? `<div class="section-title"><span>${ICON.heart.replace("<svg", '<svg class="flame" style="color:var(--hot)"')} Your favorites</span> <span class="count">${favs.length}</span></div>
        ${pagedList("favs", favs, recipeRow)}` : ""}
      ${n ? `
        <div class="section-title">Best recipes to sell <span class="count">${hotRecipes.length}</span></div>
        ${pagedList("hotR", hotRecipes, recipeRow, "None of the active trends include recipes.")}
        <div class="section-title">Trending crops <span class="count">${hotCrops.length}</span></div>
        ${pagedList("hotC", hotCrops, cropRow, "None of the active trends include crops.")}
        ${hotFish.length ? `<div class="section-title">Trending fish <span class="count">${hotFish.length}</span></div>${pagedList("hotF", hotFish, fishRow)}` : ""}
      ` : `<div class="empty"><div class="big">🔥</div>Pick this month's trends to see what sells best.</div>`}
      </div></div>
      <div class="section-title">All trends</div>
      <div class="list">${D.trends.map(t => `<a class="row" href="#/trend/${t.id}"><div class="row-main"><div class="row-title"><span class="dot s-${t.season}" style="display:inline-block;margin-right:.45rem"></span>${esc(t.name)}</div><div class="row-sub">${[seasonLabel(t.season), t.recipes.length && `${t.recipes.length} recipes`, t.crops.length && `${t.crops.length} crops`, t.fish?.length && `${t.fish.length} fish`, !(t.recipes.length + t.crops.length + (t.fish?.length || 0)) && "nothing in this app"].filter(Boolean).join(" · ")}</div></div></a>`).join("")}</div>
      ${foot()}`,
    bind(main) {
      main.querySelectorAll("[data-season]").forEach(b => b.onclick = () => {
        state.season = b.dataset.season;
        // seasonal trends from other seasons can't be active now
        state.active = state.active.filter(id => ["Any", state.season].includes(T.get(id).season));
        save(); render();
      });
      main.querySelectorAll("[data-trend]").forEach(b => b.onclick = () => {
        const id = b.dataset.trend;
        state.active = state.active.includes(id) ? state.active.filter(x => x !== id) : [...state.active, id];
        save(); render(true);
      });
      $("#clear", main)?.addEventListener("click", () => { state.active = []; ui.editTrends = true; save(); render(true); });
      $("#edit", main)?.addEventListener("click", () => { ui.editTrends = true; render(true); });
      $("#done", main)?.addEventListener("click", () => { ui.editTrends = false; render(true); });
      bindStar(main);
      bindMore(main, () => render(true));
    },
  };
};

function progressCard() {
  const done = D.recipes.filter(isCooked).length, total = D.recipes.length;
  const pct = Math.round(done / total * 100);
  return `<div class="card progress">
      <div class="counter"><span>Cooked <b>${done}</b> of ${total}</span><span class="pct">${pct}%</span></div>
      <div class="bar"><div style="width:${pct}%"></div></div>
      <div class="progress-actions">
        <button class="chip${ui.quickCheck ? " on" : ""}" id="quick">${ICON.check} ${ui.quickCheck ? "Check-off mode on: tap rows to tick" : "Check-off mode"}</button>
        <a class="link-btn" href="#/backup">Back up</a>
      </div>
    </div>`;
}

/**
 * What the windmills can make from the ingredients you have, including things made from other milled things.
 * Returns item id -> the inputs used, one per slot. Easier (fewer-step) items come first.
 */
function millable(has) {
  const made = new Map();
  for (let more = true; more;) {
    const round = [];
    for (const it of D.ingredients) {
      if (!it.inputs?.length || has(it.id) || made.has(it.id)) continue;
      const from = it.inputs.map(s => s.options.find(has) || s.options.find(o => made.has(o)));
      if (from.every(Boolean)) round.push([it.id, from]);
    }
    for (const [id, from] of round) made.set(id, from);
    more = round.length > 0;
  }
  return made;
}

/** Everything that can end up in these recipes: their ingredients, and whatever those are milled from. */
function ingredientsFor(recipes, withOptional) {
  const ids = new Set(recipes.flatMap(r => [...r.slots.flatMap(s => s.options), ...(withOptional ? r.optional : [])]));
  for (const id of ids) for (const s of I.get(id)?.inputs || []) for (const o of s.options) ids.add(o); // a Set also visits ids added on the way
  return ids;
}

/** "What can I cook?" and its Tea twin. Both use the same list of ingredients you have. */
function cookScreen(tea) {
  const recipes = D.recipes.filter(r => (r.category === "Tea") === tea);
  const wanted = ingredientsFor(recipes, !tea);
  const usable = INGS.filter(x => wanted.has(x.id));
  const queryKey = tea ? "teaQuery" : "cookQuery", listKey = tea ? "tea" : "cook";
  const has = id => !!state.pantry[id];
  const chip = x => `<button class="chip have${has(x.id) ? " on" : ""}" data-have="${x.id}" aria-pressed="${has(x.id)}">${imgOf(x.id) ? `<img src="img/${esc(imgOf(x.id))}" alt="" loading="lazy">` : ""}${esc(x.name)}</button>`;
  return {
    title: tea ? "What tea can I make?" : "What can I cook?",
    rows: true,
    html: `
      <div class="cols"><div class="col">
      <div class="card">
        <div class="counter" id="count"></div>
        <div class="search">${ICON.search}<input id="q" type="search" placeholder="Add an ingredient you have" value="${esc(ui[queryKey])}" autocomplete="off"></div>
        <div id="found" class="chips wrap"></div>
        <div id="browse">${ING_KINDS.map(k => [k, usable.filter(x => x.kind === k)]).filter(([, xs]) => xs.length).map(([k, xs]) =>
          `<details class="others"><summary>${esc(k)}</summary>${SEASONAL.includes(k) ? seasonSeg() : ""}<div class="chips wrap gift-list${SEASONAL.includes(k) ? " seasonal" : ""}">${xs.map(chip).join("")}</div></details>`).join("")}</div>
        <div id="mine"></div>
      </div>
      </div><div class="col">
      <div class="toolbar">${starSelect("star", state.star)}
        <label class="toggle"><input type="checkbox" id="todo"${state.cookTodo ? " checked" : ""}> Not cooked yet</label></div>
      <div id="results"></div>
      </div></div>
      ${foot()}`,
    bind(main) {
      // Nothing above or inside the picker may change size while tapping, or the next tap hits the wrong thing.
      // So the picked list is below it, new picks go at its end, and unticked ones stay (faded) until you come back.
      const picked = new Set(usable.filter(x => has(x.id)));
      const update = () => {
        const mine = usable.filter(x => has(x.id));
        mine.forEach(x => picked.add(x));
        $("#count", main).innerHTML = `<span><b>${mine.length}</b> ${tea ? "tea " : ""}ingredient${mine.length === 1 ? "" : "s"} in storage</span><button class="link-btn" id="clear"${mine.length ? "" : ' style="visibility:hidden"'}>Clear</button>`;
        $("#mine", main).innerHTML = picked.size ? `<div class="picker-label">In my storage</div><div class="chips wrap">${[...picked].map(chip).join("")}</div>` : "";

        const made = millable(has);
        const canGet = s => s.options.some(o => has(o) || made.has(o));
        // milled items needed to fill a slot, in the order to make them
        const steps = (id, list = []) => {
          if (has(id) || list.includes(id)) return list;
          made.get(id).forEach(from => steps(from, list));
          list.push(id);
          return list;
        };
        const order = [...made.keys()];
        const easiest = s => s.options.filter(o => made.has(o)).sort((x, y) => order.indexOf(x) - order.indexOf(y))[0];
        const millSteps = slots => {
          const list = [];
          for (const s of slots) if (!s.options.some(has) && canGet(s)) steps(easiest(s), list);
          return list.map(id => {
            const at = fact(I.get(id), "Made At") || "";
            return `<div class="mill"><span class="gift-color g-${esc(at.split(" ")[0])}"></span><span>${made.get(id).map(o => esc(nameOf(o))).join(" + ")} → <b>${esc(nameOf(id))}</b>${/Wonderstone/.test(at) ? " (needs the Purple Wonderstone)" : ""}</span></div>`;
          }).join("");
        };
        const need = s => {
          const real = s.options.filter(o => !s.options.includes(BASE.get(o))); // don't list "Egg +" next to "Egg"
          return `need ${real.slice(0, 2).map(nameOf).join(" or ")}${real.length > 2 ? ` +${real.length - 2} more` : ""}`;
        };

        const ready = [], mill = [], close = [];
        if (mine.length) for (const r of recipes) {
          if (state.cookTodo && isCooked(r)) continue;
          const miss = r.slots.filter(s => !canGet(s));
          if (r.slots.every(s => s.options.some(has))) ready.push({ r });
          else if (!miss.length) mill.push({ r, extra: millSteps(r.slots) });
          else if (miss.length === 1 && r.slots.length > 1) close.push({ r, note: need(miss[0]), extra: millSteps(r.slots) });
          else if (miss.length === 1) {
            // a one-ingredient recipe (most teas): close if that ingredient is one input away at the windmill
            for (const o of miss[0].options) {
              const inputs = I.get(o)?.inputs || [], lack = inputs.filter(s => !canGet(s));
              if (inputs.length > 1 && lack.length === 1) { close.push({ r, note: need(lack[0]), extra: millSteps(inputs) }); break; }
            }
          }
        }
        const price = x => priceAt(x.r.basePrice, state.star, isHot(x.r));
        const section = (key, title, list, hint = "") => {
          list.sort((x, y) => price(y) - price(x));
          return `<div class="section-title">${title} <span class="count">${list.length}</span></div>${hint}${pagedList(`${listKey}-${key}`, list, x => recipeRow(x.r, x.note, x.extra), "Nothing yet. Add a few more ingredients.")}`;
        };
        $("#results", main).innerHTML = !mine.length
          ? `<div class="empty"><div class="big">${tea ? "🍵" : "🍳"}</div>Tap the ingredients you have to see what you can ${tea ? "make" : "cook"}.</div>`
          : section("ready", tea ? "You can make" : "You can cook", ready)
            + (mill.length ? section("mill", "If you use the windmill", mill, `<p class="hint">You can make these after processing something you have. The dot is the windmill's color.</p>`) : "")
            + (close.length ? section("close", "One ingredient away", close) : "")
            + `<p class="hint" style="margin-top:.8rem">Amounts aren't checked, so make sure you have enough of each.</p>`;
        bindMore(main, update);
      };
      const find = () => {
        const ws = words(ui[queryKey]), phrase = searchText(ui[queryKey].trim());
        $("#browse", main).hidden = ws.length > 0;
        const list = ws.length ? usable.filter(x => matches(x, ws)).sort((x, y) => y._search.startsWith(phrase) - x._search.startsWith(phrase)) : [];
        $("#found", main).innerHTML = list.slice(0, 24).map(chip).join("") || (ws.length ? `<p class="hint">No ${tea ? "tea " : ""}ingredients match.</p>` : "");
      };
      const mark = (id, on) => {
        if (on) state.pantry[id] = true; else delete state.pantry[id];
        main.querySelectorAll(`[data-have="${id}"]`).forEach(x => { x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
      };
      const showSeason = () => {
        main.querySelectorAll(".seasonal [data-have]").forEach(x => { x.hidden = !inSeason(x.dataset.have); });
        main.querySelectorAll("[data-season]").forEach(x => x.classList.toggle("on", x.dataset.season === state.ingSeason));
      };
      main.addEventListener("click", e => {
        const season = e.target.closest("[data-season]");
        if (season) { state.ingSeason = season.dataset.season; save(); showSeason(); return; }
        const b = e.target.closest("[data-have]");
        if (b) mark(b.dataset.have, !has(b.dataset.have));
        else if (e.target.closest("#clear")) { usable.forEach(x => mark(x.id, false)); picked.clear(); }
        else return;
        save(); update();
      });
      $("#q", main).oninput = e => { ui[queryKey] = e.target.value; find(); };
      $("#star", main).onchange = e => { state.star = e.target.value; save(); update(); };
      $("#todo", main).onchange = e => { state.cookTodo = e.target.checked; save(); update(); };
      showSeason(); find(); update();
    },
  };
}
screens.cook = () => cookScreen(false);
screens.tea = () => cookScreen(true);

screens.ingredients = () => ({
  title: "Ingredients",
  html: `
    <div class="search">${ICON.search}<input id="q" type="search" placeholder="Search ingredients, like butter +" value="${esc(ui.ingQuery)}" autocomplete="off"></div>
    <div class="chips">${["All", "+ & rare", ...ING_KINDS].map(k => `<button class="chip${k === state.ingKind ? " on" : ""}" data-kind="${esc(k)}">${esc(k)}</button>`).join("")}</div>
    <div id="season">${seasonSeg()}</div>
    <div class="toolbar"><div class="select"><select id="sort" aria-label="Sort">
      <option value="name"${state.ingSort === "name" ? " selected" : ""}>Name A–Z</option>
      <option value="uses"${state.ingSort === "uses" ? " selected" : ""}>Used in most recipes</option>
    </select></div></div>
    <div id="results"></div>
    ${foot()}`,
  bind(main) {
    const update = () => {
      const ws = words(ui.ingQuery), seasonal = SEASONAL.includes(state.ingKind);
      $("#season", main).hidden = !seasonal;
      const list = INGS.filter(x => (state.ingKind === "All" || (state.ingKind === "+ & rare" ? x.plus : x.kind === state.ingKind)) && (!seasonal || inSeason(x.id)) && matches(x, ws));
      if (state.ingSort === "uses") list.sort((a, b) => b.uses - a.uses || a.name.localeCompare(b.name));
      $("#results", main).innerHTML = `<div class="section-title">${list.length} ingredient${list.length === 1 ? "" : "s"}</div>` +
        `<p class="hint">Tap + if it's in your storage. It's added to What can I cook? and Tea.</p>` +
        pagedList("ings", list, ingRow, "No ingredients match. Try a different search or filter.");
      bindMore(main, update);
    };
    $("#q", main).oninput = e => { ui.ingQuery = e.target.value; ui.shown.ings = 0; update(); };
    main.querySelectorAll("[data-kind]").forEach(b => b.onclick = () => {
      state.ingKind = b.dataset.kind; save(); ui.shown.ings = 0;
      main.querySelectorAll("[data-kind]").forEach(x => x.classList.toggle("on", x === b));
      update();
    });
    main.querySelectorAll("[data-season]").forEach(b => b.onclick = () => {
      state.ingSeason = b.dataset.season; save(); ui.shown.ings = 0;
      main.querySelectorAll("[data-season]").forEach(x => x.classList.toggle("on", x === b));
      update();
    });
    $("#sort", main).onchange = e => { state.ingSort = e.target.value; save(); update(); };
    update();
  },
});

screens.characters = () => ({
  title: "Characters",
  html: `
    <div class="search">${ICON.search}<input id="q" type="search" placeholder="Search characters" value="${esc(ui.charQuery)}" autocomplete="off"></div>
    <div class="seg">${["All", "Romance", "Townsfolk"].map(k => `<button data-kind="${esc(k)}" class="${k === state.charKind ? "on" : ""}">${esc(k)}</button>`).join("")}</div>
    <div id="results"></div>
    ${foot()}`,
  bind(main) {
    const update = () => {
      const q = norm(ui.charQuery.trim());
      const list = [...V.values()].filter(v => (state.charKind === "All" || v.romance === (state.charKind !== "Townsfolk")) && norm(v.name).includes(q));
      $("#results", main).innerHTML = list.length ? `<div class="people">${list.map(v => `<a class="person" href="#/character/${v.id}">
          <img src="img/${esc(v.img)}" alt="" loading="lazy"><b>${esc(v.name)}</b><small>${colorDot(v.color)}${esc(v.birthday)}</small></a>`).join("")}</div>`
        : `<div class="list"><div class="empty">${V.size ? "No characters match." : "Couldn't load the characters. Try again when you're online."}</div></div>`;
    };
    $("#q", main).oninput = e => { ui.charQuery = e.target.value; update(); };
    main.querySelectorAll("[data-kind]").forEach(b => b.onclick = () => {
      state.charKind = b.dataset.kind; save();
      main.querySelectorAll("[data-kind]").forEach(x => x.classList.toggle("on", x === b));
      update();
    });
    update();
  },
});

function requestCard(q) {
  const reward = q.recipe ? `<a class="ing" href="#/recipe/${q.recipe}">${imgOf(q.recipe) ? `<img src="img/${esc(imgOf(q.recipe))}" alt="" loading="lazy">` : ""}${esc(nameOf(q.recipe))} recipe</a>`
    : `<b>${esc(q.reward)}</b>`;
  return `<div class="slot req"><div class="when">${q.hearts ? `<span class="hearts">${heartsLabel(q)}</span>` : esc(q.unlock)}</div>
    <div class="req-main"><div class="row-title">${esc(q.title)}</div><div class="req-task">${esc(q.task)}</div>
    ${q.steps.length ? `<ul>${q.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
    <div class="reward"><span>Reward</span> ${reward}</div></div></div>`;
}

screens.character = id => {
  const v = V.get(id);
  if (!v) return notFound();
  const g = v.gifts;
  const hearts = v.requests.filter(q => q.hearts), other = v.requests.filter(q => !q.hearts);
  const bad = [...g.disliked, ...g.hated, ...g.mostHated];
  const kinds = ids => {
    const ks = giftKinds(ids);
    return ks.length ? `<div class="chips wrap">${ks.map(([k, n, t]) => `<span class="chip kind">${esc(k)} <span class="n">${n === t ? "all" : `${n} of ${t}`}</span></span>`).join("")}</div>`
      : `<p class="hint" style="margin:0">No whole category. See the full list.</p>`;
  };
  const full = (label, ids) => ids?.length ? `<details class="others"><summary>${label} (${ids.length})</summary><div class="chips wrap gift-list">${ids.map(giftChip).join("")}</div></details>` : "";
  return {
    title: v.name,
    back: true,
    html: `
      <div class="hero">
        <div class="pic portrait"><img src="img/${esc(v.img)}" alt=""></div>
        <h2>${esc(v.name)}</h2>
        <div class="pills"><span class="pill">Birthday: ${esc(v.birthday)}</span>${v.romance ? `<span class="pill hot">${ICON.heart.replace("<svg", '<svg class="flame"')} Marriage candidate</span>` : ""}</div>
        ${/\w/.test(v.job) ? `<div class="base">${esc(v.job)}</div>` : ""}
      </div>
      <div class="cols"><div class="col">
      <div class="section-title">Favorites</div>
      <div class="card facts">
        <div class="fact"><div class="k">Favorite gift</div><div class="v">${g.favorite.map(giftChip).join("")}</div></div>
        <div class="fact"><div class="k">Favorite color</div><div class="v color">${colorDot(v.color)}${esc(v.color)}</div></div>
      </div>
      ${hearts.length ? `<div class="section-title">Heart requests</div><div class="card">${hearts.map(requestCard).join("")}</div>` : ""}
      ${other.length ? `<div class="section-title">${hearts.length ? "Other requests" : "Requests"}</div><div class="card">${other.map(requestCard).join("")}</div>` : ""}
      </div><div class="col">
      <div class="section-title">Loves <span class="count">${g.loved.length}</span></div>
      <div class="card"><div class="chips wrap gift-list">${g.loved.slice(0, 24).map(giftChip).join("")}</div>${g.loved.length > 24 ? full("All loved gifts", g.loved) : ""}</div>
      <div class="section-title">Generally likes</div>
      <div class="card">${kinds([...g.favorite, ...g.loved, ...g.liked])}${full("All liked gifts", g.liked)}</div>
      <div class="section-title">Generally dislikes</div>
      <div class="card">${kinds(bad)}${full("Most hated", g.mostHated)}${full("Hated", g.hated)}${full("Disliked", g.disliked)}</div>
      <div class="section-title">Everything else</div>
      <div class="card">${full("Neutral gifts", g.ok)}${full("Won't accept", g.wontAccept)}</div>
      <div class="section-title">About</div>
      <div class="card"><div class="prose">${v.about.map(p => `<p>${esc(p)}</p>`).join("")}</div>
        <div class="kv"><div class="k">Home</div><div>${esc(v.home)}</div>${v.related.length ? `<div class="k">Family &amp; ties</div><div>${v.related.map(esc).join("<br>")}</div>` : ""}</div></div>
      </div></div>
      ${foot()}`,
  };
};

screens.recipes = () => ({
  title: "Recipes",
  rows: true,
  html: `
    <div id="progress">${progressCard()}</div>
    <div class="search">${ICON.search}<input id="q" type="search" placeholder="Search recipes, ingredients, trends" value="${esc(ui.recipeQuery)}" autocomplete="off"></div>
    <div class="chips">${["All", "Favorites", ...CATEGORIES].map(c => `<button class="chip${c === state.recipeCat ? " on" : ""}${c === "Favorites" ? " fav" : ""}" data-cat="${c}">${c === "Favorites" ? `${ICON.heart} Favorites <span class="n">${Object.keys(state.favs).length}</span>` : c}</button>`).join("")}</div>
    <div class="toolbar">
      <div class="select"><select id="trend" aria-label="Trend">
        <option value="">Any trend</option>
        <option value="active"${state.recipeTrend === "active" ? " selected" : ""}>🔥 Active trends (${state.active.length})</option>
        ${["Spring", "Summer", "Autumn", "Winter", "Any"].map(s => {
          const ts = D.trends.filter(t => t.season === s && t.recipes.length);
          return ts.length ? `<optgroup label="${seasonLabel(s)}">${ts.map(t => `<option value="${t.id}"${state.recipeTrend === t.id ? " selected" : ""}>${esc(t.name)}</option>`).join("")}</optgroup>` : "";
        }).join("")}
      </select></div>
      <div class="select"><select id="origin" aria-label="Where to get">
        <option value="">Anywhere</option>
        ${ORIGINS.map(o => `<option value="${esc(o)}"${state.recipeOrigin === o ? " selected" : ""}>${esc(o)}</option>`).join("")}
      </select></div>
      <div class="select"><select id="status" aria-label="Cooked">
        <option value="">Cooked or not</option>
        <option value="todo"${state.recipeStatus === "todo" ? " selected" : ""}>Not cooked yet</option>
        <option value="done"${state.recipeStatus === "done" ? " selected" : ""}>Cooked</option>
      </select></div>
      <div class="select"><select id="sort" aria-label="Sort">
        <option value="price"${state.recipeSort === "price" ? " selected" : ""}>Highest price</option>
        <option value="low"${state.recipeSort === "low" ? " selected" : ""}>Lowest price</option>
        <option value="name"${state.recipeSort === "name" ? " selected" : ""}>Name A–Z</option>
      </select></div>
      ${starSelect("star", state.star)}
    </div>
    <div id="results"></div>
    ${foot()}`,
  bind(main) {
    const update = () => {
      const ws = words(ui.recipeQuery);
      // ingredients whose name matches: a shortcut to "what is this used in"
      const phrase = searchText(ui.recipeQuery.trim());
      const ings = phrase.length < 2 ? [] : INGS.filter(x => matches(x, ws))
        .sort((a, b) => (b._search === phrase) - (a._search === phrase) || b._search.startsWith(phrase) - a._search.startsWith(phrase) || b.uses - a.uses);
      let list = D.recipes.filter(r =>
        (state.recipeCat === "All" || (state.recipeCat === "Favorites" ? isFav(r) : r.category === state.recipeCat)) &&
        (!state.recipeTrend || (state.recipeTrend === "active" ? isHot(r) : r.trends.includes(state.recipeTrend))) &&
        (!state.recipeOrigin || r.origins.includes(state.recipeOrigin)) &&
        (!state.recipeStatus || (state.recipeStatus === "done") === isCooked(r)) &&
        matches(r, ws));
      const p = r => priceAt(r.basePrice, state.star, isHot(r));
      if (state.recipeSort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
      else if (state.recipeSort === "low") list.sort((a, b) => p(a) - p(b));
      else list.sort((a, b) => p(b) - p(a));
      $("#results", main).innerHTML =
        (ings.length ? `<div class="section-title">Ingredients: see what they're used in</div>
          <div class="chips">${ings.slice(0, 8).map(x => `<a class="chip" href="${hrefOf(x.id)}">${imgOf(x.id) ? `<img src="img/${esc(imgOf(x.id))}" alt="">` : ""}${esc(x.name)} <span class="n">${x.uses}</span></a>`).join("")}</div>` : "") +
        `<div class="section-title">${list.length} recipe${list.length === 1 ? "" : "s"}</div>` +
        pagedList("recipes", list, recipeRow, state.recipeCat === "Favorites" && !Object.keys(state.favs).length
          ? "No favorites yet. Tap the heart on a recipe's page to add it here."
          : "No recipes match. Try a different search or filter.");
      bindMore(main, update);
    };
    $("#q", main).oninput = e => { ui.recipeQuery = e.target.value; ui.shown.recipes = 0; update(); };
    main.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => {
      state.recipeCat = b.dataset.cat; save(); ui.shown.recipes = 0;
      main.querySelectorAll("[data-cat]").forEach(x => x.classList.toggle("on", x === b));
      update();
    });
    $("#trend", main).onchange = e => { state.recipeTrend = e.target.value; save(); ui.shown.recipes = 0; update(); };
    $("#origin", main).onchange = e => { state.recipeOrigin = e.target.value; save(); ui.shown.recipes = 0; update(); };
    $("#status", main).onchange = e => { state.recipeStatus = e.target.value; save(); ui.shown.recipes = 0; update(); };
    $("#sort", main).onchange = e => { state.recipeSort = e.target.value; save(); update(); };
    $("#star", main).onchange = e => { state.star = e.target.value; save(); update(); };
    const bindProgress = () => {
      $("#quick", main).onclick = () => { ui.quickCheck = !ui.quickCheck; refresh(); };
    };
    const refresh = () => { $("#progress", main).innerHTML = progressCard(); bindProgress(); update(); };
    // check-off mode: tapping a row ticks it instead of opening it
    $("#results", main).addEventListener("click", e => {
      const row = e.target.closest("[data-recipe]");
      if (!ui.quickCheck || !row) return;
      e.preventDefault();
      setCooked(row.dataset.recipe, !state.cooked[row.dataset.recipe]);
      const y = scrollY; refresh(); scrollTo(0, y);
    });
    bindProgress();
    update();
  },
});

function fishProgress() {
  const done = FISH.filter(isCaught).length, total = FISH.length;
  const pct = Math.round(done / total * 100);
  return `<div class="card progress fishy">
      <div class="counter"><span>Caught <b>${done}</b> of ${total} fish</span><span class="pct">${pct}%</span></div>
      <div class="bar"><div style="width:${pct}%"></div></div>
      <div class="progress-actions">
        <button class="chip${ui.quickFish ? " on" : ""}" id="quick">${ICON.check} ${ui.quickFish ? "Check-off mode on: tap rows to tick" : "Check-off mode"}</button>
        <a class="link-btn" href="#/backup">Back up</a>
      </div>
    </div>`;
}

screens.fish = () => ({
  title: "Fish",
  html: `
    <div id="progress">${fishProgress()}</div>
    <div class="search">${ICON.search}<input id="q" type="search" placeholder="Search fish or fishing spots" value="${esc(ui.fishQuery)}" autocomplete="off"></div>
    <div class="seg">${["All", ...SEASONS].map(s => `<button data-season="${s}" class="${s === state.fishSeason ? "on" : ""}">${s}</button>`).join("")}</div>
    <div class="toolbar">
      <div class="select"><select id="spot" aria-label="Fishing spot">
        <option value="">Any spot</option>
        ${SPOTS.map(s => `<option${state.fishSpot === s ? " selected" : ""}>${esc(s)}</option>`).join("")}
      </select></div>
      <div class="select"><select id="weather" aria-label="Weather">
        <option value="">Any weather</option>
        ${["Sunny", "Cloudy", "Rainy", "Stormy", "Snowy", "Hurricane", "Blizzard"].map(w => `<option${state.fishWeather === w ? " selected" : ""}>${w}</option>`).join("")}
      </select></div>
      <div class="select"><select id="size" aria-label="Size">
        <option value="">Any size</option>
        ${FISH_SIZES.map(s => `<option${state.fishSize === s ? " selected" : ""}>${esc(s)}</option>`).join("")}
      </select></div>
      <div class="select"><select id="status" aria-label="Caught">
        <option value="">Caught or not</option>
        <option value="todo"${state.fishStatus === "todo" ? " selected" : ""}>Not caught yet</option>
        <option value="done"${state.fishStatus === "done" ? " selected" : ""}>Caught</option>
      </select></div>
      <div class="select"><select id="sort" aria-label="Sort">
        <option value="name"${state.fishSort === "name" ? " selected" : ""}>Name A–Z</option>
        <option value="price"${state.fishSort === "price" ? " selected" : ""}>Highest price</option>
        <option value="rarity"${state.fishSort === "rarity" ? " selected" : ""}>Rarest first</option>
      </select></div>
      ${starSelect("star", state.star)}
    </div>
    <div id="results"></div>
    ${foot()}`,
  bind(main) {
    const RARITY = { "Very Common": 0, "Common": 1, "Uncommon": 2, "Rare": 3 };
    const update = () => {
      const q = norm(ui.fishQuery.trim());
      const list = FISH.filter(f =>
        (state.fishSeason === "All" || (f.seasons || []).includes(state.fishSeason)) &&
        (!state.fishSpot || (f.spots || []).includes(state.fishSpot)) &&
        (!state.fishSize || fact(f, "Category") === state.fishSize) &&
        (!state.fishWeather || (fact(f, "Weather") || "").split(", ").includes(state.fishWeather)) &&
        (!state.fishStatus || (state.fishStatus === "done") === isCaught(f)) &&
        (!q || q.split(/\s+/).every(w => f._search.includes(w))));
      if (state.fishSort === "price") list.sort((a, b) => b.basePrice - a.basePrice);
      else if (state.fishSort === "rarity") list.sort((a, b) => (RARITY[fact(b, "Rarity")] ?? 9) - (RARITY[fact(a, "Rarity")] ?? 9) || a.name.localeCompare(b.name));
      else list.sort((a, b) => a.name.localeCompare(b.name));
      $("#results", main).innerHTML = `<div class="section-title">${list.length} fish</div>` +
        pagedList("fish", list, fishRow, "No fish match. Try a different search or filter.");
      bindMore(main, update);
    };
    const refresh = () => { $("#progress", main).innerHTML = fishProgress(); $("#quick", main).onclick = toggleQuick; update(); };
    const toggleQuick = () => { ui.quickFish = !ui.quickFish; refresh(); };
    $("#quick", main).onclick = toggleQuick;
    $("#q", main).oninput = e => { ui.fishQuery = e.target.value; update(); };
    main.querySelectorAll("[data-season]").forEach(b => b.onclick = () => {
      state.fishSeason = b.dataset.season; save();
      main.querySelectorAll("[data-season]").forEach(x => x.classList.toggle("on", x === b));
      update();
    });
    for (const [sel, key] of [["#spot", "fishSpot"], ["#weather", "fishWeather"], ["#size", "fishSize"], ["#status", "fishStatus"], ["#sort", "fishSort"], ["#star", "star"]])
      $(sel, main).onchange = e => { state[key] = e.target.value; save(); update(); };
    $("#results", main).addEventListener("click", e => {
      const row = e.target.closest("[data-fish]");
      if (!ui.quickFish || !row) return;
      e.preventDefault();
      setCaught(row.dataset.fish, !state.caught[row.dataset.fish]);
      const y = scrollY; refresh(); scrollTo(0, y);
    });
    update();
  },
});

const backupCode = () => JSON.stringify({ cooked: Object.keys(state.cooked), favs: Object.keys(state.favs), caught: Object.keys(state.caught) });

/** Merge a backup (code text or file contents) into this device. Returns a message. */
function restoreBackup(textIn) {
  const data = JSON.parse(textIn);
  const cooked = (data.cooked || []).filter(id => R.has(id));
  const favs = (data.favs || []).filter(id => R.has(id));
  const caught = (data.caught || []).filter(id => I.get(id)?.isFish);
  if (!cooked.length && !favs.length && !caught.length) throw new Error("empty");
  cooked.forEach(id => setCooked(id, true));
  favs.forEach(id => setFav(id, true));
  caught.forEach(id => setCaught(id, true));
  return `Restored ${cooked.length} cooked, ${favs.length} favorite recipes and ${caught.length} caught fish.`;
}

function backupFile() {
  const day = new Date().toISOString().slice(0, 10);
  return new File([backupCode()], `grand-bazaar-backup-${day}.json`, { type: "application/json" });
}

screens.backup = () => ({
  title: "Back up progress",
  back: true,
  html: `
    <p class="hint">Your cooked recipes, favorites and caught fish are saved on this device only. To move them to another device (for example from your iPhone to your iPad), share a backup file and restore it on the other device. Restoring only <b>adds</b> ticks; it never removes any.</p>
    <div class="section-title">Easiest: backup file</div>
    <div class="card">
      <p class="hint" style="margin:0 0 .8rem"><b>On this device:</b> tap Share and choose AirDrop (to your other device) or Save to Files.<br><b>On the other device:</b> open Back up here, tap Restore from file and pick it.</p>
      <div class="btn-row">
        <button class="chip on" id="share">${ICON.share} Share backup file</button>
        <label class="chip file-btn">${ICON.upload} Restore from file<input type="file" id="file" accept=".json,application/json,text/plain"></label>
      </div>
      <div class="hint" id="file-msg" style="margin:.7rem 0 0"></div>
    </div>
    <div class="section-title">Or: copy and paste a code</div>
    <div class="card">
      <div class="field"><label for="code">Your backup code</label>
        <textarea id="code" class="code" readonly>${esc(backupCode())}</textarea></div>
      <button class="chip on" id="copy">Copy code</button> <span class="hint" id="copied"></span>
    </div>
    <div class="card">
      <div class="field"><label for="paste">Restore from a code</label>
        <textarea id="paste" class="code" placeholder="Paste a backup code here"></textarea></div>
      <button class="chip" id="restore">Restore</button> <span class="hint" id="restored"></span>
    </div>`,
  bind(main) {
    const done = (el, msg) => { $(el, main).textContent = msg; $("#code", main).value = backupCode(); };
    $("#share", main).onclick = async () => {
      const file = backupFile();
      try {
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: "Grand Bazaar Guide backup" });
          $("#file-msg", main).textContent = "Shared.";
        } else {
          // no share sheet (e.g. a desktop browser): download the file instead
          const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: file.name });
          document.body.append(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          $("#file-msg", main).textContent = `Saved ${file.name}.`;
        }
      } catch (e) {
        if (e.name !== "AbortError") $("#file-msg", main).textContent = "Couldn't share the file. Try the copy-and-paste code below.";
      }
    };
    $("#file", main).onchange = async e => {
      const f = e.target.files[0];
      if (!f) return;
      try { done("#file-msg", restoreBackup(await f.text())); }
      catch { $("#file-msg", main).textContent = "That file isn't a Grand Bazaar Guide backup."; }
      e.target.value = "";
    };
    $("#copy", main).onclick = async () => {
      const t = $("#code", main);
      try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand("copy"); }
      $("#copied", main).textContent = "Copied!";
    };
    $("#restore", main).onclick = () => {
      try { done("#restored", restoreBackup($("#paste", main).value)); }
      catch { $("#restored", main).textContent = "That code doesn't look right."; }
    };
  },
});

screens.crops = () => ({
  title: "Crops",
  html: `
    <div class="search">${ICON.search}<input id="q" type="search" placeholder="Search crops" value="${esc(ui.cropQuery)}" autocomplete="off"></div>
    <div class="seg">${["All", ...SEASONS].map(s => `<button data-season="${s}" class="${s === state.cropSeason ? "on" : ""}">${s}</button>`).join("")}</div>
    <div class="toolbar">
      ${starSelect("star", state.star)}
      <label class="toggle"><input type="checkbox" id="rare"${state.showRare ? " checked" : ""}> Rare variants</label>
    </div>
    <div id="results"></div>
    ${foot()}`,
  bind(main) {
    const update = () => {
      const q = norm(ui.cropQuery.trim());
      const list = D.crops.filter(c =>
        (state.showRare || c.kind !== "rare") &&
        (state.cropSeason === "All" || c.seasons.includes(state.cropSeason)) &&
        (!q || c._search.includes(q))).sort((a, b) => a.name.localeCompare(b.name));
      const groups = [["Crops", list.filter(c => c.kind === "crop")], ["Fruit trees", list.filter(c => c.kind === "fruit")], ["Rare variants", list.filter(c => c.kind === "rare")]];
      $("#results", main).innerHTML = list.length ? groups.filter(g => g[1].length).map(([label, items]) =>
        `<div class="section-title">${label} <span class="count">${items.length}</span></div>${pagedList("crops-" + label, items, cropRow)}`).join("")
        : `<div class="list"><div class="empty">No crops match.</div></div>`;
      bindMore(main, update);
    };
    $("#q", main).oninput = e => { ui.cropQuery = e.target.value; update(); };
    main.querySelectorAll("[data-season]").forEach(b => b.onclick = () => {
      state.cropSeason = b.dataset.season; save();
      main.querySelectorAll("[data-season]").forEach(x => x.classList.toggle("on", x === b));
      update();
    });
    $("#rare", main).onchange = e => { state.showRare = e.target.checked; save(); update(); };
    $("#star", main).onchange = e => { state.star = e.target.value; save(); update(); };
    update();
  },
});

screens.recipe = id => {
  const r = R.get(id);
  if (!r) return notFound();
  const hot = isHot(r);
  const trends = r.trends.map(t => T.get(t));
  const usedElsewhere = D.recipes.some(x => x.slots.some(s => s.options.includes(id)) || x.optional.includes(id));
  return {
    title: r.name,
    rows: usedElsewhere,
    back: true,
    html: `
      <div class="hero">
        <div class="pic">${r.img ? `<img src="img/${esc(r.img)}" alt="">` : ""}</div>
        <h2>${esc(r.name)}</h2>
        <div class="pills"><span class="pill">${esc(r.category)}</span>${hot ? `<span class="pill hot">${ICON.flame} Trending now</span>` : ""}</div>
        <div class="base">Base price <b>${fmt(r.basePrice)} G</b> at ★0.5</div>
        <div class="hero-actions">
          <button class="cook-btn${isCooked(r) ? " on" : ""}" id="cook">${ICON.check} ${isCooked(r) ? "Cooked" : "Mark as cooked"}</button>
          <button class="fav-btn${isFav(r) ? " on" : ""}" id="fav" aria-pressed="${isFav(r)}" aria-label="Favorite">${isFav(r) ? ICON.heart : ICON.heartOutline}</button>
          ${storeButton(id)}
        </div>
      </div>
      <div class="cols"><div class="col">
      <div class="section-title">Where to get it</div>
      <div class="card origin">
        ${askedCard(id)}
        <div class="chips wrap">${r.origins.map(o => `<a class="chip" href="#/recipes" data-origin="${esc(o)}">${esc(o)}</a>`).join("")}</div>
        <div class="learn">${(r.learn || "—").split(/\s*(?=\d+\.\s)/).map(p => `<div>${esc(p)}</div>`).join("")}</div>
      </div>
      ${trends.length ? `<div class="section-title">Trends</div><div class="chips wrap" style="margin-bottom:.3rem">${trends.map(t => trendChip(t)).join("")}</div>` : ""}
      <div class="section-title">Ingredients</div>
      <div class="card">
        ${r.slots.map((s, i) => `<div class="slot"><div class="num">${i + 1}</div><div class="opts">${s.qty > 1 ? `<b>${s.qty}×</b>` : ""}${s.options.map(ingChip).join(`<span class="or">or</span>`)}</div></div>`).join("")}
      </div>
      ${r.optional.length ? `<div class="section-title">Optional <span class="count">adapt recipe for better quality</span></div>
        <div class="card"><div class="chips wrap">${r.optional.map(ingChip).join("")}</div></div>` : ""}
      </div><div class="col">
      <div class="section-title">Sell price by quality</div>
      <div class="card">${priceTable(r.basePrice, r)}</div>
      <div class="section-title">Details</div>
      <div class="card kv">
        ${r.effect ? `<div class="k">Effect</div><div>${esc(r.effect)}</div>` : ""}
        ${r.stamina ? `<div class="k">Stamina</div><div>+${fmt(r.stamina)} at ★0.5</div>` : ""}
        ${r.buyPrice ? `<div class="k">Recipe cost</div><div>${fmt(r.buyPrice)} G</div>` : ""}
      </div>
      ${usedElsewhere ? `<div class="section-title" style="margin-top:1.6rem">Used in other recipes</div>${usageSections(id)}` : ""}
      </div></div>
      ${foot()}`,
    bind(main) {
      bindMore(main, () => render(true));
      $("#cook", main).onclick = () => { setCooked(id, !isCooked(r)); render(true); };
      $("#fav", main).onclick = () => { setFav(id, !isFav(r)); render(true); };
      // tapping an origin tag opens Recipes filtered to it
      main.querySelectorAll("[data-origin]").forEach(a => a.onclick = () => {
        state.recipeOrigin = a.dataset.origin; state.recipeCat = "All"; state.recipeTrend = ""; state.recipeStatus = ""; ui.recipeQuery = ""; save();
        ui.shown.recipes = 0;
      });
    },
  };
};

screens.crop = id => {
  const c = C.get(id);
  if (!c) return notFound();
  const hot = isHot(c);
  const trends = c.trends.map(t => T.get(t));
  const kind = c.kind === "rare" ? "Rare variant" : c.kind === "fruit" ? "Fruit tree" : "Crop";
  const byPrice = ids => ids.map(x => R.get(x)).filter(Boolean).sort((a, b) => b.basePrice - a.basePrice);
  const via = byPrice(c.usedInVia || []);
  const products = (c.processedInto || []).filter(p => p.id);
  const fact = (k, v, wide) => v ? `<div class="fact${wide ? " wide" : ""}"><div class="k">${k}</div><div class="v">${v}</div></div>` : "";
  return {
    title: c.name,
    back: true,
    rows: true,
    html: `
      <div class="hero">
        <div class="pic">${c.img ? `<img src="img/${esc(c.img)}" alt="">` : ""}</div>
        <h2>${esc(c.name)}</h2>
        <div class="pills"><span class="pill">${kind}</span>${c.seasons.map(s => `<span class="pill season s-${s}">${s}</span>`).join("")}${hot ? `<span class="pill hot">${ICON.flame} Trending now</span>` : ""}</div>
        <div class="base">Base price <b>${fmt(c.basePrice)} G</b> at ★0.5</div>
        <div class="hero-actions">${storeButton(id)}</div>
      </div>
      <div class="cols wide-left"><div class="col">
      <div class="card facts">
        ${fact(c.kind === "fruit" ? "Seedling" : "Seeds", c.seedPrice ? `${fmt(c.seedPrice)} G` : "")}
        ${fact("Grow time", esc(c.growText || ""))}
        ${fact("Regrows", esc(c.regrow || ""))}
        ${fact("Yield", esc(c.yield || ""))}
        ${fact("Where to buy", esc(c.seedShop || ""), true)}
        ${c.variantOf ? fact("Rare variant of", `<a href="#/crop/${c.variantOf}" style="color:var(--accent)">${esc(nameOf(c.variantOf))} ›</a>`, true) : ""}
        ${c.rareVariant && C.has(c.rareVariant) ? fact("Rare variant", `<a href="#/crop/${c.rareVariant}" style="color:var(--accent)">${esc(nameOf(c.rareVariant))} ›</a>`, true) : ""}
      </div>
      ${trends.length ? `<div class="section-title">Trends</div><div class="chips wrap" style="margin-bottom:.3rem">${trends.map(t => trendChip(t)).join("")}</div>` : ""}
      ${products.length ? `<div class="section-title">Windmill</div>
        <div class="card"><div class="chips wrap">${products.map(p => `${ingChip(p.id)}<span class="or">${esc(p.windmill)}</span>`).join("")}</div></div>` : ""}
      <div class="section-title">Sell price by quality</div>
      <div class="card">${priceTable(c.basePrice, c)}</div>
      </div><div class="col">
      ${usageSections(id)}
      ${via.length ? `<div class="section-title">Used via windmill <span class="count">${via.length}</span></div>${pagedList("via-" + id, via, recipeRow)}` : ""}
      </div></div>
      ${foot()}`,
    bind: main => bindMore(main, () => render(true)),
  };
};

screens.item = id => {
  const it = I.get(id);
  if (!it) return notFound();
  const facts = (it.facts || []).filter(([k]) => k !== "Category");
  const category = (it.facts || []).find(([k]) => k === "Category")?.[1];
  const makes = MAKES.get(id) || [];
  const hasPrices = it.basePrice && !it.noQuality;
  return {
    title: it.name,
    back: true,
    rows: true,
    html: `
      <div class="hero">
        <div class="pic">${it.img ? `<img src="img/${esc(it.img)}" alt="">` : ""}</div>
        <h2>${esc(it.name)}</h2>
        <div class="pills"><span class="pill">${esc(category || "Ingredient")}</span>${(it.isFish ? it.seasons || [] : []).map(s => `<span class="pill season s-${s}">${s}</span>`).join("")}${isHot(it) ? `<span class="pill hot">${ICON.flame} Trending now</span>` : ""}</div>
        ${it.basePrice ? `<div class="base">${it.noQuality ? "Sells for" : "Base price"} <b>${fmt(it.basePrice)} G</b>${it.noQuality ? " (no star quality)" : " at ★0.5"}</div>` : ""}
        <div class="hero-actions">${it.isFish ? `<button class="cook-btn caught${isCaught(it) ? " on" : ""}" id="caught">${ICON.check} ${isCaught(it) ? "Caught" : "Mark as caught"}</button>` : ""}${storeButton(id)}</div>
      </div>
      ${it.trends?.length ? `<div class="section-title">Trends</div><div class="chips wrap" style="margin-bottom:.3rem">${it.trends.map(t => trendChip(T.get(t))).join("")}</div>` : ""}
      <div class="cols wide-left"><div class="col">
      <div class="section-title">How to get it</div>
      <div class="card how">
        ${it.about?.length ? `<div class="prose">${it.about.map(p => `<p>${esc(p)}</p>`).join("")}</div>` : ""}
        ${facts.length ? `<div class="facts">${facts.map(([k, v]) => `<div class="fact${v.length > 24 ? " wide" : ""}"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div></div>`).join("")}</div>` : ""}
        ${it.spots?.length ? `<div class="facts" style="margin-top:.6rem"><div class="fact wide"><div class="k">Fishing spot${it.spots.length > 1 ? "s" : ""}</div><div class="v">${it.spots.map(esc).join(", ")}</div></div></div>` : ""}
        ${!it.about?.length && !facts.length ? `<div class="empty">The wiki doesn't say.</div>` : ""}
      </div>
      ${it.inputs?.length ? `<div class="section-title">Made from</div>
        <div class="card">${it.inputs.map((s, i) => `<div class="slot"><div class="num">${i + 1}</div><div class="opts">${s.qty > 1 ? `<b>${s.qty}×</b>` : ""}${s.options.map(ingChip).join(`<span class="or">or</span>`)}</div></div>`).join("")}</div>`
        : it.madeFrom?.length ? `<div class="section-title">Made at the windmill from</div>
        <div class="card"><div class="chips wrap">${it.madeFrom.map(m => `${ingChip(m.crop)}<span class="or">${esc(m.windmill)}</span>`).join("")}</div></div>` : ""}
      ${makes.length ? `<div class="section-title">Used to make</div><div class="card"><div class="chips wrap">${makes.map(ingChip).join("")}</div></div>` : ""}
      ${BASE.has(id) ? `<p class="hint" style="text-align:center">Upgraded version of ${ingChip(BASE.get(id))}</p>` : ""}
      ${hasPrices ? `<div class="section-title">Sell price by quality</div><div class="card">${priceTable(it.basePrice, it)}</div>` : ""}
      </div><div class="col">
      ${(makes.length || it.isFish) && !it.usedIn.length && !it.usedInOptional.length ? "" : usageSections(id)}
      </div></div>
      ${foot()}`,
    bind(main) {
      bindMore(main, () => render(true));
      $("#caught", main)?.addEventListener("click", () => { setCaught(id, !isCaught(it)); render(true); });
    },
  };
};

screens.trend = id => {
  const t = T.get(id);
  if (!t) return notFound();
  const on = state.active.includes(id);
  const canPick = t.season === "Any" || t.season === state.season;
  const recipes = t.recipes.map(x => R.get(x)).sort((a, b) => b.basePrice - a.basePrice);
  const crops = t.crops.map(x => C.get(x)).sort((a, b) => b.basePrice - a.basePrice);
  const fish = (t.fish || []).map(x => I.get(x)).filter(Boolean).sort((a, b) => b.basePrice - a.basePrice);
  return {
    title: t.name,
    back: true,
    rows: true,
    html: `
      <div class="hero">
        <h2>${esc(t.name)}</h2>
        <div class="pills"><span class="pill season s-${t.season}">${seasonLabel(t.season)}</span>${t.group ? `<span class="pill">${esc(t.group)}</span>` : ""}${on ? `<span class="pill hot">${ICON.flame} Active</span>` : ""}</div>
      </div>
      ${canPick ? `<button class="chip trend${on ? " on" : ""}" id="toggle" style="margin:0 auto 1rem;display:flex">${on ? ICON.flame + " Active this month (tap to remove)" : "Mark as active this month"}</button>`
                : `<p class="hint" style="text-align:center">Only appears in ${t.season}. Your trends page is set to ${state.season}.</p>`}
      <div class="toolbar">${starSelect("star", state.star)}</div>
      ${recipes.length ? `<div class="section-title">Recipes <span class="count">${recipes.length}</span></div>${pagedList("tr-" + id, recipes, recipeRow)}` : ""}
      ${crops.length ? `<div class="section-title">Crops <span class="count">${crops.length}</span></div>${pagedList("tc-" + id, crops, cropRow)}` : ""}
      ${fish.length ? `<div class="section-title">Fish <span class="count">${fish.length}</span></div>${pagedList("tf-" + id, fish, fishRow)}` : ""}
      ${t.otherCount ? `<p class="hint" style="text-align:center;margin-top:1rem">Plus ${t.otherCount} other item${t.otherCount === 1 ? "" : "s"} (bugs, goods and so on) that aren't in this app.</p>` : ""}
      ${foot()}`,
    bind(main) {
      $("#toggle", main)?.addEventListener("click", () => {
        state.active = on ? state.active.filter(x => x !== id) : [...state.active, id];
        save(); render(true);
      });
      bindStar(main);
      bindMore(main, () => render(true));
    },
  };
};

screens.calc = () => ({
  title: "Price Calculator",
  html: `
    <p class="hint">Work out the price of any item from its ★0.5 base price.</p>
    <div class="card">
      <div class="field"><label for="base">Base price (★0.5)</label><input id="base" type="number" inputmode="numeric" min="0" placeholder="e.g. 1458" value="${esc(state.calcBase)}"></div>
      <div class="field"><label for="cstar">Quality</label>${starSelect("cstar", state.calcStar).replace(/Price at /g, "")}</div>
      <label class="toggle"><input type="checkbox" id="ctrend"${state.calcTrend ? " checked" : ""}> In an active trend (×${D.trendBonus})</label>
    </div>
    <div class="card calc-result"><div class="price" id="cprice">—</div><div class="detail" id="cdetail">Enter a base price.</div></div>
    <div class="card" id="ctable"></div>
    ${foot()}`,
  bind(main) {
    const update = () => {
      const base = parseFloat(state.calcBase);
      const ok = !isNaN(base);
      const m = D.starMultipliers[state.calcStar];
      $("#cprice", main).textContent = ok ? `${fmt(priceAt(base, state.calcStar, state.calcTrend))} G` : "—";
      $("#cdetail", main).textContent = ok ? `${fmt(base)} × ${m} (★${state.calcStar})${state.calcTrend ? ` × ${D.trendBonus} (trend)` : ""}, rounded down` : "Enter a base price.";
      $("#ctable", main).innerHTML = ok ? priceTable(base, { trends: ["any"] }, state.calcStar, state.calcTrend)
        : `<div class="empty">The full table appears here.</div>`;
    };
    $("#base", main).oninput = e => { state.calcBase = e.target.value; save(); update(); };
    $("#cstar", main).onchange = e => { state.calcStar = e.target.value; save(); update(); };
    $("#ctrend", main).onchange = e => { state.calcTrend = e.target.checked; save(); update(); };
    update();
  },
});

screens.credits = () => ({
  title: "Credits",
  back: true,
  html: `
    <div class="card prose">
      <p><b>Grand Bazaar Guide</b> is an unofficial fan tool for <i>Story of Seasons: Grand Bazaar</i>. It isn't affiliated with Marvelous Inc. or XSEED Games.</p>
      <p><b>Recipes, crops, ingredients, trends, characters, requests, gift preferences and pictures</b> come from <a href="${esc(D.source.url)}" target="_blank" rel="noopener">StratsWiki</a>, by its contributors (collected ${esc(D.source.scraped)}).</p>
      <p><b>Star-quality price curve:</b> the r/storyofseasons post "Yellow Brooch value growth from level 0.5 to 7.0".</p>
      <p><i>Story of Seasons: Grand Bazaar</i> © Marvelous Inc. Game names and images belong to their owners.</p>
    </div>`,
});

function notFound() {
  return { title: "Not found", back: true, html: `<div class="empty"><div class="big">🧺</div>That page doesn't exist.</div>` };
}

/* ---------- shared bindings ---------- */
function bindStar(main) {
  const s = $("#star", main);
  if (s) s.onchange = e => { state.star = e.target.value; save(); render(true); };
}
function bindMore(main, rerender) {
  main.querySelectorAll("[data-more]").forEach(b => b.onclick = () => {
    const k = b.dataset.more;
    ui.shown[k] = (ui.shown[k] || PAGE) + PAGE;
    rerender();
  });
}

/* ---------- router ---------- */
// bottom tabs, each with the screens inside it (shown as sub-tabs under the title)
const TABS = [
  ["trends", "Trends", [["trends", "This month"], ["calc", "Calculator"]]],
  ["recipes", "Recipes", [["recipes", "Recipes"], ["cook", "What can I cook?"], ["tea", "Tea"], ["ingredients", "Lookup"]]],
  ["crops", "Crops", [["crops", "Crops"]]],
  ["fish", "Fish", [["fish", "Fish"]]],
  ["characters", "Characters", [["characters", "Characters"]]],
];
const scrollMemory = {};
history.scrollRestoration = "manual"; // otherwise Back moves the page before its position is saved
let currentHash = "";

function render(keepScroll = false) {
  const hash = location.hash || "#/trends";
  const [, name = "trends", arg] = hash.split("/");
  const screen = screens[name] ? screens[name](decodeURIComponent(arg || "")) : notFound();
  const tab = name === "item" && I.get(decodeURIComponent(arg || ""))?.isFish ? "fish"
    : { recipe: "recipes", crop: "crops", item: "recipes", character: "characters", trend: "trends", credits: null, backup: null }[name] ?? TABS.find(([, , subs]) => subs.some(([k]) => k === name))?.[0];
  const subs = TABS.find(([k]) => k === tab)?.[2] || [];
  const isSub = subs.length > 1 && subs.some(([k]) => k === name);
  if (isSub && state.sub[tab] !== name) { state.sub[tab] = name; save(); }

  if (!keepScroll && currentHash) scrollMemory[currentHash] = scrollY;
  const y = keepScroll ? scrollY : (scrollMemory[hash] || 0);
  currentHash = hash;

  document.title = `${screen.title} · Grand Bazaar Guide`;
  $("#app").innerHTML = `
    <header class="topbar">${screen.back ? `<button class="back" aria-label="Back" onclick="history.length > 1 ? history.back() : location.hash = '#/trends'">${ICON.back}</button>` : ""}<h1>${esc(screen.title)}</h1>${
      screen.rows ? `<button class="topbtn${state.showIng ? " on" : ""}" id="showIng" aria-pressed="${state.showIng}">${ICON.ings}<span>Ingredients</span></button>` : ""}${
      isSub ? `<nav class="subtabs">${subs.map(([k, label]) => `<a href="#/${k}" class="${k === name ? "on" : ""}">${label}</a>`).join("")}</nav>` : ""}</header>
    <main>${screen.html}</main>
    <nav class="tabbar">${TABS.map(([k, label]) => `<a href="#/${state.sub[k] || k}" class="${k === tab ? "on" : ""}">${ICON[k]}${esc(label)}</a>`).join("")}</nav>`;
  screen.bind?.($("main"));
  $("#showIng")?.addEventListener("click", () => { state.showIng = !state.showIng; save(); render(true); });
  scrollTo(0, y);
}

addEventListener("hashchange", () => render());
// links inside a page open at the top; Back and the tabs return to where you were
document.addEventListener("click", e => {
  const b = e.target.closest?.("[data-store]");
  if (!b) return;
  e.preventDefault(); // the small buttons sit inside a link to the ingredient
  const id = b.dataset.store, on = !state.pantry[id];
  if (on) state.pantry[id] = true; else delete state.pantry[id];
  save();
  document.querySelectorAll(`[data-store="${id}"]`).forEach(x => {
    x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); x.innerHTML = storeInner(on, x.classList.contains("store-mini"));
  });
});

document.addEventListener("click", e => {
  const a = e.target.closest?.('main a[href^="#/"]');
  if (a) delete scrollMemory[a.getAttribute("href")];
});

/* ---------- start ---------- */
Promise.all([
  fetch("data/data.json").then(r => r.json()),
  // the rest of the app still works if the characters can't be loaded
  fetch("data/villagers.json").then(r => r.json()).catch(() => ({ villagers: [], items: {} })),
])
  .then(([data, people]) => { index(data, people); render(); })
  .catch(err => {
    $("#app").innerHTML = `<main><div class="empty"><div class="big">😿</div>Couldn't load the recipe data.<br><small>${esc(err.message)}</small></div></main>`;
  });

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js");
  // the browser can stop the picture download partway, so carry on each time the app opens
  navigator.serviceWorker.ready.then(reg => reg.active.postMessage("cache-images"));
}
