// "In my storage" buttons.
import { esc } from "../util.js";
import { ICON } from "../icons.js";
import { state, save } from "../state.js";
import { INGS, nameOf } from "../data.js";

/* "In my storage" buttons: the same list as What can I cook? and Tea. Clicks are handled in one place, at the bottom of this file. */
const storeInner = (on, small) => `${on ? ICON.check : ICON.plus}${small ? "" : ` ${on ? "In my storage" : "Add to my storage"}`}`;

export function storeButton(id, small = false) {
  if (!INGS.some(x => x.id === id)) return "";
  const on = !!state.pantry[id];
  return `<button class="${small ? "store-mini" : "cook-btn store"}${on ? " on" : ""}" data-store="${id}" aria-pressed="${on}"${small ? ` aria-label="${esc(nameOf(id))} is in my storage"` : ""}>${storeInner(on, small)}</button>`;
}

/** One handler for every storage button on the page. */
export function onStorageClick(e) {
  const b = e.target.closest?.("[data-store]");
  if (!b) return;
  e.preventDefault(); // the small buttons sit inside a link to the ingredient
  const id = b.dataset.store, on = !state.pantry[id];
  if (on) state.pantry[id] = true; else delete state.pantry[id];
  save();
  document.querySelectorAll(`[data-store="${id}"]`).forEach(x => {
    x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); x.innerHTML = storeInner(on, x.classList.contains("store-mini"));
  });
}
