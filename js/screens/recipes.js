// The recipe list.
import { $, esc } from "../util.js";
import { ICON } from "../icons.js";
import { state, save, ui, isCooked, isFav, setCooked } from "../state.js";
import { D, ORIGINS, INGS, searchText, words, matches, imgOf, hrefOf, isHot, priceAt, seasonLabel } from "../data.js";
import { starSelect, pagedList, foot, bindMore } from "../ui/parts.js";
import { recipeRow } from "../ui/rows.js";

const CATEGORIES = ["Salad", "Soup", "Side", "Main Dish", "Dessert", "Juice", "Tea", "Other"];

function progressCard() {
  const done = D.recipes.filter(isCooked).length, total = D.recipes.length;
  const pct = Math.round(done / total * 100);
  return `<div class="card progress">
      <div class="counter"><span>Cooked <b>${done}</b> of ${total}</span><span class="pct">${pct}%</span></div>
      <div class="bar"><div style="width:${pct}%"></div></div>
      <div class="progress-actions">
        <button class="chip${ui.quickCheck ? " on" : ""}" id="quick">${ICON.check} ${ui.quickCheck ? "Check-off mode on: tap rows to tick" : "Check-off mode"}</button>
        <a class="link-btn" href="#/backup">Back up</a>
      </div>
    </div>`;
}

export const recipesScreen = () => ({
  title: "Recipes",
  rows: true,
  html: `
    <div id="progress">${progressCard()}</div>
    <div class="search">${ICON.search}<input id="q" type="search" placeholder="Search recipes, ingredients, trends" value="${esc(ui.recipeQuery)}" autocomplete="off"></div>
    <div class="chips">${["All", "Favorites", ...CATEGORIES].map(c => `<button class="chip${c === state.recipeCat ? " on" : ""}${c === "Favorites" ? " fav" : ""}" data-cat="${c}">${c === "Favorites" ? `${ICON.heart} Favorites <span class="n">${Object.keys(state.favs).length}</span>` : c}</button>`).join("")}</div>
    <div class="toolbar">
      <div class="select"><select id="trend" aria-label="Trend">
        <option value="">Any trend</option>
        <option value="active"${state.recipeTrend === "active" ? " selected" : ""}>🔥 Active trends (${state.active.length})</option>
        ${["Spring", "Summer", "Autumn", "Winter", "Any"].map(s => {
          const ts = D.trends.filter(t => t.season === s && t.recipes.length);
          return ts.length ? `<optgroup label="${seasonLabel(s)}">${ts.map(t => `<option value="${t.id}"${state.recipeTrend === t.id ? " selected" : ""}>${esc(t.name)}</option>`).join("")}</optgroup>` : "";
        }).join("")}
      </select></div>
      <div class="select"><select id="origin" aria-label="Where to get">
        <option value="">Anywhere</option>
        ${ORIGINS.map(o => `<option value="${esc(o)}"${state.recipeOrigin === o ? " selected" : ""}>${esc(o)}</option>`).join("")}
      </select></div>
      <div class="select"><select id="status" aria-label="Cooked">
        <option value="">Cooked or not</option>
        <option value="todo"${state.recipeStatus === "todo" ? " selected" : ""}>Not cooked yet</option>
        <option value="done"${state.recipeStatus === "done" ? " selected" : ""}>Cooked</option>
      </select></div>
      <div class="select"><select id="sort" aria-label="Sort">
        <option value="price"${state.recipeSort === "price" ? " selected" : ""}>Highest price</option>
        <option value="low"${state.recipeSort === "low" ? " selected" : ""}>Lowest price</option>
        <option value="name"${state.recipeSort === "name" ? " selected" : ""}>Name A–Z</option>
      </select></div>
      ${starSelect("star", state.star)}
    </div>
    <div id="results"></div>
    ${foot()}`,
  bind(main) {
    const update = () => {
      const ws = words(ui.recipeQuery);
      // ingredients whose name matches: a shortcut to "what is this used in"
      const phrase = searchText(ui.recipeQuery.trim());
      const ings = phrase.length < 2 ? [] : INGS.filter(x => matches(x, ws))
        .sort((a, b) => (b._search === phrase) - (a._search === phrase) || b._search.startsWith(phrase) - a._search.startsWith(phrase) || b.uses - a.uses);
      let list = D.recipes.filter(r =>
        (state.recipeCat === "All" || (state.recipeCat === "Favorites" ? isFav(r) : r.category === state.recipeCat)) &&
        (!state.recipeTrend || (state.recipeTrend === "active" ? isHot(r) : r.trends.includes(state.recipeTrend))) &&
        (!state.recipeOrigin || r.origins.includes(state.recipeOrigin)) &&
        (!state.recipeStatus || (state.recipeStatus === "done") === isCooked(r)) &&
        matches(r, ws));
      const p = r => priceAt(r.basePrice, state.star, isHot(r));
      if (state.recipeSort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
      else if (state.recipeSort === "low") list.sort((a, b) => p(a) - p(b));
      else list.sort((a, b) => p(b) - p(a));
      $("#results", main).innerHTML =
        (ings.length ? `<div class="section-title">Ingredients: see what they're used in</div>
          <div class="chips">${ings.slice(0, 8).map(x => `<a class="chip" href="${hrefOf(x.id)}">${imgOf(x.id) ? `<img src="img/${esc(imgOf(x.id))}" alt="">` : ""}${esc(x.name)} <span class="n">${x.uses}</span></a>`).join("")}</div>` : "") +
        `<div class="section-title">${list.length} recipe${list.length === 1 ? "" : "s"}</div>` +
        pagedList("recipes", list, recipeRow, state.recipeCat === "Favorites" && !Object.keys(state.favs).length
          ? "No favorites yet. Tap the heart on a recipe's page to add it here."
          : "No recipes match. Try a different search or filter.");
      bindMore(main, update);
    };
    $("#q", main).oninput = e => { ui.recipeQuery = e.target.value; ui.shown.recipes = 0; update(); };
    main.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => {
      state.recipeCat = b.dataset.cat; save(); ui.shown.recipes = 0;
      main.querySelectorAll("[data-cat]").forEach(x => x.classList.toggle("on", x === b));
      update();
    });
    $("#trend", main).onchange = e => { state.recipeTrend = e.target.value; save(); ui.shown.recipes = 0; update(); };
    $("#origin", main).onchange = e => { state.recipeOrigin = e.target.value; save(); ui.shown.recipes = 0; update(); };
    $("#status", main).onchange = e => { state.recipeStatus = e.target.value; save(); ui.shown.recipes = 0; update(); };
    $("#sort", main).onchange = e => { state.recipeSort = e.target.value; save(); update(); };
    $("#star", main).onchange = e => { state.star = e.target.value; save(); update(); };
    const bindProgress = () => {
      $("#quick", main).onclick = () => { ui.quickCheck = !ui.quickCheck; refresh(); };
    };
    const refresh = () => { $("#progress", main).innerHTML = progressCard(); bindProgress(); update(); };
    // check-off mode: tapping a row ticks it instead of opening it
    $("#results", main).addEventListener("click", e => {
      const row = e.target.closest("[data-recipe]");
      if (!ui.quickCheck || !row) return;
      e.preventDefault();
      setCooked(row.dataset.recipe, !state.cooked[row.dataset.recipe]);
      const y = scrollY; refresh(); scrollTo(0, y);
    });
    bindProgress();
    update();
  },
});
