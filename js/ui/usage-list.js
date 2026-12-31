// The "Used in" lists on ingredient pages.
import { esc } from "../util.js";
import { BASE, nameOf } from "../data.js";
import { usage } from "../cooking.js";
import { pagedList } from "./parts.js";
import { recipeRow } from "./rows.js";

export function usageSections(id) {
  const u = usage(id);
  const name = nameOf(id);
  const sec = (key, title, items, rowFn, note = "") => items.length
    ? `<div class="section-title">${title} <span class="count">${items.length}</span></div>${note}${pagedList(key + id, items, rowFn)}` : "";
  const altText = alts => "or " + (alts.length > 3 ? `${alts.slice(0, 3).map(nameOf).join(", ")} +${alts.length - 3} more` : alts.map(nameOf).join(", "));
  const any = u.needs.length + u.choice.length + u.substitute.length + u.optional.length;
  if (!any) return `<div class="section-title">Used in</div><div class="list"><div class="empty">Not used in any recipe.</div></div>`;
  return [
    sec("needs-", "Needs it", u.needs, x => recipeRow(x.r)),
    sec("choice-", "One of a few choices", u.choice, x => recipeRow(x.r, altText(x.alts))),
    sec("sub-", `Can stand in for ${esc(BASE.has(id) ? nameOf(BASE.get(id)) : "")}`, u.substitute, x => recipeRow(x.r),
      `<p class="hint">Any recipe that takes ${esc(nameOf(BASE.get(id) || ""))} can use ${esc(name)} instead.</p>`),
    sec("opt-", "Optional extra", u.optional, x => recipeRow(x.r)),
  ].join("");
}
