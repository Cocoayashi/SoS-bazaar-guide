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
const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  flame: '<svg class="flame" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 3.5-1.6 5.3-3 7.4C7.6 11.5 7 13 7 14.6 7 18.1 9.2 21 12 21s5-2.4 5-5.8c0-2-.9-3.6-1.9-4.8-.3 1.3-1 2.3-2.1 2.8.5-3.6-.2-8.4-1-11.2z"/></svg>',
  trends: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 2.5c1 3.5-1.6 5.3-3 7.4C7.6 12 7 13.4 7 15c0 3.4 2.2 6 5 6s5-2.4 5-5.8c0-2-.9-3.6-1.9-4.8-.3 1.3-1 2.3-2.1 2.8.5-3.6-.2-8-1-10.7z"/></svg>',
  recipes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M8 7c0-1.5 1-1.5 1-3M12 7c0-1.5 1-1.5 1-3M16 7c0-1.5 1-1.5 1-3"/></svg>',
  crops: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-9"/><path d="M12 12c0-4 3-7 8-7 0 4-3 7-8 7z"/><path d="M12 14c0-3-2.5-5.5-7-5.5 0 3 2.5 5.5 7 5.5z"/></svg>',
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
}, JSON.parse(localStorage.getItem(STORE_KEY) || "{}"));
const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(state));

const ui = { recipeQuery: "", cropQuery: "", shown: {}, editTrends: false };

/* ---------- data ---------- */
let D, STARS, R, C, I, T;
const BASE = new Map(); // upgraded item -> its normal version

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

function index(data) {
  D = data;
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
  // search text for recipes
  for (const r of D.recipes) {
    const ings = r.slots.flatMap(s => s.options).concat(r.optional).map(nameOf);
    r._search = norm([r.name, r.category, ...ings, ...r.trends.map(t => T.get(t)?.name || "")].join(" "));
  }
  for (const c of D.crops) c._search = norm(c.name);
  // upgrades: rare crop -> normal crop, "x-plus" -> "x"
  for (const c of D.crops) if (c.kind === "rare" && c.variantOf) BASE.set(c.id, c.variantOf);
  for (const id of [...C.keys(), ...I.keys()]) if (id.endsWith("-plus") && (C.has(id.slice(0, -5)) || I.has(id.slice(0, -5)))) BASE.set(id, id.slice(0, -5));
  // drop saved trend ids that no longer exist
  state.active = state.active.filter(id => T.has(id));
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

function recipeRow(r, note) {
  const hot = isHot(r);
  const sub = [...new Set([r.category, ...r.trends.filter(t => state.active.includes(t)).map(t => T.get(t).name)]), ...(note ? [note] : [])].join(" · ");
  return `<a class="row" href="#/recipe/${r.id}">${thumb(r.img)}
    <div class="row-main"><div class="row-title">${esc(r.name)}</div><div class="row-sub">${hot ? ICON.flame + " " : ""}${esc(sub)}</div></div>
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

function itemRow(it) {
  return `<a class="row" href="${hrefOf(it.id)}">${thumb(it.img)}
    <div class="row-main"><div class="row-title">${esc(it.name)}</div><div class="row-sub">${esc(it.sub || "")}</div></div></a>`;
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
  const hasItems = t => t.recipes.length + t.crops.length > 0;
  const seasonal = list.filter(t => t.season !== "Any");
  const anyGroups = {};
  for (const t of list.filter(t => t.season === "Any" && hasItems(t))) (anyGroups[t.group || "Other"] ||= []).push(t);
  const empties = list.filter(t => t.season === "Any" && !hasItems(t));
  const chip = t => {
    const on = state.active.includes(t.id);
    const n = t.recipes.length + t.crops.length;
    return `<button class="chip trend${on ? " on" : ""}${n ? "" : " dim"}" data-trend="${t.id}">${on ? ICON.flame + " " : ""}${esc(t.name)}${n ? ` <span class="n">${n}</span>` : ""}</button>`;
  };

  const hotRecipes = D.recipes.filter(isHot).sort((a, b) => b.basePrice - a.basePrice);
  const hotCrops = D.crops.filter(c => isHot(c) && (state.showRare || c.kind !== "rare")).sort((a, b) => b.basePrice - a.basePrice);
  const n = state.active.length;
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
        <details class="others"${empties.some(t => state.active.includes(t.id)) ? " open" : ""}><summary>Other trends: no recipes or crops (${empties.length})</summary>
          <div class="chips wrap" style="margin-top:.4rem">${empties.map(chip).join("")}</div></details>
        <p class="hint" style="margin:.8rem 0 0">The number shows how many recipes and crops are in each trend.</p>
      </div>`;

  return {
    title: "This Month's Trends",
    html: `
      <div class="seg">${SEASONS.map(s => `<button data-season="${s}" class="${s === state.season ? "on" : ""}">${s}</button>`).join("")}</div>
      ${picker}
      ${n ? `
        <div class="toolbar">${starSelect("star", state.star)}</div>
        <div class="section-title">Best recipes to sell <span class="count">${hotRecipes.length}</span></div>
        ${pagedList("hotR", hotRecipes, recipeRow, "None of the active trends include recipes.")}
        <div class="section-title">Trending crops <span class="count">${hotCrops.length}</span></div>
        ${pagedList("hotC", hotCrops, cropRow, "None of the active trends include crops.")}
      ` : `<div class="empty"><div class="big">🔥</div>Pick this month's trends to see what sells best.</div>`}
      <div class="section-title">All trends</div>
      <div class="list">${D.trends.map(t => `<a class="row" href="#/trend/${t.id}"><div class="row-main"><div class="row-title"><span class="dot s-${t.season}" style="display:inline-block;margin-right:.45rem"></span>${esc(t.name)}</div><div class="row-sub">${seasonLabel(t.season)} · ${t.recipes.length} recipes · ${t.crops.length} crops</div></div></a>`).join("")}</div>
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
    },
  };
};

