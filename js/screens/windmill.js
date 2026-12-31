// Everything the windmills can make, listed by windmill.
import { $, esc } from "../util.js";
import { ICON } from "../icons.js";
import { state, save, ui } from "../state.js";
import { MILLED, words, matches, isHot, sellPrice } from "../data.js";
import { starSelect, pagedList, foot, bindMore, colorDot } from "../ui/parts.js";
import { milledRow } from "../ui/rows.js";

const COLORS = ["Red", "Blue", "Yellow"];

/** "1d 6h" or "2h, 30m" in minutes */
const minutes = time => [["d", 1440], ["h", 60], ["m", 1]].reduce((sum, [unit, n]) => sum + n * (parseInt(time.match(`(\\d+)${unit}`)?.[1]) || 0), 0);
const byName = (a, b) => a.name.localeCompare(b.name);
const price = x => sellPrice(x, state.star, isHot(x)) || 0;
const SORTS = { name: byName, price: (a, b) => price(b) - price(a) || byName(a, b), time: (a, b) => minutes(a.time) - minutes(b.time) || byName(a, b) };

export const windmillScreen = () => {
  const kinds = [...new Set(MILLED.map(x => x.kind))].sort();
  const pick = (value, now, text) => `<option value="${esc(value)}"${value === now ? " selected" : ""}>${esc(text)}</option>`;
  return {
    title: "Windmill",
    html: `
      <div class="search">${ICON.search}<input id="q" type="search" placeholder="Search by name or ingredient" value="${esc(ui.millQuery)}" autocomplete="off"></div>
      <div class="seg">${["All", ...COLORS].map(c => `<button data-mill="${c}" class="${c === state.millColor ? "on" : ""}">${c}</button>`).join("")}</div>
      <div class="toolbar">
        <div class="select"><select id="kind" aria-label="Kind">${pick("", state.millKind, "Any kind")}${kinds.map(k => pick(k, state.millKind, k)).join("")}</select></div>
        <div class="select"><select id="sort" aria-label="Sort">${[["name", "Name A–Z"], ["price", "Highest price"], ["time", "Quickest first"]].map(([k, t]) => pick(k, state.millSort, t)).join("")}</select></div>
        ${starSelect("star", state.star)}
      </div>
      <div id="results"></div>
      ${foot()}`,
    bind(main) {
      const update = () => {
        const ws = words(ui.millQuery);
        const list = MILLED.filter(x => (!state.millKind || x.kind === state.millKind) && matches(x, ws)).sort(SORTS[state.millSort]);
        const groups = COLORS.filter(c => state.millColor === "All" || state.millColor === c)
          .map(c => [c, list.filter(x => x.windmill.startsWith(c))]).filter(([, xs]) => xs.length);
        $("#results", main).innerHTML = groups.map(([c, xs]) =>
          `<div class="section-title"><span>${colorDot(c)}${c} Windmill</span> <span class="count">${xs.length}</span></div>${pagedList("mill-" + c, xs, milledRow)}`).join("")
          || `<div class="list"><div class="empty">Nothing matches. Try a different search or filter.</div></div>`;
        bindMore(main, update);
      };
      $("#q", main).oninput = e => { ui.millQuery = e.target.value; update(); };
      main.querySelectorAll("[data-mill]").forEach(b => b.onclick = () => {
        state.millColor = b.dataset.mill; save();
        main.querySelectorAll("[data-mill]").forEach(x => x.classList.toggle("on", x === b));
        update();
      });
      for (const [id, key] of [["kind", "millKind"], ["sort", "millSort"], ["star", "star"]])
        $("#" + id, main).onchange = e => { state[key] = e.target.value; save(); update(); };
      update();
    },
  };
};
