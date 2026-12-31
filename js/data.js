// The game data, loaded once at the start, and simple questions about it (names, pictures, prices, search).
import { norm } from "./util.js";
import { state } from "./state.js";

export let D, STARS, R, C, I, T, ORIGINS, FISH, SPOTS, BUGS, INGS;
export let TITLES = [];        // the game's achievements
export let SHOPS = [];
export let OUTFITS = [];
export let RANKS = [];         // the 99 bazaar ranks
export let MILLED = [];        // everything the windmills make, one entry per windmill
export let V = new Map();       // villager id -> villager
export let GIFTS = {};          // gift item id -> { name, group, img }
export const ASKED = new Map(); // recipe id -> { v, q }: the villager and request that reward it
export const BASE = new Map(); // upgraded item -> its normal version
export const MAKES = new Map(); // raw input -> ingredients made from it
export const fact = (it, k) => (it.facts || []).find(([key]) => key === k)?.[1];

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

export function index(data, people, bugs, goods, titles, ranks, shops) {
  SHOPS = shops.shops;
  OUTFITS = shops.outfits;
  RANKS = ranks.ranks.map(r => ({ ...r, name: `Rank ${r.rank}: ${r.title}` }));
  TITLES = titles.titles.map(t => ({ ...t, _search: searchText([t.name, t.group, t.how, t.reward].join(" ")) }));
  D = data;
  BUGS = bugs.critters;
  D.ingredients.push(...BUGS, ...goods.goods); // so their pages, prices and links work like any other item's
  for (const t of D.trends) {
    t.bugs = BUGS.filter(b => b.trends.includes(t.id)).map(b => b.id);
    t.goods = goods.trends[t.id] || []; // wool, ore, cheese, bouquets...
    t.otherCount -= t.bugs.length + t.goods.length;
  }
  V = new Map(people.villagers.map(v => [v.id, v]));
  GIFTS = people.items;
  for (const v of V.values()) for (const q of v.requests) if (q.recipe) ASKED.set(q.recipe, { v, q });
  STARS = Object.keys(D.starMultipliers).sort((a, b) => parseFloat(a) - parseFloat(b));
  R = new Map(D.recipes.map(x => [x.id, x]));
  C = new Map(D.crops.map(x => [x.id, x]));
  I = new Map(D.ingredients.map(x => [x.id, x]));
  T = new Map(D.trends.map(x => [x.id, x]));
  for (const t of D.trends) for (const id of t.goods) (I.get(id).trends ||= []).push(t.id);
  // windmill products get their trend and quality from their own item, when they have one
  MILLED = goods.windmill.map(x => ({ ...x, key: `${x.windmill.split(" ")[0]}:${norm(x.name).replace("+", "plus").replace(/[^a-z0-9]+/g, "-")}`.toLowerCase(), trends: I.get(x.id)?.trends || [], noQuality: I.get(x.id)?.noQuality ?? true,
    _search: searchText([x.name, x.kind, ...x.inputs.map(i => i.text)].join(" ")) }));
  const idByName = new Map(goods.goods.map(x => [x.name, x.id]));
  for (const c of D.crops) for (const p of c.processedInto || []) p.id ||= idByName.get(p.name);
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
  BUGS.sort((a, b) => a.name.localeCompare(b.name));
  for (const b of BUGS) b._search = norm([b.name, fact(b, "Category"), ...b.places.flatMap(p => [p.area, p.where])].join(" "));
  SPOTS = [...new Set(FISH.flatMap(f => f.spots || []))].sort();
  // upgrades: rare crop -> normal crop, "x-plus" -> "x"
  for (const c of D.crops) if (c.kind === "rare" && c.variantOf) BASE.set(c.id, c.variantOf);
  for (const id of [...C.keys(), ...I.keys()]) if (id.endsWith("-plus") && (C.has(id.slice(0, -5)) || I.has(id.slice(0, -5)))) BASE.set(id, id.slice(0, -5));
  // everything recipes are made from (plus raw inputs like Buckwheat), for the ingredient lookup
  const uses = new Map();
  for (const r of D.recipes) for (const id of new Set([...r.slots.flatMap(s => s.options), ...r.optional])) uses.set(id, (uses.get(id) || 0) + 1);
  // recipe ingredients, and whatever those are milled from (a Set also visits ids added on the way)
  const useful = new Set(uses.keys());
  for (const id of useful) for (const s of I.get(id)?.inputs || []) for (const o of s.options) useful.add(o);
  INGS = [...useful].map(id => ({
    id, name: nameOf(id), uses: uses.get(id) || 0, kind: ingKind(id), plus: id.endsWith("-plus") || C.get(id)?.kind === "rare", _search: searchText(nameOf(id)),
  })).sort((a, b) => a.name.localeCompare(b.name));
  // drop saved trend ids that no longer exist
  state.active = state.active.filter(id => T.has(id));
  ORIGINS = [...new Set(D.recipes.flatMap(r => r.origins))].sort((a, b) =>
    D.recipes.filter(r => r.origins.includes(b)).length - D.recipes.filter(r => r.origins.includes(a)).length);
}

