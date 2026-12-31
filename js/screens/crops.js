// The crop list.
import { SEASONS, $, esc, norm } from "../util.js";
import { ICON } from "../icons.js";
import { state, save, ui } from "../state.js";
import { D } from "../data.js";
import { starSelect, pagedList, foot, bindMore } from "../ui/parts.js";
import { cropRow } from "../ui/rows.js";

export const cropsScreen = () => ({
  title: "Crops",
  html: `
    <div class="search">${ICON.search}<input id="q" type="search" placeholder="Search crops" value="${esc(ui.cropQuery)}" autocomplete="off"></div>
    <div class="seg">${["All", ...SEASONS].map(s => `<button data-season="${s}" class="${s === state.cropSeason ? "on" : ""}">${s}</button>`).join("")}</div>
    <div class="toolbar">
      ${starSelect("star", state.star)}
      <label class="toggle"><input type="checkbox" id="rare"${state.showRare ? " checked" : ""}> Rare variants</label>
    </div>
    <div id="results"></div>
    ${foot()}`,
  bind(main) {
    const update = () => {
      const q = norm(ui.cropQuery.trim());
      const list = D.crops.filter(c =>
        (state.showRare || c.kind !== "rare") &&
        (state.cropSeason === "All" || c.seasons.includes(state.cropSeason)) &&
        (!q || c._search.includes(q))).sort((a, b) => a.name.localeCompare(b.name));
      const groups = [["Crops", list.filter(c => c.kind === "crop")], ["Fruit trees", list.filter(c => c.kind === "fruit")], ["Rare variants", list.filter(c => c.kind === "rare")]];
      $("#results", main).innerHTML = list.length ? groups.filter(g => g[1].length).map(([label, items]) =>
        `<div class="section-title">${label} <span class="count">${items.length}</span></div>${pagedList("crops-" + label, items, cropRow)}`).join("")
        : `<div class="list"><div class="empty">No crops match.</div></div>`;
      bindMore(main, update);
    };
    $("#q", main).oninput = e => { ui.cropQuery = e.target.value; update(); };
    main.querySelectorAll("[data-season]").forEach(b => b.onclick = () => {
      state.cropSeason = b.dataset.season; save();
      main.querySelectorAll("[data-season]").forEach(x => x.classList.toggle("on", x === b));
      update();
    });
    $("#rare", main).onchange = e => { state.showRare = e.target.checked; save(); update(); };
    $("#star", main).onchange = e => { state.star = e.target.value; save(); update(); };
    update();
  },
});
