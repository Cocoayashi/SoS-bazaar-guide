// "Crafted" ticks for windmill items, saved per windmill (Fertilizer can be made at all three).
import { esc } from "../util.js";
import { ICON } from "../icons.js";
import { state, save } from "../state.js";

export const isCrafted = x => !!state.crafted[x.key];

export const craftButton = x => `<button class="store-mini${isCrafted(x) ? " on" : ""}" data-craft="${esc(x.key)}" aria-pressed="${isCrafted(x)}" aria-label="${esc(x.name)} is crafted">${isCrafted(x) ? ICON.check : ICON.plus}</button>`;

/** Ticks or unticks the item whose button was tapped. Only the button changes, so nothing moves under your finger. */
export function tapCraft(e) {
  const b = e.target.closest("[data-craft]");
  if (!b) return false;
  e.preventDefault(); // the button can sit inside a link to the item
  const key = b.dataset.craft, on = !state.crafted[key];
  if (on) state.crafted[key] = true; else delete state.crafted[key];
  save();
  b.classList.toggle("on", on);
  b.setAttribute("aria-pressed", on);
  b.innerHTML = on ? ICON.check : ICON.plus;
  return true;
}
