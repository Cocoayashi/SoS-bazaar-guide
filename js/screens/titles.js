// Titles (the game's achievements): how to earn each one, its reward, and which ones you have.
import { $, esc } from "../util.js";
import { ICON } from "../icons.js";
import { state, save, ui } from "../state.js";
import { TITLES, words, matches } from "../data.js";
import { foot } from "../ui/parts.js";

const earned = t => !!state.titles[t.id];

/** Ticks or unticks the title whose button was tapped. Only the button changes, so nothing moves under your finger. */
export function tapTitle(e) {
  const b = e.target.closest("[data-title]");
  if (!b) return false;
  const t = TITLES.find(x => x.id === b.dataset.title);
  if (earned(t)) delete state.titles[t.id]; else state.titles[t.id] = true;
  save();
  b.outerHTML = tick(t);
  return true;
}

function progress() {
  const done = TITLES.filter(earned).length, pct = Math.round(done / (TITLES.length || 1) * 100);
  return `<div class="counter"><span>Earned <b>${done}</b> of ${TITLES.length} titles</span><span class="pct">${pct}%</span></div>
    <div class="bar"><div style="width:${pct}%"></div></div>
    <div class="progress-actions"><span class="hint" style="margin:0">Tap + when you've earned one.</span><a class="link-btn" href="#/backup">Back up</a></div>`;
}

const tick = t => `<button class="store-mini${earned(t) ? " on" : ""}" data-title="${t.id}" aria-pressed="${earned(t)}" aria-label="${esc(t.name)} is earned">${earned(t) ? ICON.check : ICON.plus}</button>`;
export const titleRow = t => `<div class="row title-row"><div class="row-main"><div class="row-title">${esc(t.name)}</div><div class="needs">${esc(t.how)}</div>
  <div class="reward"><span>Reward</span> ${esc(t.reward)}</div></div>${tick(t)}</div>`;

export const titlesScreen = () => {
  const groups = [...new Set(TITLES.map(t => t.group))];
  const pick = (value, now, text) => `<option value="${esc(value)}"${value === now ? " selected" : ""}>${esc(text)}</option>`;
  const count = g => { const all = TITLES.filter(t => t.group === g); return `${all.filter(earned).length} of ${all.length}`; };
  return {
    title: "Titles",
    html: `
      <div class="card progress" id="progress">${progress()}</div>
      <div class="search">${ICON.search}<input id="q" type="search" placeholder="Search titles, goals or rewards" value="${esc(ui.titleQuery)}" autocomplete="off"></div>
      <div class="toolbar">
        <div class="select"><select id="group" aria-label="Category">${pick("", state.titleGroup, "All categories")}${groups.map(g => pick(g, state.titleGroup, g)).join("")}</select></div>
        <div class="select"><select id="status" aria-label="Earned">${[["", "Earned or not"], ["todo", "Not earned yet"], ["done", "Earned"]].map(([v, t]) => pick(v, state.titleStatus, t)).join("")}</select></div>
      </div>
      <div id="results"></div>
      ${foot()}`,
    bind(main) {
      const update = () => {
        const ws = words(ui.titleQuery);
        const list = TITLES.filter(t => (!state.titleGroup || t.group === state.titleGroup) &&
          (!state.titleStatus || (state.titleStatus === "done") === earned(t)) && matches(t, ws));
        $("#results", main).innerHTML = groups.map(g => [g, list.filter(t => t.group === g)]).filter(([, ts]) => ts.length).map(([g, ts]) =>
          `<div class="section-title">${esc(g)} <span class="count" data-group="${esc(g)}">${count(g)}</span></div><div class="list">${ts.map(titleRow).join("")}</div>`).join("")
          || `<div class="list"><div class="empty">No titles match. Try a different search or filter.</div></div>`;
      };
      $("#q", main).oninput = e => { ui.titleQuery = e.target.value; update(); };
      for (const [id, key] of [["group", "titleGroup"], ["status", "titleStatus"]])
        $("#" + id, main).onchange = e => { state[key] = e.target.value; save(); update(); };
      $("#results", main).addEventListener("click", e => {
        if (!tapTitle(e)) return;
        $("#progress", main).innerHTML = progress();
        main.querySelectorAll("[data-group]").forEach(x => { x.textContent = count(x.dataset.group); });
      });
      update();
    },
  };
};
