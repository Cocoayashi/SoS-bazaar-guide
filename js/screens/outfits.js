// Outfits from the boutique: every hat, pair of glasses and set of clothes, in each color.
import { $, esc, fmt } from "../util.js";
import { ICON } from "../icons.js";
import { state, save, ui } from "../state.js";
import { OUTFITS, TITLES, searchText, words } from "../data.js";
import { foot } from "../ui/parts.js";

const KINDS = ["Headwear", "Eyewear", "Clothing"];
const owned = o => !!state.outfits[o.id];

const tick = o => `<button class="store-mini${owned(o) ? " on" : ""}" data-outfit="${o.id}" aria-pressed="${owned(o)}" aria-label="${esc(o.name)} in ${esc(o.color)} is collected">${owned(o) ? ICON.check : ICON.plus}</button>`;

/** Ticks or unticks the outfit whose button was tapped. Only the button changes, so nothing moves under your finger. */
export function tapOutfit(e) {
  const b = e.target.closest("[data-outfit]");
  if (!b) return false;
  const o = OUTFITS.find(x => x.id === b.dataset.outfit);
  if (owned(o)) delete state.outfits[o.id]; else state.outfits[o.id] = true;
  save();
  b.outerHTML = tick(o);
  return true;
}

const photo = o => `<div class="thumb outfit-pic">${o.img ? `<img src="img/${esc(o.img)}" alt="" loading="lazy">` : ""}</div>`;
const colorRow = (o, title) => `<div class="row unlock">${title ? photo(o) : ""}<div class="row-main"><div class="row-title">${esc(title || o.color)}</div><div class="needs">${esc(o.needs.join(", "))}</div>
  ${title && o.need ? `<div class="note">${esc(o.need)}</div>` : ""}</div>${o.price ? `<div class="row-price">${fmt(o.price)} G</div>` : ""}${tick(o)}</div>`;
export const outfitRow = o => colorRow(o, `${o.name} (${o.color})`); // for the search results

function progress() {
  const n = OUTFITS.filter(owned).length, pct = Math.floor(n / (OUTFITS.length || 1) * 100);
  const next = TITLES.map(t => ({ name: t.name, n: +t.how.match(/^Collect (\d+) fashion items/)?.[1] })).filter(t => t.n > n).sort((a, b) => a.n - b.n)[0];
  return `<div class="counter"><span>Collected <b>${n}</b> of ${OUTFITS.length}</span><span class="pct">${pct}%</span></div>
    <div class="bar"><div style="width:${pct}%"></div></div>
    <div class="progress-actions"><span class="hint" style="margin:0">${next ? `${next.n - n} more for the title ${esc(next.name)}.` : "Tap + when you've got one."}</span><a class="link-btn" href="#/backup">Back up</a></div>`;
}

export const outfitsScreen = () => ({
  title: "Outfits",
  html: `
    <div class="card progress" id="progress">${progress()}</div>
    <div class="search">${ICON.search}<input id="q" type="search" placeholder="Search outfits, colors or materials" value="${esc(ui.outfitQuery)}" autocomplete="off"></div>
    <div class="seg">${["All", ...KINDS].map(k => `<button data-kind="${k}" class="${k === state.outfitKind ? "on" : ""}">${k}</button>`).join("")}</div>
    <div class="toolbar"><div class="select"><select id="status" aria-label="Collected">${[["", "Collected or not"], ["todo", "Not collected yet"], ["done", "Collected"]].map(([v, t]) => `<option value="${v}"${v === state.outfitStatus ? " selected" : ""}>${t}</option>`).join("")}</select></div></div>
    <p class="hint">Sold by Karina at <a class="link-btn" href="#/shop/ailes-dange-boutique">Ailes D’ange Boutique</a>. You need the materials as well as the money. Ushi No Tane has pictures of every color: <a class="link-btn" href="https://fogu.com/sos6/farming/clothing_hats.html" target="_blank" rel="noopener">hats</a> <a class="link-btn" href="https://fogu.com/sos6/farming/clothing_glasses.html" target="_blank" rel="noopener">glasses</a> <a class="link-btn" href="https://fogu.com/sos6/farming/clothing_outfits.html" target="_blank" rel="noopener">clothes</a></p>
    <div id="results"></div>
    ${foot()}`,
  bind(main) {
    const count = name => { const all = OUTFITS.filter(o => o.name === name); return `${all.filter(owned).length} of ${all.length}`; };
    const update = () => {
      const ws = words(ui.outfitQuery);
      const list = OUTFITS.filter(o => (state.outfitKind === "All" || o.kind === state.outfitKind) && (!state.outfitStatus || (state.outfitStatus === "done") === owned(o)) &&
        ws.every(w => searchText([o.name, o.color, o.need, ...o.needs].join(" ")).includes(w)));
      const names = [...new Set(list.map(o => o.name))];
      $("#results", main).innerHTML = names.map(name => {
        const colors = list.filter(o => o.name === name), o = colors[0];
        return `<div class="list outfit"><div class="row unlock outfit-head">${photo(o)}<div class="row-main"><div class="row-title">${esc(name)}</div><div class="note">${esc(o.need || "Sold from the start")}</div></div>
          <span class="count" data-count="${esc(name)}">${count(name)}</span></div>${colors.map(c => colorRow(c)).join("")}</div>`;
      }).join("") || `<div class="list"><div class="empty">Nothing matches. Try a different search or filter.</div></div>`;
    };
    $("#q", main).oninput = e => { ui.outfitQuery = e.target.value; update(); };
    main.querySelectorAll("[data-kind]").forEach(b => b.onclick = () => {
      state.outfitKind = b.dataset.kind; save();
      main.querySelectorAll("[data-kind]").forEach(x => x.classList.toggle("on", x === b));
      update();
    });
    $("#status", main).onchange = e => { state.outfitStatus = e.target.value; save(); update(); };
    $("#results", main).addEventListener("click", e => {
      if (!tapOutfit(e)) return;
      $("#progress", main).innerHTML = progress();
      main.querySelectorAll("[data-count]").forEach(x => { x.textContent = count(x.dataset.count); });
    });
    update();
  },
});
