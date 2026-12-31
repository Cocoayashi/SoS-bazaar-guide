// One trend.
import { $, esc } from "../util.js";
import { ICON } from "../icons.js";
import { state, save } from "../state.js";
import { R, C, I, T, baseOf, sellPrice, isHot, seasonLabel } from "../data.js";
import { notFound, render } from "../router.js";
import { starSelect, pagedList, foot, bindStar, bindMore } from "../ui/parts.js";
import { recipeRow, cropRow, catchRow, goodRow } from "../ui/rows.js";

export const trendScreen = id => {
  const t = T.get(id);
  if (!t) return notFound();
  const on = state.active.includes(id);
  const canPick = t.season === "Any" || t.season === state.season;
  const recipes = t.recipes.map(x => R.get(x)).sort((a, b) => b.basePrice - a.basePrice);
  const crops = t.crops.map(x => C.get(x)).sort((a, b) => baseOf(b) - baseOf(a));
  const price = x => sellPrice(x, state.star, isHot(x)) || 0; // the price shown on the row: some goods have no star quality
  const goods = t.goods.map(x => I.get(x)).sort((a, b) => price(b) - price(a));
  const fish = (t.fish || []).map(x => I.get(x)).filter(Boolean).sort((a, b) => b.basePrice - a.basePrice);
  const bugs = t.bugs.map(x => I.get(x)).sort((a, b) => b.basePrice - a.basePrice);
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
      ${fish.length ? `<div class="section-title">Fish <span class="count">${fish.length}</span></div>${pagedList("tf-" + id, fish, catchRow)}` : ""}
      ${bugs.length ? `<div class="section-title">Bugs <span class="count">${bugs.length}</span></div>${pagedList("tb-" + id, bugs, catchRow)}` : ""}
      ${goods.length ? `<div class="section-title">Goods <span class="count">${goods.length}</span></div>${pagedList("tg-" + id, goods, goodRow)}` : ""}
      ${t.otherCount ? `<p class="hint" style="text-align:center;margin-top:1rem">Plus ${t.otherCount} other item${t.otherCount === 1 ? "" : "s"} (goods and so on) that aren't in this app.</p>` : ""}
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