screens.recipes = () => ({
  title: "Recipes",
  html: `
    <div class="search">${ICON.search}<input id="q" type="search" placeholder="Search recipes, ingredients, trends" value="${esc(ui.recipeQuery)}" autocomplete="off"></div>
    <div class="chips">${["All", ...CATEGORIES].map(c => `<button class="chip${c === state.recipeCat ? " on" : ""}" data-cat="${c}">${c}</button>`).join("")}</div>
    <div class="toolbar">
      <div class="select"><select id="trend" aria-label="Trend">
        <option value="">Any trend</option>
        <option value="active"${state.recipeTrend === "active" ? " selected" : ""}>🔥 Active trends (${state.active.length})</option>
        ${["Spring", "Summer", "Autumn", "Winter", "Any"].map(s => {
          const ts = D.trends.filter(t => t.season === s && t.recipes.length);
          return ts.length ? `<optgroup label="${seasonLabel(s)}">${ts.map(t => `<option value="${t.id}"${state.recipeTrend === t.id ? " selected" : ""}>${esc(t.name)}</option>`).join("")}</optgroup>` : "";
        }).join("")}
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
      const q = norm(ui.recipeQuery.trim());
      let list = D.recipes.filter(r =>
        (state.recipeCat === "All" || r.category === state.recipeCat) &&
        (!state.recipeTrend || (state.recipeTrend === "active" ? isHot(r) : r.trends.includes(state.recipeTrend))) &&
        (!q || q.split(/\s+/).every(w => r._search.includes(w))));
      const p = r => priceAt(r.basePrice, state.star, isHot(r));
      if (state.recipeSort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
      else if (state.recipeSort === "low") list.sort((a, b) => p(a) - p(b));
      else list.sort((a, b) => p(b) - p(a));
      $("#results", main).innerHTML =
        `<div class="section-title">${list.length} recipe${list.length === 1 ? "" : "s"}</div>` +
        pagedList("recipes", list, recipeRow, "No recipes match. Try a different search or filter.");
      bindMore(main, update);
    };
    $("#q", main).oninput = e => { ui.recipeQuery = e.target.value; ui.shown.recipes = 0; update(); };
    main.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => {
      state.recipeCat = b.dataset.cat; save(); ui.shown.recipes = 0;
      main.querySelectorAll("[data-cat]").forEach(x => x.classList.toggle("on", x === b));
      update();
    });
    $("#trend", main).onchange = e => { state.recipeTrend = e.target.value; save(); ui.shown.recipes = 0; update(); };
    $("#sort", main).onchange = e => { state.recipeSort = e.target.value; save(); update(); };
    $("#star", main).onchange = e => { state.star = e.target.value; save(); update(); };
    update();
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
  return {
    title: r.name,
    back: true,
    html: `
      <div class="hero">
        <div class="pic">${r.img ? `<img src="img/${esc(r.img)}" alt="">` : ""}</div>
        <h2>${esc(r.name)}</h2>
        <div class="pills"><span class="pill">${esc(r.category)}</span>${hot ? `<span class="pill hot">${ICON.flame} Trending now</span>` : ""}</div>
        <div class="base">Base price <b>${fmt(r.basePrice)} G</b> at ★0.5</div>
      </div>
      ${trends.length ? `<div class="section-title">Trends</div><div class="chips wrap" style="margin-bottom:.3rem">${trends.map(t => trendChip(t)).join("")}</div>` : ""}
      <div class="section-title">Ingredients</div>
      <div class="card">
        ${r.slots.map((s, i) => `<div class="slot"><div class="num">${i + 1}</div><div class="opts">${s.qty > 1 ? `<b>${s.qty}×</b>` : ""}${s.options.map(ingChip).join(`<span class="or">or</span>`)}</div></div>`).join("")}
      </div>
      ${r.optional.length ? `<div class="section-title">Optional <span class="count">adapt recipe for better quality</span></div>
        <div class="card"><div class="chips wrap">${r.optional.map(ingChip).join("")}</div></div>` : ""}
      <div class="section-title">Sell price by quality</div>
      <div class="card">${priceTable(r.basePrice, r)}</div>
      <div class="section-title">Details</div>
      <div class="card kv">
        ${r.effect ? `<div class="k">Effect</div><div>${esc(r.effect)}</div>` : ""}
        ${r.stamina ? `<div class="k">Stamina</div><div>+${fmt(r.stamina)} at ★0.5</div>` : ""}
        <div class="k">How to learn</div><div>${esc(r.learn || "—")}</div>
        ${r.buyPrice ? `<div class="k">Recipe cost</div><div>${fmt(r.buyPrice)} G</div>` : ""}
      </div>
      ${foot()}`,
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
    html: `
      <div class="hero">
        <div class="pic">${c.img ? `<img src="img/${esc(c.img)}" alt="">` : ""}</div>
        <h2>${esc(c.name)}</h2>
        <div class="pills"><span class="pill">${kind}</span>${c.seasons.map(s => `<span class="pill season s-${s}">${s}</span>`).join("")}${hot ? `<span class="pill hot">${ICON.flame} Trending now</span>` : ""}</div>
        <div class="base">Base price <b>${fmt(c.basePrice)} G</b> at ★0.5</div>
      </div>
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
      ${usageSections(id)}
      ${products.length ? `<div class="section-title">Windmill</div>
        <div class="card"><div class="chips wrap">${products.map(p => `${ingChip(p.id)}<span class="or">${esc(p.windmill)}</span>`).join("")}</div></div>
        ${via.length ? `<div class="section-title">Used via windmill <span class="count">${via.length}</span></div>${pagedList("via-" + id, via, recipeRow)}` : ""}` : ""}
      <div class="section-title">Sell price by quality</div>
      <div class="card">${priceTable(c.basePrice, c)}</div>
      ${foot()}`,
    bind: main => bindMore(main, () => render(true)),
  };
};

screens.item = id => {
  const it = I.get(id);
  if (!it) return notFound();
  return {
    title: it.name,
    back: true,
    html: `
      <div class="hero">
        <div class="pic">${it.img ? `<img src="img/${esc(it.img)}" alt="">` : ""}</div>
        <h2>${esc(it.name)}</h2>
        <div class="pills"><span class="pill">Ingredient</span></div>
      </div>
      ${it.madeFrom?.length ? `<div class="section-title">Made at the windmill from</div>
        <div class="card"><div class="chips wrap">${it.madeFrom.map(m => `${ingChip(m.crop)}<span class="or">${esc(m.windmill)}</span>`).join("")}</div></div>` : ""}
      ${BASE.has(id) ? `<p class="hint" style="text-align:center">Upgraded version of ${ingChip(BASE.get(id))}</p>` : ""}
      ${usageSections(id)}
      ${foot()}`,
    bind: main => bindMore(main, () => render(true)),
  };
};

screens.trend = id => {
  const t = T.get(id);
  if (!t) return notFound();
  const on = state.active.includes(id);
  const canPick = t.season === "Any" || t.season === state.season;
  const recipes = t.recipes.map(x => R.get(x)).sort((a, b) => b.basePrice - a.basePrice);
  const crops = t.crops.map(x => C.get(x)).sort((a, b) => b.basePrice - a.basePrice);
  return {
    title: t.name,
    back: true,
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
      ${t.otherCount ? `<p class="hint" style="text-align:center;margin-top:1rem">Plus ${t.otherCount} other item${t.otherCount === 1 ? "" : "s"} (fish, bugs, goods and so on) that aren't in this app.</p>` : ""}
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
      <p><b>Recipes, crops, ingredients, trends and pictures</b> come from <a href="${esc(D.source.url)}" target="_blank" rel="noopener">StratsWiki</a>, by its contributors (collected ${esc(D.source.scraped)}).</p>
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
const TABS = [["trends", "Trends"], ["recipes", "Recipes"], ["crops", "Crops"], ["calc", "Calculator"]];
const scrollMemory = {};
let currentHash = "";

function render(keepScroll = false) {
  const hash = location.hash || "#/trends";
  const [, name = "trends", arg] = hash.split("/");
  const screen = screens[name] ? screens[name](decodeURIComponent(arg || "")) : notFound();
  const tab = { recipe: "recipes", crop: "crops", item: "crops", trend: "trends", credits: null }[name] ?? name;

  if (!keepScroll && currentHash) scrollMemory[currentHash] = scrollY;
  const y = keepScroll ? scrollY : (scrollMemory[hash] || 0);
  currentHash = hash;

  document.title = `${screen.title} · Grand Bazaar Guide`;
  $("#app").innerHTML = `
    <header class="topbar">${screen.back ? `<button class="back" aria-label="Back" onclick="history.length > 1 ? history.back() : location.hash = '#/trends'">${ICON.back}</button>` : ""}<h1>${esc(screen.title)}</h1></header>
    <main>${screen.html}</main>
    <nav class="tabbar">${TABS.map(([k, label]) => `<a href="#/${k}" class="${k === tab ? "on" : ""}">${ICON[k]}${label}</a>`).join("")}</nav>`;
  screen.bind?.($("main"));
  scrollTo(0, y);
}

addEventListener("hashchange", () => render());

/* ---------- start ---------- */
fetch("data/data.json")
  .then(r => r.json())
  .then(data => { index(data); render(); })
  .catch(err => {
    $("#app").innerHTML = `<main><div class="empty"><div class="big">😿</div>Couldn't load the recipe data.<br><small>${esc(err.message)}</small></div></main>`;
  });

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js");
}
