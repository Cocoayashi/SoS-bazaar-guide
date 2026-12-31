// What can I cook?, with a Food | Tea switch.
import { $, esc } from "../util.js";
import { ICON } from "../icons.js";
import { state, save, ui, isCooked } from "../state.js";
import { D, I, INGS, BASE, fact, searchText, words, matches, ING_KINDS, SEASONAL, inSeason, nameOf, imgOf, isHot, priceAt } from "../data.js";
import { millable, ingredientsFor } from "../cooking.js";
import { starSelect, seasonSeg, pagedList, foot, bindMore } from "../ui/parts.js";
import { recipeRow } from "../ui/rows.js";

/** Both sides of the switch use the same list of ingredients you have. */
function pantryScreen(tea) {
  const recipes = D.recipes.filter(r => (r.category === "Tea") === tea);
  const wanted = ingredientsFor(recipes, !tea);
  const usable = INGS.filter(x => wanted.has(x.id));
  const queryKey = tea ? "teaQuery" : "cookQuery", listKey = tea ? "tea" : "cook";
  const has = id => !!state.pantry[id];
  const chip = x => `<button class="chip have${has(x.id) ? " on" : ""}" data-have="${x.id}" aria-pressed="${has(x.id)}">${imgOf(x.id) ? `<img src="img/${esc(imgOf(x.id))}" alt="" loading="lazy">` : ""}${esc(x.name)}</button>`;
  return {
    title: "What can I cook?",
    rows: true,
    html: `
      <nav class="seg side"><a href="#/cook" class="${tea ? "" : "on"}">Food</a><a href="#/tea" class="${tea ? "on" : ""}">Tea</a></nav>
      <div class="cols"><div class="col">
      <div class="card">
        <div class="counter" id="count"></div>
        <div class="search">${ICON.search}<input id="q" type="search" placeholder="Add an ingredient you have" value="${esc(ui[queryKey])}" autocomplete="off"></div>
        <div id="found" class="chips wrap"></div>
        <div id="browse">${ING_KINDS.map(k => [k, usable.filter(x => x.kind === k)]).filter(([, xs]) => xs.length).map(([k, xs]) =>
          `<details class="others"><summary>${esc(k)}</summary>${SEASONAL.includes(k) ? seasonSeg() : ""}<div class="chips wrap gift-list${SEASONAL.includes(k) ? " seasonal" : ""}">${xs.map(chip).join("")}</div></details>`).join("")}</div>
        <div id="mine"></div>
      </div>
      </div><div class="col">
      <div class="toolbar">${starSelect("star", state.star)}
        <label class="toggle"><input type="checkbox" id="todo"${state.cookTodo ? " checked" : ""}> Not cooked yet</label></div>
      <div id="results"></div>
      </div></div>
      ${foot()}`,
    bind(main) {
      // Nothing above or inside the picker may change size while tapping, or the next tap hits the wrong thing.
      // So the picked list is below it, new picks go at its end, and unticked ones stay (faded) until you come back.
      const picked = new Set(usable.filter(x => has(x.id)));
      const update = () => {
        const mine = usable.filter(x => has(x.id));
        mine.forEach(x => picked.add(x));
        $("#count", main).innerHTML = `<span><b>${mine.length}</b> ${tea ? "tea " : ""}ingredient${mine.length === 1 ? "" : "s"} in storage</span><button class="link-btn" id="clear"${mine.length ? "" : ' style="visibility:hidden"'}>Clear</button>`;
        $("#mine", main).innerHTML = picked.size ? `<div class="picker-label">In my storage</div><div class="chips wrap">${[...picked].map(chip).join("")}</div>` : "";

        const made = millable(has);
        const canGet = s => s.options.some(o => has(o) || made.has(o));
        // milled items needed to fill a slot, in the order to make them
        const steps = (id, list = []) => {
          if (has(id) || list.includes(id)) return list;
          made.get(id).forEach(from => steps(from, list));
          list.push(id);
          return list;
        };
        const order = [...made.keys()];
        const easiest = s => s.options.filter(o => made.has(o)).sort((x, y) => order.indexOf(x) - order.indexOf(y))[0];
        const millSteps = slots => {
          const list = [];
          for (const s of slots) if (!s.options.some(has) && canGet(s)) steps(easiest(s), list);
          return list.map(id => {
            const at = fact(I.get(id), "Made At") || "";
            return `<div class="mill"><span class="gift-color g-${esc(at.split(" ")[0])}"></span><span>${made.get(id).map(o => esc(nameOf(o))).join(" + ")} → <b>${esc(nameOf(id))}</b>${/Wonderstone/.test(at) ? " (needs the Purple Wonderstone)" : ""}</span></div>`;
          }).join("");
        };
        const need = s => {
          const real = s.options.filter(o => !s.options.includes(BASE.get(o))); // don't list "Egg +" next to "Egg"
          return `need ${real.slice(0, 2).map(nameOf).join(" or ")}${real.length > 2 ? ` +${real.length - 2} more` : ""}`;
        };

        const ready = [], mill = [], close = [];
        if (mine.length) for (const r of recipes) {
          if (state.cookTodo && isCooked(r)) continue;
          const miss = r.slots.filter(s => !canGet(s));
          if (r.slots.every(s => s.options.some(has))) ready.push({ r });
          else if (!miss.length) mill.push({ r, extra: millSteps(r.slots) });
          else if (miss.length === 1 && r.slots.length > 1) close.push({ r, note: need(miss[0]), extra: millSteps(r.slots) });
          else if (miss.length === 1) {
            // a one-ingredient recipe (most teas): close if that ingredient is one input away at the windmill
            for (const o of miss[0].options) {
              const inputs = I.get(o)?.inputs || [], lack = inputs.filter(s => !canGet(s));
              if (inputs.length > 1 && lack.length === 1) { close.push({ r, note: need(lack[0]), extra: millSteps(inputs) }); break; }
            }
          }
        }
        const price = x => priceAt(x.r.basePrice, state.star, isHot(x.r));
        const section = (key, title, list, hint = "") => {
          list.sort((x, y) => price(y) - price(x));
          return `<div class="section-title">${title} <span class="count">${list.length}</span></div>${hint}${pagedList(`${listKey}-${key}`, list, x => recipeRow(x.r, x.note, x.extra), "Nothing yet. Add a few more ingredients.")}`;
        };
        $("#results", main).innerHTML = !mine.length
          ? `<div class="empty"><div class="big">${tea ? "🍵" : "🍳"}</div>Tap the ingredients you have to see what you can ${tea ? "make" : "cook"}.</div>`
          : section("ready", tea ? "You can make" : "You can cook", ready)
            + (mill.length ? section("mill", "If you use the windmill", mill, `<p class="hint">You can make these after processing something you have. The dot is the windmill's color.</p>`) : "")
            + (close.length ? section("close", "One ingredient away", close) : "")
            + `<p class="hint" style="margin-top:.8rem">Amounts aren't checked, so make sure you have enough of each.</p>`;
        bindMore(main, update);
      };
      const find = () => {
        const ws = words(ui[queryKey]), phrase = searchText(ui[queryKey].trim());
        $("#browse", main).hidden = ws.length > 0;
        const list = ws.length ? usable.filter(x => matches(x, ws)).sort((x, y) => y._search.startsWith(phrase) - x._search.startsWith(phrase)) : [];
        $("#found", main).innerHTML = list.slice(0, 24).map(chip).join("") || (ws.length ? `<p class="hint">No ${tea ? "tea " : ""}ingredients match.</p>` : "");
      };
      const mark = (id, on) => {
        if (on) state.pantry[id] = true; else delete state.pantry[id];
        main.querySelectorAll(`[data-have="${id}"]`).forEach(x => { x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
      };
      const showSeason = () => {
        main.querySelectorAll(".seasonal [data-have]").forEach(x => { x.hidden = !inSeason(x.dataset.have); });
        main.querySelectorAll("[data-season]").forEach(x => x.classList.toggle("on", x.dataset.season === state.ingSeason));
      };
      main.addEventListener("click", e => {
        const season = e.target.closest("[data-season]");
        if (season) { state.ingSeason = season.dataset.season; save(); showSeason(); return; }
        const b = e.target.closest("[data-have]");
        if (b) mark(b.dataset.have, !has(b.dataset.have));
        else if (e.target.closest("#clear")) { usable.forEach(x => mark(x.id, false)); picked.clear(); }
        else return;
        save(); update();
      });
      $("#q", main).oninput = e => { ui[queryKey] = e.target.value; find(); };
      $("#star", main).onchange = e => { state.star = e.target.value; save(); update(); };
      $("#todo", main).onchange = e => { state.cookTodo = e.target.checked; save(); update(); };
      showSeason(); find(); update();
    },
  };
}

export const cookScreen = () => pantryScreen(false);
export const teaScreen = () => pantryScreen(true);
