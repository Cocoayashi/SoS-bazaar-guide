// Items grouped under the windmill they're made at, so each windmill is named once.
import { esc } from "../util.js";
import { ingChip, colorDot } from "./parts.js";

/** items: [[item id, windmill name], ...], e.g. ["green-tea-tin", "Yellow Windmill"] */
export function windmillGroups(items) {
  const groups = new Map();
  for (const [id, windmill] of items) {
    const name = windmill || "Other";
    groups.set(name, [...(groups.get(name) || []), id]);
  }
  return [...groups].map(([name, ids]) => `<div class="mill-group">
    <div class="picker-label">${colorDot(name.split(" ")[0])}${esc(name)}</div>
    <div class="chips wrap">${ids.map(ingChip).join("")}</div></div>`).join("");
}
