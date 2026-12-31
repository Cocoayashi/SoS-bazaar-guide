// "Sell price by quality" on recipe, crop and ingredient pages: short on phones, all stars on tablets.
import { ui, state, save } from "../state.js";
import { STARS, BRAND_BONUS, baseOf, brandId, canBrand, isBranded } from "../data.js";
import { render } from "../router.js";
import { priceTable } from "./parts.js";

const ALWAYS = ["0.5", "5", "7"]; // stars shown when it's short, plus the one picked in the lists

// a tablet or computer: roomy both ways, so a phone turned sideways doesn't count
const isBigScreen = () => matchMedia("(min-width: 700px) and (min-height: 600px)").matches;
const label = open => open ? "Show fewer" : `Show all ${STARS.length} star levels`;

export function priceCard(item) {
  const open = ui.pricesOpen[item.id] ?? isBigScreen();
  const rows = [...ALWAYS, state.star];
  return `<div class="card price-card${open ? " open" : ""}">${priceTable(baseOf(item), item, state.star, undefined, rows)}
    <button class="more" data-prices="${item.id}" aria-expanded="${open}">${label(open)}</button>
    ${canBrand(item) ? `<label class="toggle brand"><input type="checkbox" data-brand="${brandId(item)}"${isBranded(item) ? " checked" : ""}> Branded (sells for ×${BRAND_BONUS})</label>` : ""}</div>`;
}

/** The Branded tick, remembered per item. */
export function onBrandChange(e) {
  const id = e.target.dataset?.brand;
  if (!id) return;
  if (e.target.checked) state.branded[id] = true; else delete state.branded[id];
  save(); render(true);
}

/** One handler for the button. The choice is kept per item until the app is closed. */
export function onPricesClick(e) {
  const b = e.target.closest?.("[data-prices]");
  if (!b) return;
  const before = b.getBoundingClientRect().top;
  const open = b.closest(".price-card").classList.toggle("open");
  ui.pricesOpen[b.dataset.prices] = open;
  b.setAttribute("aria-expanded", open);
  b.textContent = label(open);
  // the rows above the button just went away: keep it under your finger instead of letting the page jump
  if (!open) scrollBy(0, b.getBoundingClientRect().top - before);
}
