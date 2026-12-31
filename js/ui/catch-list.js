// The list screen shared by Fish and Bugs & critters: progress, check-off mode, search, seasons, filters, sorting.
import { SEASONS, $, esc, norm } from "../util.js";
import { ICON } from "../icons.js";
import { state, save, ui, isCaught, setCaught } from "../state.js";
import { fact, isHot, priceAt } from "../data.js";
import { starSelect, pagedList, foot, bindMore } from "./parts.js";
import { catchRow } from "./rows.js";

const RARITY = { "Very Common": 0, "Common": 1, "Uncommon": 2, "Rare": 3, "Very Rare": 4 };

/** The weather filter both screens use. */
export const WEATHER = {
  key: "Weather", label: "Weather", any: "Any weather",
  options: ["Sunny", "Cloudy", "Rainy", "Stormy", "Snowy", "Hurricane", "Blizzard"],
  values: x => (fact(x, "Weather") || "").split(", "),
};

/**
 * key: "fish" or "bug"; the choices are saved as state.fishSeason, state.bugSeason and so on
 * filters: [{ key, label, any, options, values }]; values(item) lists what the item matches
 */
export function catchScreen({ key, title, items, word, placeholder, filters }) {
  const query = `${key}Query`, quick = `${key}Quick`, id = f => `f-${f.key}`;
  const option = (f, o) => { const [value, text] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(value)}"${state[key + f.key] === value ? " selected" : ""}>${esc(text)}</option>`; };
  const progress = () => {
    const done = items.filter(isCaught).length, pct = Math.round(done / (items.length || 1) * 100);
    return `<div class="card progress fishy">
      <div class="counter"><span>Caught <b>${done}</b> of ${items.length} ${word}</span><span class="pct">${pct}%</span></div>
      <div class="bar"><div style="width:${pct}%"></div></div>
      <div class="progress-actions">
        <button class="chip${ui[quick] ? " on" : ""}" id="quick">${ICON.check} ${ui[quick] ? "Check-off mode on: tap rows to tick" : "Check-off mode"}</button>
        <a class="link-btn" href="#/backup">Back up</a>
      </div>
    </div>`;
  };
  return {
    title,
    html: `
    <div id="progress">${progress()}</div>
    <div class="search">${ICON.search}<input id="q" type="search" placeholder="${esc(placeholder)}" value="${esc(ui[query])}" autocomplete="off"></div>
    <div class="seg">${["All", ...SEASONS].map(s => `<button data-season="${s}" class="${s === state[key + "Season"] ? "on" : ""}">${s}</button>`).join("")}</div>
    <div class="toolbar">
      ${filters.map(f => `<div class="select"><select id="${id(f)}" aria-label="${esc(f.label)}">
        <option value="">${esc(f.any)}</option>${f.options.map(o => option(f, o)).join("")}
      </select></div>`).join("")}
      <div class="select"><select id="status" aria-label="Caught">
        <option value="">Caught or not</option>
        ${[["todo", "Not caught yet"], ["done", "Caught"]].map(o => option({ key: "Status" }, o)).join("")}
      </select></div>
      <div class="select"><select id="sort" aria-label="Sort">
        ${[["name", "Name A–Z"], ["price", "Highest price"], ["rarity", "Rarest first"]].map(o => option({ key: "Sort" }, o)).join("")}
      </select></div>
      ${starSelect("star", state.star)}
    </div>
    <div id="results"></div>
    ${foot()}`,
    bind(main) {
      const update = () => {
        const ws = norm(ui[query].trim()).split(/\s+/).filter(Boolean);
        const season = state[key + "Season"], status = state[key + "Status"], sort = state[key + "Sort"];
        const list = items.filter(x =>
          (season === "All" || (x.seasons || []).includes(season)) &&
          filters.every(f => !state[key + f.key] || f.values(x).includes(state[key + f.key])) &&
          (!status || (status === "done") === isCaught(x)) &&
          ws.every(w => x._search.includes(w)));
        const byName = (a, b) => a.name.localeCompare(b.name);
        const price = x => priceAt(x.basePrice, state.star, isHot(x)); // the price shown on the row
        const rare = x => RARITY[fact(x, "Rarity")] ?? 9;
        list.sort(sort === "price" ? (a, b) => price(b) - price(a) : sort === "rarity" ? (a, b) => rare(b) - rare(a) || byName(a, b) : byName);
        $("#results", main).innerHTML = `<div class="section-title">${list.length} ${word}</div>` +
          pagedList(key, list, catchRow, `No ${word} match. Try a different search or filter.`);
        bindMore(main, update);
      };
      const refresh = () => { $("#progress", main).innerHTML = progress(); $("#quick", main).onclick = toggleQuick; update(); };
      const toggleQuick = () => { ui[quick] = !ui[quick]; refresh(); };
      $("#quick", main).onclick = toggleQuick;
      $("#q", main).oninput = e => { ui[query] = e.target.value; update(); };
      main.querySelectorAll("[data-season]").forEach(b => b.onclick = () => {
        state[key + "Season"] = b.dataset.season; save();
        main.querySelectorAll("[data-season]").forEach(x => x.classList.toggle("on", x === b));
        update();
      });
      for (const [sel, name] of [...filters.map(f => [id(f), key + f.key]), ["status", key + "Status"], ["sort", key + "Sort"], ["star", "star"]])
        $("#" + sel, main).onchange = e => { state[name] = e.target.value; save(); update(); };
      $("#results", main).addEventListener("click", e => {
        const row = e.target.closest("[data-catch]");
        if (!ui[quick] || !row) return;
        e.preventDefault();
        setCaught(row.dataset.catch, !state.caught[row.dataset.catch]);
        const y = scrollY; refresh(); scrollTo(0, y);
      });
      update();
    },
  };
}