/* "butter +", "butter+" and "Butter +" all mean the same item */
export const searchText = s => norm(s).replace(/\s*\+/g, "+");
export const words = q => searchText(q.trim()).split(/\s+/).filter(Boolean);
export const matches = (item, ws) => ws.every(w => item._search.includes(w));
export const ING_KINDS = ["Crops & fruit", "Tea", "Milk, eggs & dairy", "Fish", "Mushrooms & foraged", "Pantry", "Dishes"];
/** Is a lookup item in this kind? Tea leaves are in two: Tea, and Crops & fruit. */
export const inKind = (x, kind) => x.kind === kind || (kind === "Tea" && isTea(x.name));
export const SEASONAL = ["Crops & fruit", "Fish"]; // kinds that can be narrowed down by season
export const inSeason = id => state.ingSeason === "All" || (C.get(id) || I.get(id))?.seasons?.includes(state.ingSeason);

const isTea = name => /\btea\b/i.test(name); // leaves, tins and brewed teas

function ingKind(id) {
  if (C.has(id)) return "Crops & fruit";
  if (isTea(nameOf(id))) return "Tea";
  if (R.has(id)) return "Dishes";
  const it = I.get(id);
  if (it.section === "fishing-items") return "Fish";
  if (it.section === "animal-products" || /butter|cheese|yogurt|mayonnaise/i.test(it.name)) return "Milk, eggs & dairy";
  if (["mushrooms", "forageables", "bee-items"].includes(it.section)) return "Mushrooms & foraged";
  return "Pantry";
}

export const nameOf = id => (C.get(id) || I.get(id) || R.get(id) || { name: id }).name;
export const imgOf = id => (C.get(id) || I.get(id) || R.get(id) || {}).img;
export const hrefOf = id => C.has(id) ? `#/crop/${id}` : R.has(id) ? `#/recipe/${id}` : `#/item/${id}`;
export const isCatch = it => !!(it?.isFish || it?.isBug); // things you can tick off as caught
export const isHot = item => item.trends?.some(t => state.active.includes(t));
export const priceAt = (base, star, hot) => base == null ? null : Math.floor(base * D.starMultipliers[star] * (hot ? D.trendBonus : 1));
/** Only raw crops and animal products can be branded; branded ones sell for three times as much. */
export const BRAND_BONUS = 3;
export const canBrand = item => C.has(item.id) || item.section === "animal-products";
/** One brand covers the normal and the rare or "+" version, so it's saved under the normal one. */
export const brandId = item => BASE.get(item.id) || item.id;
export const isBranded = item => canBrand(item) && !!state.branded[brandId(item)];
export const baseOf = item => item.basePrice && isBranded(item) ? item.basePrice * BRAND_BONUS : item.basePrice;
/** What an item sells for: its star level only counts if it has star quality. */
export const sellPrice = (item, star, hot) => priceAt(baseOf(item), item.noQuality ? "0.5" : star, hot);
export const trendsForSeason = s => D.trends.filter(t => t.season === s || t.season === "Any");
/** how many things in this app are in a trend */
export const trendCount = t => t.recipes.length + t.crops.length + (t.fish || []).length + t.bugs.length + t.goods.length;
export const seasonLabel = s => s === "Any" ? "Any season" : s;
