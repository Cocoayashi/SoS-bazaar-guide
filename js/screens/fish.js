// The fish list.
import { SEASONS, $, esc, norm } from "../util.js";
import { ICON } from "../icons.js";
import { state, save, ui, isCaught, setCaught } from "../state.js";
import { FISH, SPOTS, fact, isHot, priceAt } from "../data.js";
import { starSelect, pagedList, foot, bindMore } from "../ui/parts.js";
import { fishRow } from "../ui/rows.js";

const FISH_SIZES = ["Small Fish", "Medium Fish", "Large Fish", "Guardian"];

function fishProgress() {
  const done = FISH.filter(isCaught).length, total = FISH.length;
  const pct = Math.round(done / total * 100);
  return `<div class="card progress fishy">
      <div class="counter"><span>Caught <b>${done}</b> of ${total} fish</span><span class="pct">${pct}%</span></div>
      <div class="bar"><div style="width:${pct}%"></div></div>
      <div class="progress-actions">
        <button class="chip${ui.quickFish ? " on" : ""}" id="quick">${ICON.check} ${ui.quickFish ? "Check-off mode on: tap rows to tick" : "Check-off mode"}</button>
        <a class="link-btn" href="#/backup">Back up</a>
      </div>
    </div>`;
}

export const fishScreen = () => ({
  title: "Fish",
  html: `
    <div id="progress">${fishProgress()}</div>
    <div class="search">${ICON.search}<input id="q" type="search" placeholder="Search fish or fishing spots" value="${esc(ui.fishQuery)}" autocomplete="off"></div>
    <div class="seg">${["All", ...SEASONS].map(s => `<button data-season="${s}" class="${s === state.fishSeason ? "on" : ""}">${s}</button>`).join("")}</div>
    <div class="toolbar">
      <div class="select"><select id="spot" aria-label="Fishing spot">
        <option value="">Any spot</option>
        ${SPOTS.map(s => `<option${state.fishSpot === s ? " selected" : ""}>${esc(s)}</option>`).join("")}
      </select></div>
      <div class="select"><select id="weather" aria-label="Weather">
        <option value="">Any weather</option>
        ${["Sunny", "Cloudy", "Rainy", "Stormy", "Snowy", "Hurricane", "Blizzard"].map(w => `<option${state.fishWeather === w ? " selected" : ""}>${w}</option>`).join("")}
      </select></div>
      <div class="select"><select id="size" aria-label="Size">
        <option value="">Any size</option>
        ${FISH_SIZES.map(s => `<option${state.fishSize === s ? " selected" : ""}>${esc(s)}</option>`).join("")}
      </select></div>
      <div class="select"><select id="status" aria-label="Caught">
        <option value="">Caught or not</option>
        <option value="todo"${state.fishStatus === "todo" ? " selected" : ""}>Not caught yet</option>
        <option value="done"${state.fishStatus === "done" ? " selected" : ""}>Caught</option>
      </select></div>
      <div class="select"><select id="sort" aria-label="Sort">
        <option value="name"${state.fishSort === "name" ? " selected" : ""}>Name A–Z</option>
        <option value="price"${state.fishSort === "price" ? " selected" : ""}>Highest price</option>
        <option value="rarity"${state.fishSort === "rarity" ? " selected" : ""}>Rarest first</option>
      </select></div>
      ${starSelect("star", state.star)}
    </div>
    <div id="results"></div>
    ${foot()}`,
  bind(main) {
    const RARITY = { "Very Common": 0, "Common": 1, "Uncommon": 2, "Rare": 3 };
    const update = () => {
      const q = norm(ui.fishQuery.trim());
      const list = FISH.filter(f =>
        (state.fishSeason === "All" || (f.seasons || []).includes(state.fishSeason)) &&
        (!state.fishSpot || (f.spots || []).includes(state.fishSpot)) &&
        (!state.fishSize || fact(f, "Category") === state.fishSize) &&
        (!state.fishWeather || (fact(f, "Weather") || "").split(", ").includes(state.fishWeather)) &&
        (!state.fishStatus || (state.fishStatus === "done") === isCaught(f)) &&
        (!q || q.split(/\s+/).every(w => f._search.includes(w))));
      const p = f => priceAt(f.basePrice, state.star, isHot(f)); // the price shown on the row
      if (state.fishSort === "price") list.sort((a, b) => p(b) - p(a));
      else if (state.fishSort === "rarity") list.sort((a, b) => (RARITY[fact(b, "Rarity")] ?? 9) - (RARITY[fact(a, "Rarity")] ?? 9) || a.name.localeCompare(b.name));
      else list.sort((a, b) => a.name.localeCompare(b.name));
      $("#results", main).innerHTML = `<div class="section-title">${list.length} fish</div>` +
        pagedList("fish", list, fishRow, "No fish match. Try a different search or filter.");
      bindMore(main, update);
    };
    const refresh = () => { $("#progress", main).innerHTML = fishProgress(); $("#quick", main).onclick = toggleQuick; update(); };
    const toggleQuick = () => { ui.quickFish = !ui.quickFish; refresh(); };
    $("#quick", main).onclick = toggleQuick;
    $("#q", main).oninput = e => { ui.fishQuery = e.target.value; update(); };
    main.querySelectorAll("[data-season]").forEach(b => b.onclick = () => {
      state.fishSeason = b.dataset.season; save();
      main.querySelectorAll("[data-season]").forEach(x => x.classList.toggle("on", x === b));
      update();
    });
    for (const [sel, key] of [["#spot", "fishSpot"], ["#weather", "fishWeather"], ["#size", "fishSize"], ["#status", "fishStatus"], ["#sort", "fishSort"], ["#star", "star"]])
      $(sel, main).onchange = e => { state[key] = e.target.value; save(); update(); };
    $("#results", main).addEventListener("click", e => {
      const row = e.target.closest("[data-fish]");
      if (!ui.quickFish || !row) return;
      e.preventDefault();
      setCaught(row.dataset.fish, !state.caught[row.dataset.fish]);
      const y = scrollY; refresh(); scrollTo(0, y);
    });
    update();
  },
});
