// Everything the windmills can make, listed by windmill.
import { $, esc } from "../util.js";
import { ICON } from "../icons.js";
import { state, save, ui } from "../state.js";
import { MILLED, TITLES, words, matches, isHot, sellPrice } from "../data.js";
import { starSelect, pagedList, foot, bindMore, colorDot } from "../ui/parts.js";
import { milledRow } from "../ui/rows.js";
import { isCrafted, tapCraft } from "../ui/craft-button.js";

const COLORS = ["Red", "Blue", "Yellow"];

/** "1d 6h" or "2h, 30m" in minutes */
const minutes = time => [["d", 1440], ["h", 60], ["m", 1]].reduce((sum, [unit, n]) => sum + n * (parseInt(time.match(`(\\d+)${unit}`)?.[1]) || 0), 0);
const byName = (a, b) => a.name.localeCompare(b.name);
const price = x => sellPrice(x, state.star, isHot(x)) || 0;
// game: the order the wiki lists them in, which looks like the game's own menu (MILLED is already in that order)
const SORTS = { game: () => 0, name: byName, price: (a, b) => price(b) - price(a) || byName(a, b), time: (a, b) => minutes(a.time) - minutes(b.time) || byName(a, b) };

/** the titles for making different items at one windmill, e.g. [{ n: 10, name: "Crimson Intern" }, { n: 40, name: "Crimson Expert" }] */
const goals = color => TITLES.map(t => ({ name: t.name, m: t.how.match(/^Make (\d+) different items at the (\w+) windmill/) }))
  .filter(({ m }) => m?.[2] === color.toLowerCase()).map(({ name, m }) => ({ n: +m[1], name })).sort((a, b) => a.n - b.n);

function progress() {
  const done = MILLED.filter(isCrafted).length, pct = Math.floor(done / (MILLED.length || 1) * 100);
  return `<div class="counter"><span>Crafted <b>${done}</b> of ${MILLED.length} items</span><span class="pct">${pct}%</span></div>
    <div class="bar"><div style="width:${pct}%"></div></div>
    <div class="mill-goals">${COLORS.map(c => {
      const all = MILLED.filter(x => x.windmill.startsWith(c)), n = all.filter(isCrafted).length, next = goals(c).find(g => g.n > n);
      const left = next ? `${next.n - n} more for ${esc(next.name)}` : n < all.length ? `${all.length - n} left to craft them all` : "All crafted";
      return `<div data-goal="${c}">${colorDot(c)}<b>${c}</b> <span>${n} of ${all.length}</span><span class="left">${left}</span></div>`;
    }).join("")}</div>
    <div class="progress-actions"><button class="chip${ui.millQuick ? " on" : ""}" id="quick">${ICON.check} ${ui.millQuick ? "Check-off mode on: tap rows to tick" : "Check-off mode"}</button><a class="link-btn" href="#/backup">Back up</a></div>`;
}

export const windmillScreen = () => {
  const kinds = [...new Set(MILLED.map(x => x.kind))].sort();
  const pick = (value, now, text) => `<option value="${esc(value)}"${value === now ? " selected" : ""}>${esc(text)}</option>`;
  return {
    title: "Windmill recipes",
    html: `
      <div class="card progress" id="progress">${progress()}</div>
      <div class="search">${ICON.search}<input id="q" type="search" placeholder="Search by name or ingredient" value="${esc(ui.millQuery)}" autocomplete="off"></div>
      <div class="seg">${["All", ...COLORS].map(c => `<button data-mill="${c}" class="${c === state.millColor ? "on" : ""}">${c}</button>`).join("")}</div>
      <div class="toolbar">
        <div class="select"><select id="kind" aria-label="Kind">${pick("", state.millKind, "Any kind")}${kinds.map(k => pick(k, state.millKind, k)).join("")}</select></div>
        <div class="select"><select id="sort" aria-label="Sort">${[["game", "Game order"], ["name", "Name A–Z"], ["price", "Highest price"], ["time", "Quickest first"]].map(([k, t]) => pick(k, state.millOrder, t)).join("")}</select></div>
        <div class="select"><select id="status" aria-label="Crafted">${[["", "Crafted or not"], ["todo", "Not crafted yet"], ["done", "Crafted"]].map(([k, t]) => pick(k, state.millStatus, t)).join("")}</select></div>
        ${starSelect("star", state.star)}
      </div>
      <div id="results"></div>
      ${foot()}`,
    bind(main) {
      const update = () => {
        const ws = words(ui.millQuery);
        const list = MILLED.filter(x => (!state.millKind || x.kind === state.millKind) &&
          (!state.millStatus || (state.millStatus === "done") === isCrafted(x)) && matches(x, ws)).sort(SORTS[state.millOrder] || SORTS.game);
        const groups = COLORS.filter(c => state.millColor === "All" || state.millColor === c)
          .map(c => [c, list.filter(x => x.windmill.startsWith(c))]).filter(([, xs]) => xs.length);
        $("#results", main).innerHTML = groups.map(([c, xs]) =>
          `<div class="section-title"><span>${colorDot(c)}${c} Windmill</span> <span class="count">tap + when crafted · <b>${xs.length}</b></span></div>${pagedList("mill-" + c, xs, milledRow)}`).join("")
          || `<div class="list"><div class="empty">Nothing matches. Try a different search or filter.</div></div>`;
        bindMore(main, update);
      };
      $("#q", main).oninput = e => { ui.millQuery = e.target.value; update(); };
      main.querySelectorAll("[data-mill]").forEach(b => b.onclick = () => {
        state.millColor = b.dataset.mill; save();
        main.querySelectorAll("[data-mill]").forEach(x => x.classList.toggle("on", x === b));
        update();
      });
      for (const [id, key] of [["kind", "millKind"], ["sort", "millOrder"], ["status", "millStatus"], ["star", "star"]])
        $("#" + id, main).onchange = e => { state[key] = e.target.value; save(); update(); };
      $("#progress", main).addEventListener("click", e => {
        if (!e.target.closest("#quick")) return;
        ui.millQuick = !ui.millQuick;
        $("#progress", main).innerHTML = progress();
      });
      $("#results", main).addEventListener("click", e => {
        // check-off mode: tapping anywhere on a row works like its + button, instead of opening the item
        const button = e.target.closest("[data-craft]") || (ui.millQuick && e.target.closest("[data-milled]")?.querySelector("[data-craft]"));
        if (button && tapCraft({ target: button, preventDefault: () => e.preventDefault() })) $("#progress", main).innerHTML = progress();
      });
      update();
    },
  };
};
