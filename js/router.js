// Tabs and page switching. Screens are registered in main.js.
import { $, esc } from "./util.js";
import { ICON } from "./icons.js";
import { state, save } from "./state.js";
import { I, isCatch } from "./data.js";

export const screens = {};

// bottom tabs, each with the screens inside it (shown as sub-tabs under the title), and its icon if it isn't named after the tab
const TABS = [
  ["trends", "Trends", [["trends", "This month"], ["alltrends", "All trends"], ["calc", "Calculator"]]],
  ["recipes", "Recipes", [["recipes", "Recipes"], ["cook", "What can I cook?"], ["windmill", "Windmill"], ["ingredients", "Lookup"]]],
  ["crops", "Crops", [["crops", "Crops"]]],
  ["fish", "Collection", [["fish", "Fish"], ["bugs", "Bugs & critters"], ["titles", "Titles"]], "collection"],
  ["characters", "Characters", [["characters", "Characters"]]],
  ["search", "Search", [["search", "Search"]]],
];

// old addresses that may still be saved on a device
const MOVED = { tea: "cook" };

const scrollMemory = {};

history.scrollRestoration = "manual"; // otherwise Back moves the page before its position is saved

let currentHash = "";

export function notFound() {
  return { title: "Not found", back: true, html: `<div class="empty"><div class="big">🧺</div>That page doesn't exist.</div>` };
}

export function render(keepScroll = false) {
  const hash = location.hash || "#/trends";
  const [, link = "trends", arg] = hash.split("/");
  const name = MOVED[link] || link;
  const screen = screens[name] ? screens[name](decodeURIComponent(arg || "")) : notFound();
  const tab = name === "item" && isCatch(I.get(decodeURIComponent(arg || ""))) ? "fish"
    : { recipe: "recipes", crop: "crops", item: "recipes", character: "characters", trend: "trends", credits: null, backup: null }[name] ?? TABS.find(([, , subs]) => subs.some(([k]) => k === name))?.[0];
  const subs = TABS.find(([k]) => k === tab)?.[2] || [];
  const isSub = subs.length > 1 && subs.some(([k]) => k === name);
  if (isSub && state.sub[tab] !== name) { state.sub[tab] = name; save(); }

  if (!keepScroll && currentHash) scrollMemory[currentHash] = scrollY;
  const y = keepScroll ? scrollY : (scrollMemory[hash] || 0);
  currentHash = hash;

  document.title = `${screen.title} · Grand Bazaar Guide`;
  $("#app").innerHTML = `
    <header class="topbar">${screen.back ? `<button class="back" aria-label="Back" onclick="history.length > 1 ? history.back() : location.hash = '#/trends'">${ICON.back}</button>` : ""}<h1>${esc(screen.title)}</h1>${
      screen.rows ? `<button class="topbtn${state.showIng ? " on" : ""}" id="showIng" aria-pressed="${state.showIng}">${ICON.ings}<span>Ingredients</span></button>` : ""}${
      isSub ? `<nav class="subtabs">${subs.map(([k, label]) => `<a href="#/${k}" class="${k === name ? "on" : ""}">${label}</a>`).join("")}</nav>` : ""}</header>
    <main>${screen.html}</main>
    <nav class="tabbar">${TABS.map(([k, label, , icon]) => `<a href="#/${state.sub[k] || k}" class="${k === tab ? "on" : ""}">${ICON[icon || k]}${esc(label)}</a>`).join("")}</nav>`;
  screen.bind?.($("main"));
  $("#showIng")?.addEventListener("click", () => { state.showIng = !state.showIng; save(); render(true); });
  scrollTo(0, y);
}

/** Links inside a page open at the top; Back and the tabs return to where you were. */
export function openAtTop(e) {
  const a = e.target.closest?.('main a[href^="#/"]');
  if (a) delete scrollMemory[a.getAttribute("href")];
}
