// List rows: recipes, crops, catches (fish and bugs) and ingredients.
import { esc, fmt } from "../util.js";
import { ICON } from "../icons.js";
import { state, isCaught, isCooked, isFav } from "../state.js";
import { T, BASE, MAKES, fact, nameOf, imgOf, hrefOf, isHot, isBranded, priceAt, sellPrice } from "../data.js";
import { thumb, dots, starLabel } from "./parts.js";
import { storeButton } from "./storage-button.js";
import { craftButton } from "./craft-button.js";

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
export function recipeRow(r, note, extra = "") {
  const hot = isHot(r);
  const sub = [...new Set([r.category, ...r.trends.filter(t => state.active.includes(t)).map(t => T.get(t).name)]), ...(note ? [note] : [])].join(" · ");
  const done = isCooked(r);
  return `<a class="row${done ? " cooked" : ""}" href="#/recipe/${r.id}" data-recipe="${r.id}"><div class="thumb">${r.img ? `<img src="img/${esc(r.img)}" alt="" loading="lazy">` : ""}${done ? `<span class="tick" title="Cooked">${ICON.check}</span>` : ""}</div>
    <div class="row-main"><div class="row-title">${esc(r.name)}${isFav(r) ? `<span class="fav-mark" title="Favorite">${ICON.heart}</span>` : ""}</div><div class="row-sub">${hot ? ICON.flame + " " : ""}${esc(sub)}</div>${extra}${state.showIng ? ingLine(r) : ""}</div>
    <div class="row-price${hot ? " hot" : ""}">${fmt(priceAt(r.basePrice, state.star, hot))} G<small>${starLabel(state.star)}</small></div></a>`;
}

export function cropRow(c) {
  const hot = isHot(c);
  const bits = isBranded(c) ? ["Branded"] : [];
  if (c.kind === "rare") bits.push(`Rare ${c.variantOf ? "· " + esc(nameOf(c.variantOf)) : ""}`);
  else {
    if (c.seedPrice) bits.push(`Seed ${fmt(c.seedPrice)} G`);
    if (c.growDays) bits.push(`${c.growDays} days`);
    if (c.regrow && /^yes/i.test(c.regrow)) bits.push("regrows");
  }
  return `<a class="row" href="#/crop/${c.id}">${thumb(c.img)}
    <div class="row-main"><div class="row-title">${esc(c.name)}</div><div class="row-sub">${dots(c.seasons)}${hot ? ICON.flame + " " : ""}${bits.join(" · ")}</div></div>
    <div class="row-price${hot ? " hot" : ""}">${fmt(sellPrice(c, state.star, hot))} G<small>${starLabel(state.star)}</small></div></a>`;
}

export function catchRow(f) {
  const hot = isHot(f);
  const done = isCaught(f);
  const where = f.areas || f.spots || [];
  const sub = [fact(f, "Category"), fact(f, "Rarity"), where.length === 1 ? where[0] : `${where.length} ${f.isBug ? "areas" : "spots"}`].filter(Boolean).join(" · ");
  return `<a class="row${done ? " cooked" : ""}" href="#/item/${f.id}" data-catch="${f.id}"><div class="thumb">${f.img ? `<img src="img/${esc(f.img)}" alt="" loading="lazy">` : ""}${done ? `<span class="tick caught" title="Caught">${ICON.check}</span>` : ""}</div>
    <div class="row-main"><div class="row-title">${esc(f.name)}</div><div class="row-sub">${dots(f.seasons || [])}${hot ? ICON.flame + " " : ""}${esc(sub)}</div></div>
    <div class="row-price${hot ? " hot" : ""}">${fmt(priceAt(f.basePrice, state.star, hot))} G<small>${starLabel(state.star)}</small></div></a>`;
}

/** price on the right of a row, for things that may have no star quality or no price */
const rowPrice = (x, hot) => { const p = sellPrice(x, state.star, hot); return `<div class="row-price${hot ? " hot" : ""}">${p == null ? "—" : `${fmt(p)} G`}${x.noQuality || p == null ? "" : `<small>${starLabel(state.star)}</small>`}</div>`; };

/** any other item in a trend: wool, ore, cheese, bouquets... */
export function goodRow(x) {
  const hot = isHot(x);
  const sub = [isBranded(x) && "Branded", fact(x, "Made At") || fact(x, "Category") || "Item"].filter(Boolean).join(" · ");
  return `<a class="row" href="${hrefOf(x.id)}" data-good="${x.id}">${thumb(x.img)}
    <div class="row-main"><div class="row-title">${esc(x.name)}</div><div class="row-sub">${hot ? ICON.flame + " " : ""}${esc(sub)}</div></div>${rowPrice(x, hot)}</a>`;
}

/** something a windmill makes, with what it takes; a link when the item has its own page */
export function milledRow(x) {
  const hot = isHot(x), tag = x.id ? "a" : "div";
  const needs = x.inputs.map(i => `${esc(i.text)}${i.qty > 1 ? ` ×${i.qty}` : ""}`).join(", ");
  return `<${tag} class="row"${x.id ? ` href="${hrefOf(x.id)}"` : ""} data-milled="${esc(x.name)}">${thumb(x.img)}
    <div class="row-main"><div class="row-title">${esc(x.name)}</div><div class="needs">${needs}</div>
    <div class="row-sub">${hot ? ICON.flame + " " : ""}${esc(x.time)}${x.wonderstone ? " · needs Purple Wonderstone" : ""}</div></div>${rowPrice(x, hot)}${craftButton(x)}</${tag}>`;
}

export function ingRow(x) {
  const makes = MAKES.get(x.id);
  const sub = [x.kind, makes && `makes ${makes.map(nameOf).join(", ")}`].filter(Boolean).join(" · ");
  return `<a class="row" href="${hrefOf(x.id)}">${thumb(imgOf(x.id))}
    <div class="row-main"><div class="row-title">${esc(x.name)}</div><div class="row-sub">${esc(sub)}</div></div>
    <div class="row-price">${x.uses}<small>${x.uses === 1 ? "recipe" : "recipes"}</small></div>${storeButton(x.id, true)}</a>`;
}
