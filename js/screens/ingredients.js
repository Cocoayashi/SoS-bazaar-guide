// Ingredient lookup.
import { $, esc } from "../util.js";
import { ICON } from "../icons.js";
import { state, save, ui } from "../state.js";
import { INGS, words, matches, ING_KINDS, SEASONAL, inSeason } from "../data.js";
import { seasonSeg, pagedList, foot, bindMore } from "../ui/parts.js";
import { ingRow } from "../ui/rows.js";

// filters that cut across the kinds; Tea is leaves, tins and brewed teas
const EXTRA = { "+ & rare": x => x.plus, Tea: x => /\btea\b/i.test(x.name) };
const inKind = (x, kind) => kind === "All" || (EXTRA[kind] ? EXTRA[kind](x) : x.kind === kind);

export const ingredientsScreen = () => ({
  title: "Ingredients",
  html: `
    <div class="search">${ICON.search}<input id="q" type="search" placeholder="Search ingredients, like butter +" value="${esc(ui.ingQuery)}" autocomplete="off"></div>
    <div class="chips">${["All", ...Object.keys(EXTRA), ...ING_KINDS].map(k => `<button class="chip${k === state.ingKind ? " on" : ""}" data-kind="${esc(k)}">${esc(k)}</button>`).join("")}</div>
    <div id="season">${seasonSeg()}</div>
    <div class="toolbar"><div class="select"><select id="sort" aria-label="Sort">
      <option value="name"${state.ingSort === "name" ? " selected" : ""}>Name A–Z</option>
      <option value="uses"${state.ingSort === "uses" ? " selected" : ""}>Used in most recipes</option>
    </select></div></div>
    <div id="results"></div>
    ${foot()}`,
  bind(main) {
    const update = () => {
      const ws = words(ui.ingQuery), seasonal = SEASONAL.includes(state.ingKind);
      $("#season", main).hidden = !seasonal;
      const list = INGS.filter(x => inKind(x, state.ingKind) && (!seasonal || inSeason(x.id)) && matches(x, ws));
      if (state.ingSort === "uses") list.sort((a, b) => b.uses - a.uses || a.name.localeCompare(b.name));
      $("#results", main).innerHTML = `<div class="section-title">${list.length} ingredient${list.length === 1 ? "" : "s"}</div>` +
        `<p class="hint">Tap + if it's in your storage. It's added to What can I cook?</p>` +
        pagedList("ings", list, ingRow, "No ingredients match. Try a different search or filter.");
      bindMore(main, update);
    };
    $("#q", main).oninput = e => { ui.ingQuery = e.target.value; ui.shown.ings = 0; update(); };
    main.querySelectorAll("[data-kind]").forEach(b => b.onclick = () => {
      state.ingKind = b.dataset.kind; save(); ui.shown.ings = 0;
      main.querySelectorAll("[data-kind]").forEach(x => x.classList.toggle("on", x === b));
      update();
    });
    main.querySelectorAll("[data-season]").forEach(b => b.onclick = () => {
      state.ingSeason = b.dataset.season; save(); ui.shown.ings = 0;
      main.querySelectorAll("[data-season]").forEach(x => x.classList.toggle("on", x === b));
      update();
    });
    $("#sort", main).onchange = e => { state.ingSort = e.target.value; save(); update(); };
    update();
  },
});
