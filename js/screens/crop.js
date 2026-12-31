// One crop or fruit.
import { esc, fmt } from "../util.js";
import { ICON } from "../icons.js";
import { R, C, I, T, MAKES, fact, nameOf, isHot } from "../data.js";
import { notFound, render } from "../router.js";
import { trendChip, pagedList, foot, bindMore } from "../ui/parts.js";
import { recipeRow } from "../ui/rows.js";
import { priceCard } from "../ui/price-card.js";
import { storeButton } from "../ui/storage-button.js";
import { usageSections } from "../ui/usage-list.js";
import { windmillGroups } from "../ui/windmill-groups.js";

export const cropScreen = id => {
  const c = C.get(id);
  if (!c) return notFound();
  const hot = isHot(c);
  const trends = c.trends.map(t => T.get(t));
  const kind = c.kind === "rare" ? "Rare variant" : c.kind === "fruit" ? "Fruit tree" : "Crop";
  const byPrice = ids => ids.map(x => R.get(x)).filter(Boolean).sort((a, b) => b.basePrice - a.basePrice);
  const via = byPrice(c.usedInVia || []);
  // what the wiki's crop page lists, plus anything else that needs it (perfume, pickles...)
  const products = (c.processedInto || []).filter(p => p.id);
  for (const made of MAKES.get(id) || []) if (!products.some(p => p.id === made)) products.push({ id: made });
  const box = (k, v, wide) => v ? `<div class="fact${wide ? " wide" : ""}"><div class="k">${k}</div><div class="v">${v}</div></div>` : "";
  return {
    title: c.name,
    back: true,
    rows: true,
    html: `
      <div class="cols detail wide-left"><div class="col">
      <div class="hero">
        <div class="pic">${c.img ? `<img src="img/${esc(c.img)}" alt="">` : ""}</div>
        <h2>${esc(c.name)}</h2>
        <div class="pills"><span class="pill">${kind}</span>${c.seasons.map(s => `<span class="pill season s-${s}">${s}</span>`).join("")}${hot ? `<span class="pill hot">${ICON.flame} Trending now</span>` : ""}</div>
        <div class="base">Base price <b>${fmt(c.basePrice)} G</b> at ★0.5</div>
        <div class="hero-actions">${storeButton(id)}</div>
      </div>
      <div class="card facts">
        ${box(c.kind === "fruit" ? "Seedling" : "Seeds", c.seedPrice ? `${fmt(c.seedPrice)} G` : "")}
        ${box("Grow time", esc(c.growText || ""))}
        ${box("Regrows", esc(c.regrow || ""))}
        ${box("Yield", esc(c.yield || ""))}
        ${box("Where to buy", esc(c.seedShop || ""), true)}
        ${c.variantOf ? box("Rare variant of", `<a href="#/crop/${c.variantOf}" style="color:var(--accent)">${esc(nameOf(c.variantOf))} ›</a>`, true) : ""}
        ${c.rareVariant && C.has(c.rareVariant) ? box("Rare variant", `<a href="#/crop/${c.rareVariant}" style="color:var(--accent)">${esc(nameOf(c.rareVariant))} ›</a>`, true) : ""}
      </div>
      ${trends.length ? `<div class="section-title">Trends</div><div class="chips wrap" style="margin-bottom:.3rem">${trends.map(t => trendChip(t)).join("")}</div>` : ""}
      ${products.length ? `<div class="section-title">Windmill</div>
        <div class="card">${windmillGroups(products.map(p => [p.id, fact(I.get(p.id), "Made At") || p.windmill]))}</div>` : ""}
      <div class="section-title">Sell price by quality</div>
      ${priceCard(c)}
      </div><div class="col">
      ${usageSections(id)}
      ${via.length ? `<div class="section-title">Used via windmill <span class="count">${via.length}</span></div>${pagedList("via-" + id, via, recipeRow)}` : ""}
      </div></div>
      ${foot()}`,
    bind: main => bindMore(main, () => render(true)),
  };
};
