// Tabs and page switching. Screens are registered in main.js.
import { $, esc } from "./util.js";
import { ICON } from "./icons.js";
import { state, save } from "./state.js";
import { I } from "./data.js";

export const screens = {};

// bottom tabs, each with the screens inside it (shown as sub-tabs under the title)
const TABS = [
  ["trends", "Trends", [["trends", "This month"], ["calc", "Calculator"]]],
  ["recipes", "Recipes", [["recipes", "Recipes"], ["cook", "What can I cook?"], ["ingredients", "Lookup"]]],
  ["crops", "Crops", [["crops", "Crops"]]],
  ["fish", "Fish", [["fish", "Fish"]]],
  ["characters", "Characters", [["characters", "Characters"]]],
];

// screens that are a second side of a sub-tab (the Food | Tea switch in What can I cook?)
const SIDES = { tea: "cook" };

const scrollMemory = {};

history.scrollRestoration = "manual"; // otherwise Back moves the page before its position is saved

let currentHash = "";

export function notFound() {
  return { title: "Not found", back: true, html: `<div class="empty"><div class="big">🧺</div>That page doesn't exist.</div>` };
}

export function render(keepScroll = false) {
  const hash = location.hash || "#/trends";
  const [, name = "trends", arg] = hash.split("/");
  const screen = screens[name] ? screens[name](decodeURIComponent(arg || "")) : notFound();
  const sub = SIDES[name] || name;
  const tab = name === "item" && I.get(decodeURIComponent(arg || ""))?.isFish ? "fish"
    : { recipe: "recipes", crop: "crops", item: "recipes", character: "characters", trend: "trends", credits: null, backup: null }[name] ?? TABS.find(([, , subs]) => subs.some(([k]) => k === sub))?.[0];
  const subs = TABS.find(([k]) => k === tab)?.[2] || [];
  const isSub = subs.length > 1 && subs.some(([k]) => k === sub);
  if (isSub && state.sub[tab] !== name) { state.sub[tab] = name; save(); }
  if (sub === "cook" && state.sub.cook !== name) { state.sub.cook = name; save(); } // Food or Tea

  if (!keepScroll && currentHash) scrollMemory[currentHash] = scrollY;
  const y = keepScroll ? scrollY : (scrollMemory[hash] || 0);
  currentHash = hash;

  document.title = `${screen.title} · Grand Bazaar Guide`;
  $("#app").innerHTML = `
    <header class="topbar">${screen.back ? `<button class="back" aria-label="Back" onclick="history.length > 1 ? history.back() : location.hash = '#/trends'">${ICON.back}</button>` : ""}<h1>${esc(screen.title)}</h1>${
      screen.rows ? `<button class="topbtn${state.showIng ? " on" : ""}" id="showIng" aria-pressed="${state.showIng}">${ICON.ings}<span>Ingredients</span></button>` : ""}${
      isSub ? `<nav class="subtabs">${subs.map(([k, label]) => `<a href="#/${k === "cook" ? state.sub.cook || k : k}" class="${k === sub ? "on" : ""}">${label}</a>`).join("")}</nav>` : ""}</header>
    <main>${screen.html}</main>
    <nav class="tabbar">${TABS.map(([k, label]) => `<a href="#/${state.sub[k] || k}" class="${k === tab ? "on" : ""}">${ICON[k]}${esc(label)}</a>`).join("")}</nav>`;
  screen.bind?.($("main"));
  $("#showIng")?.addEventListener("click", () => { state.showIng = !state.showIng; save(); render(true); });
  scrollTo(0, y);
}

/** Links inside a page open at the top; Back and the tabs return to where you were. */
export function openAtTop(e) {
  const a = e.target.closest?.('main a[href^="#/"]');
  if (a) delete scrollMemory[a.getAttribute("href")];
}
