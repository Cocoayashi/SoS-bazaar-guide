// Small pieces shared by many screens: chips, pickers, price tables, lists with "Show more".
import { SEASONS, $, esc, fmt } from "../util.js";
import { ICON } from "../icons.js";
import { state, save, ui } from "../state.js";
import { D, STARS, C, nameOf, imgOf, hrefOf, isHot, priceAt } from "../data.js";
import { render } from "../router.js";

const PAGE = 40; // rows shown before "Show more"
export const thumb = img => `<div class="thumb">${img ? `<img src="img/${esc(img)}" alt="" loading="lazy">` : ""}</div>`;
export const dots = seasons => `<span class="dots">${seasons.map(s => `<span class="dot s-${s}"></span>`).join("")}</span>`;
export const starLabel = s => `★${s}`;

export function starSelect(id, value) {
  return `<div class="select"><select id="${id}" aria-label="Star quality">${STARS.map(s =>
    `<option value="${s}"${s === value ? " selected" : ""}>Price at ★${s}</option>`).join("")}</select></div>`;
}

export const seasonSeg = () => `<div class="seg">${["All", ...SEASONS].map(s => `<button data-season="${s}" class="${s === state.ingSeason ? "on" : ""}">${s}</button>`).join("")}</div>`;

export function trendChip(t, link = true) {
  const on = state.active.includes(t.id);
  const inner = `${on ? ICON.flame : `<span class="dot s-${t.season}"></span>`} ${esc(t.name)}`;
  return link ? `<a class="chip trend${on ? " on" : ""}" href="#/trend/${t.id}">${inner}</a>`
              : `<span class="chip trend${on ? " on" : ""}">${inner}</span>`;
}

export const ingChip = id => `<a class="ing${C.has(id) ? " crop" : ""}" href="${hrefOf(id)}">${imgOf(id) ? `<img src="img/${esc(imgOf(id))}" alt="" loading="lazy">` : ""}${esc(nameOf(id))}</a>`;
export const heartsLabel = q => q.hearts ? `${q.hearts}${ICON.heart}` : "";
export const face = v => `<div class="thumb face"><img src="img/${esc(v.img)}" alt="" loading="lazy"></div>`;
export const colorDot = c => `<span class="gift-color g-${esc(c)}"></span>`;

/** short: the only stars to show until the table is opened (see price-card.js); leave it out to show them all */
export function priceTable(base, item, sel = state.star, hot = isHot(item), short = STARS) {
  const canTrend = item.trends?.length > 0;
  const rows = STARS.map(s => `<tr class="${s === sel ? "sel" : ""}${short.includes(s) ? "" : " extra"}">
      <td class="star">★ ${s}</td>
      <td class="${hot ? "" : "on-trend"}">${fmt(priceAt(base, s, false))} G</td>
      ${canTrend ? `<td class="t ${hot ? "on-trend" : ""}">${fmt(priceAt(base, s, true))} G</td>` : ""}</tr>`).join("");
  return `<table class="prices"><thead><tr><th>Quality</th><th>Normal</th>${canTrend ? `<th>Trending ×${D.trendBonus}</th>` : ""}</tr></thead><tbody>${rows}</tbody></table>`;
}

/** list with "Show more"; key keeps how many are shown per list */
export function pagedList(key, items, rowFn, empty = "Nothing here yet.") {
  if (!items.length) return `<div class="list"><div class="empty">${empty}</div></div>`;
  const n = ui.shown[key] || PAGE;
  const more = items.length > n ? `<button class="more" data-more="${key}">Show ${Math.min(PAGE, items.length - n)} more (${items.length - n} left)</button>` : "";
  return `<div class="list">${items.slice(0, n).map(x => rowFn(x)).join("")}${more}</div>`;
}

export const foot = () => `<div class="foot">Data from StratsWiki · <a href="#/credits">Credits</a></div>`;

export function bindStar(main) {
  const s = $("#star", main);
  if (s) s.onchange = e => { state.star = e.target.value; save(); render(true); };
}

export function bindMore(main, rerender) {
  main.querySelectorAll("[data-more]").forEach(b => b.onclick = () => {
    const k = b.dataset.more;
    ui.shown[k] = (ui.shown[k] || PAGE) + PAGE;
    rerender();
  });
}
