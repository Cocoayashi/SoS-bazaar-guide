// All the characters.
import { $, esc, norm } from "../util.js";
import { ICON } from "../icons.js";
import { state, save, ui } from "../state.js";
import { V } from "../data.js";
import { colorDot, foot } from "../ui/parts.js";

export const charactersScreen = () => ({
  title: "Characters",
  html: `
    <div class="search">${ICON.search}<input id="q" type="search" placeholder="Search characters" value="${esc(ui.charQuery)}" autocomplete="off"></div>
    <div class="seg">${["All", "Romance", "Townsfolk"].map(k => `<button data-kind="${esc(k)}" class="${k === state.charKind ? "on" : ""}">${esc(k)}</button>`).join("")}</div>
    <div id="results"></div>
    ${foot()}`,
  bind(main) {
    const update = () => {
      const q = norm(ui.charQuery.trim());
      const list = [...V.values()].filter(v => (state.charKind === "All" || v.romance === (state.charKind !== "Townsfolk")) && norm(v.name).includes(q));
      $("#results", main).innerHTML = list.length ? `<div class="people">${list.map(v => `<a class="person" href="#/character/${v.id}">
          <img src="img/${esc(v.img)}" alt="" loading="lazy"><b>${esc(v.name)}</b><small>${colorDot(v.color)}${esc(v.birthday)}</small></a>`).join("")}</div>`
        : `<div class="list"><div class="empty">${V.size ? "No characters match." : "Couldn't load the characters. Try again when you're online."}</div></div>`;
    };
    $("#q", main).oninput = e => { ui.charQuery = e.target.value; update(); };
    main.querySelectorAll("[data-kind]").forEach(b => b.onclick = () => {
      state.charKind = b.dataset.kind; save();
      main.querySelectorAll("[data-kind]").forEach(x => x.classList.toggle("on", x === b));
      update();
    });
    update();
  },
});
