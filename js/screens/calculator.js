// Price calculator.
import { $, esc, fmt } from "../util.js";
import { state, save } from "../state.js";
import { D, priceAt } from "../data.js";
import { starSelect, priceTable, foot } from "../ui/parts.js";

export const calcScreen = () => ({
  title: "Price Calculator",
  html: `
    <p class="hint">Work out the price of any item from its ★0.5 base price.</p>
    <div class="card">
      <div class="field"><label for="base">Base price (★0.5)</label><input id="base" type="number" inputmode="numeric" min="0" placeholder="e.g. 1458" value="${esc(state.calcBase)}"></div>
      <div class="field"><label for="cstar">Quality</label>${starSelect("cstar", state.calcStar).replace(/Price at /g, "")}</div>
      <label class="toggle"><input type="checkbox" id="ctrend"${state.calcTrend ? " checked" : ""}> In an active trend (×${D.trendBonus})</label>
    </div>
    <div class="card calc-result"><div class="price" id="cprice">—</div><div class="detail" id="cdetail">Enter a base price.</div></div>
    <div class="card" id="ctable"></div>
    ${foot()}`,
  bind(main) {
    const update = () => {
      const base = parseFloat(state.calcBase);
      const ok = !isNaN(base);
      const m = D.starMultipliers[state.calcStar];
      $("#cprice", main).textContent = ok ? `${fmt(priceAt(base, state.calcStar, state.calcTrend))} G` : "—";
      $("#cdetail", main).textContent = ok ? `${fmt(base)} × ${m} (★${state.calcStar})${state.calcTrend ? ` × ${D.trendBonus} (trend)` : ""}, rounded down` : "Enter a base price.";
      $("#ctable", main).innerHTML = ok ? priceTable(base, { trends: ["any"] }, state.calcStar, state.calcTrend)
        : `<div class="empty">The full table appears here.</div>`;
    };
    $("#base", main).oninput = e => { state.calcBase = e.target.value; save(); update(); };
    $("#cstar", main).onchange = e => { state.calcStar = e.target.value; save(); update(); };
    $("#ctrend", main).onchange = e => { state.calcTrend = e.target.checked; save(); update(); };
    update();
  },
});
