// One recipe.
import { $, esc, fmt } from "../util.js";
import { ICON } from "../icons.js";
import { state, save, ui, isCooked, isFav, setFav, setCooked } from "../state.js";
import { D, R, T, ASKED, isHot } from "../data.js";
import { notFound, render } from "../router.js";
import { trendChip, ingChip, heartsLabel, face, foot, bindMore } from "../ui/parts.js";
import { priceCard } from "../ui/price-card.js";
import { storeButton } from "../ui/storage-button.js";
import { usageSections } from "../ui/usage-list.js";

/** link from a recipe to the villager whose request rewards it */
function askedCard(id) {
  const a = ASKED.get(id);
  if (!a) return "";
  return `<a class="row asked" href="#/character/${a.v.id}">${face(a.v)}
    <div class="row-main"><div class="row-title">${esc(a.v.name)}${a.q.hearts ? ` <span class="hearts">${heartsLabel(a.q)}</span> request` : "’s request"}</div>
    <div class="row-sub">“${esc(a.q.title)}”</div></div><span class="chev">${ICON.chevron}</span></a>`;
}

/** an ingredient with a + to put it in your storage without opening its page */
const storeChip = id => ingChip(id).replace(/<\/a>$/, `${storeButton(id, true)}</a>`);

export const recipeScreen = id => {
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
      <div class="cols detail"><div class="col">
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
      <div class="section-title">Where to get it</div>
      <div class="card origin">
        ${askedCard(id)}
        <div class="chips wrap">${r.origins.map(o => `<a class="chip" href="#/recipes" data-origin="${esc(o)}">${esc(o)}</a>`).join("")}</div>
        <div class="learn">${(r.learn || "—").split(/\s*(?=\d+\.\s)/).map(p => `<div>${esc(p)}</div>`).join("")}</div>
      </div>
      ${trends.length ? `<div class="section-title">Trends</div><div class="chips wrap" style="margin-bottom:.3rem">${trends.map(t => trendChip(t)).join("")}</div>` : ""}
      <div class="section-title">Ingredients <span class="count">tap + if it's in your storage</span></div>
      <div class="card">
        ${r.slots.map((s, i) => `<div class="slot"><div class="num">${i + 1}</div><div class="opts">${s.qty > 1 ? `<b>${s.qty}×</b>` : ""}${s.options.map(storeChip).join(`<span class="or">or</span>`)}</div></div>`).join("")}
      </div>
      ${r.optional.length ? `<div class="section-title">Optional <span class="count">adapt recipe for better quality</span></div>
        <div class="card"><div class="chips wrap">${r.optional.map(storeChip).join("")}</div></div>` : ""}
      </div><div class="col">
      <div class="section-title">Sell price by quality</div>
      ${priceCard(r)}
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
