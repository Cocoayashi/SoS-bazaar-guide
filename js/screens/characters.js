// All the characters.
import { $, esc } from "../util.js";
import { state, save } from "../state.js";
import { V } from "../data.js";
import { foot } from "../ui/parts.js";

export const charactersScreen = () => ({
  title: "Characters",
  html: `
    <div class="seg">${["All", "Romance", "Townsfolk"].map(k => `<button data-kind="${esc(k)}" class="${k === state.charKind ? "on" : ""}">${esc(k)}</button>`).join("")}</div>
    <div id="results"></div>
    ${foot()}`,
  bind(main) {
    const update = () => {
      const list = [...V.values()].filter(v => (state.charKind === "All" || v.romance === (state.charKind !== "Townsfolk")));
      $("#results", main).innerHTML = list.length ? `<div class="people">${list.map(v => `<a class="person" href="#/character/${v.id}">
          <img src="img/${esc(v.img)}" alt="" loading="lazy"><b>${esc(v.name)}</b><small>${esc(v.birthday)}</small></a>`).join("")}</div>`
        : `<div class="list"><div class="empty">${V.size ? "No characters match." : "Couldn't load the characters. Try again when you're online."}</div></div>`;
    };
    main.querySelectorAll("[data-kind]").forEach(b => b.onclick = () => {
      state.charKind = b.dataset.kind; save();
      main.querySelectorAll("[data-kind]").forEach(x => x.classList.toggle("on", x === b));
      update();
    });
    update();
  },
});
