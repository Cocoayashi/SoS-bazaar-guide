// Items grouped under the windmill they're made at, so each windmill is named once.
import { esc } from "../util.js";
import { state, save, ui } from "../state.js";
import { ingChip, colorDot } from "./parts.js";

/** html for text like "Blue Windmill (Purple Wonderstone required)", with the windmill's name as a link to everything it makes */
export const windmillLink = text => esc(text).replace(/(Red|Blue|Yellow|Any) Windmill/, (name, color) =>
  `<a class="mill-link" href="#/windmill" data-windmill="${color === "Any" ? "All" : color}">${name}</a>`);

/** Tapping a windmill's name: show that windmill's whole list, without filters left over from last time. */
export function onWindmillClick(e) {
  const a = e.target.closest?.("[data-windmill]");
  if (!a) return;
  Object.assign(state, { millColor: a.dataset.windmill, millKind: "", millStatus: "" });
  ui.millQuery = "";
  save();
}

/** items: [[item id, windmill name], ...], e.g. ["green-tea-tin", "Yellow Windmill"] */
export function windmillGroups(items) {
  const groups = new Map();
  for (const [id, windmill] of items) {
    const name = windmill || "Other";
    groups.set(name, [...(groups.get(name) || []), id]);
  }
  return [...groups].map(([name, ids]) => `<div class="mill-group">
    <div class="picker-label">${colorDot(name.split(" ")[0])}<span>${windmillLink(name)}</span></div>
    <div class="chips wrap">${ids.map(ingChip).join("")}</div></div>`).join("");
}
