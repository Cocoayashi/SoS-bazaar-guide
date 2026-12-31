// One ingredient, fish or bug (crops have their own page).
import { $, esc, fmt } from "../util.js";
import { ICON } from "../icons.js";
import { isCaught, setCaught } from "../state.js";
import { I, T, BASE, MAKES, fact, isCatch, isHot } from "../data.js";
import { notFound, render } from "../router.js";
import { trendChip, ingChip, foot, bindMore } from "../ui/parts.js";
import { priceCard } from "../ui/price-card.js";
import { storeButton } from "../ui/storage-button.js";
import { usageSections } from "../ui/usage-list.js";
import { windmillGroups } from "../ui/windmill-groups.js";

export const itemScreen = id => {
  const it = I.get(id);
  if (!it) return notFound();
  const facts = (it.facts || []).filter(([k]) => k !== "Category");
  const category = (it.facts || []).find(([k]) => k === "Category")?.[1];
  const makes = MAKES.get(id) || [];
  const prices = it.basePrice && !it.noQuality ? `<div class="section-title">Sell price by quality</div>${priceCard(it)}` : "";
  // when no recipe uses it, the prices take the right column so it isn't empty
  const uses = (makes.length || isCatch(it)) && !it.usedIn.length && !it.usedInOptional.length ? "" : usageSections(id);
  return {
    title: it.name,
    back: true,
    rows: !it.isBug,
    html: `
      <div class="cols detail wide-left"><div class="col">
      <div class="hero">
        <div class="pic">${it.img ? `<img src="img/${esc(it.img)}" alt="">` : ""}</div>
        <h2>${esc(it.name)}</h2>
        <div class="pills"><span class="pill">${esc(category || "Ingredient")}</span>${(isCatch(it) ? it.seasons || [] : []).map(s => `<span class="pill season s-${s}">${s}</span>`).join("")}${isHot(it) ? `<span class="pill hot">${ICON.flame} Trending now</span>` : ""}</div>
        ${it.basePrice ? `<div class="base">${it.noQuality ? "Sells for" : "Base price"} <b>${fmt(it.basePrice)} G</b>${it.noQuality ? " (no star quality)" : " at ★0.5"}</div>` : ""}
        <div class="hero-actions">${isCatch(it) ? `<button class="cook-btn caught${isCaught(it) ? " on" : ""}" id="caught">${ICON.check} ${isCaught(it) ? "Caught" : "Mark as caught"}</button>` : ""}${storeButton(id)}</div>
      </div>
      ${it.trends?.length ? `<div class="section-title">Trends</div><div class="chips wrap" style="margin-bottom:.3rem">${it.trends.map(t => trendChip(T.get(t))).join("")}</div>` : ""}
      <div class="section-title">${it.isBug ? "How to catch it" : "How to get it"}</div>
      <div class="card how">
        ${it.about?.length ? `<div class="prose">${it.about.map(p => `<p>${esc(p)}</p>`).join("")}</div>` : ""}
        ${facts.length ? `<div class="facts">${facts.map(([k, v]) => `<div class="fact${v.length > 24 ? " wide" : ""}"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div></div>`).join("")}</div>` : ""}
        ${it.spots?.length ? `<div class="facts" style="margin-top:.6rem"><div class="fact wide"><div class="k">Fishing spot${it.spots.length > 1 ? "s" : ""}</div><div class="v">${it.spots.map(esc).join(", ")}</div></div></div>` : ""}
        ${!it.about?.length && !facts.length ? `<div class="empty">The wiki doesn't say.</div>` : ""}
      </div>
      ${it.places?.length ? `<div class="section-title">Where to find it</div>
        <div class="card">${it.places.map(p => `<div class="place"><b>${esc(p.area)}</b><div class="hint">${esc(p.where)}</div>
          ${p.map ? `<button class="map" aria-label="Zoom the map of ${esc(p.area)}"><img src="img/${esc(p.map)}" alt="Map of ${esc(p.area)}" loading="lazy" width="1868" height="760"></button>` : ""}</div>`).join("")}
          <p class="hint" style="margin:0">Tap a map to zoom in, then drag it around. Tap again to shrink it.</p></div>` : ""}
      ${it.inputs?.length ? `<div class="section-title">Made from</div>
        <div class="card">${it.inputs.map((s, i) => `<div class="slot"><div class="num">${i + 1}</div><div class="opts">${s.qty > 1 ? `<b>${s.qty}×</b>` : ""}${s.options.map(ingChip).join(`<span class="or">or</span>`)}</div></div>`).join("")}</div>`
        : it.madeFrom?.length ? `<div class="section-title">Made at the windmill from</div>
        <div class="card">${windmillGroups(it.madeFrom.map(m => [m.crop, fact(it, "Made At") || m.windmill]))}</div>` : ""}
      ${makes.length ? `<div class="section-title">Used to make</div><div class="card">${windmillGroups(makes.map(x => [x, fact(I.get(x), "Made At")]))}</div>` : ""}
      ${BASE.has(id) ? `<p class="hint" style="text-align:center">Upgraded version of ${ingChip(BASE.get(id))}</p>` : ""}
      ${uses ? prices : ""}
      </div><div class="col">
      ${uses || prices}
      </div></div>
      ${foot()}`,
    bind(main) {
      bindMore(main, () => render(true));
      main.querySelectorAll(".map").forEach(b => b.onclick = () => b.classList.toggle("big"));
      $("#caught", main)?.addEventListener("click", () => { setCaught(id, !isCaught(it)); render(true); });
    },
  };
};
