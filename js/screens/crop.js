// One crop or fruit.
import { esc, fmt } from "../util.js";
import { ICON } from "../icons.js";
import { R, C, T, nameOf, isHot } from "../data.js";
import { notFound, render } from "../router.js";
import { trendChip, ingChip, priceTable, pagedList, foot, bindMore } from "../ui/parts.js";
import { recipeRow } from "../ui/rows.js";
import { storeButton } from "../ui/storage-button.js";
import { usageSections } from "../ui/usage-list.js";

export const cropScreen = id => {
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
