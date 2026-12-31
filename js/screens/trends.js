// Trends: pick this month's trends, see what sells best.
import { SEASONS, $, esc } from "../util.js";
import { ICON } from "../icons.js";
import { state, save, ui, isFav } from "../state.js";
import { D, I, T, FISH, BUGS, isHot, isBranded, baseOf, sellPrice, trendCount, trendsForSeason } from "../data.js";
import { render } from "../router.js";
import { starSelect, trendChip, pagedList, foot, bindStar, bindMore } from "../ui/parts.js";
import { recipeRow, cropRow, catchRow, goodRow } from "../ui/rows.js";

export const trendsScreen = () => {
  const list = trendsForSeason(state.season);
  const seasonal = list.filter(t => t.season !== "Any");
  const anyGroups = {};
  for (const t of list.filter(t => t.season === "Any" && trendCount(t) > t.goods.length)) (anyGroups[t.group || "Other"] ||= []).push(t);
  // trends of only goods (wool, ore, bouquets...) are tucked away to keep the picker short
  const others = list.filter(t => t.season === "Any" && trendCount(t) === t.goods.length);
  const chip = t => {
    const on = state.active.includes(t.id);
    const n = trendCount(t);
    return `<button class="chip trend${on ? " on" : ""}${n ? "" : " dim"}" data-trend="${t.id}">${on ? ICON.flame + " " : ""}${esc(t.name)}${n ? ` <span class="n">${n}</span>` : ""}</button>`;
  };

  const hotRecipes = D.recipes.filter(isHot).sort((a, b) => b.basePrice - a.basePrice);
  const hotCrops = D.crops.filter(c => isHot(c) && (state.showRare || isBranded(c) || c.kind !== "rare")).sort((a, b) => baseOf(b) - baseOf(a));
  const hotFish = FISH.filter(isHot).sort((a, b) => b.basePrice - a.basePrice);
  const hotBugs = BUGS.filter(isHot).sort((a, b) => b.basePrice - a.basePrice);
  const price = x => sellPrice(x, state.star, true) || 0; // the price shown on the row: some goods have no star quality
  const hotGoods = [...new Set(state.active.flatMap(id => T.get(id).goods))].map(id => I.get(id)).sort((a, b) => price(b) - price(a));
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
        <details class="others"${others.some(t => state.active.includes(t.id)) ? " open" : ""}><summary>More trends: dairy, wool, ore, bouquets and so on (${others.length})</summary>
          <div class="chips wrap" style="margin-top:.4rem">${others.map(chip).join("")}</div></details>
        <p class="hint" style="margin:.8rem 0 0">The number shows how many things are in each trend.</p>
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
        ${hotFish.length ? `<div class="section-title">Trending fish <span class="count">${hotFish.length}</span></div>${pagedList("hotF", hotFish, catchRow)}` : ""}
        ${hotBugs.length ? `<div class="section-title">Trending bugs <span class="count">${hotBugs.length}</span></div>${pagedList("hotB", hotBugs, catchRow)}` : ""}
        ${hotGoods.length ? `<div class="section-title">Trending goods <span class="count">${hotGoods.length}</span></div>${pagedList("hotG", hotGoods, goodRow)}` : ""}
      ` : `<div class="empty"><div class="big">🔥</div>Pick this month's trends to see what sells best.</div>`}
      </div></div>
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
