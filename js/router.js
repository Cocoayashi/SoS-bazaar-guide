// Tabs and page switching. Screens are registered in main.js.
import { $, esc } from "./util.js";
import { ICON } from "./icons.js";
import { state, save, ui } from "./state.js";
import { I, isCatch } from "./data.js";
import { searchBar, bindSearchBar } from "./screens/search.js";

export const screens = {};

// bottom tabs, each with the screens inside it (shown as sub-tabs under the title), and its icon if it isn't named after the tab
const TABS = [
  ["trends", "Trends", [["trends", "This month"], ["alltrends", "All trends"]]],
  ["recipes", "Recipes", [["recipes", "Recipes"], ["cook", "What can I cook?"], ["windmill", "Windmill"], ["ingredients", "Pantry"]]],
  ["crops", "Crops", [["crops", "Crops"]]],
  ["fish", "Collection", [["fish", "Fish"], ["bugs", "Bugs & critters"], ["titles", "Titles"], ["ranks", "Bazaar ranks"]], "collection"],
  ["characters", "Characters", [["characters", "Characters"]]],
];

// old addresses that may still be saved on a device
const MOVED = { tea: "cook", calc: "trends", search: "trends" };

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
  const isMain = subs.some(([k]) => k === name); // a page from the menus, not one you opened from a list
  const isSub = subs.length > 1 && subs.some(([k]) => k === name);
  if (isSub && state.sub[tab] !== name) { state.sub[tab] = name; save(); }

  if (!keepScroll && currentHash) scrollMemory[currentHash] = scrollY;
  const y = keepScroll ? scrollY : (scrollMemory[hash] || 0);
  currentHash = hash;

  document.title = `${screen.title} · Grand Bazaar Guide`;
  $("#app").innerHTML = `
    <header class="topbar">${screen.back ? `<button class="back" aria-label="Back" onclick="history.length > 1 ? history.back() : location.hash = '#/trends'">${ICON.back}</button>` : ""}<h1>${esc(screen.title)}</h1>${
      screen.rows ? `<button class="topbtn${state.showIng ? " on" : ""}" id="showIng" aria-pressed="${state.showIng}">${ICON.ings}<span>Show ingredients</span></button>` : ""}${
      isSub ? `<nav class="subtabs">${subs.map(([k, label]) => `<a href="#/${k}" class="${k === name ? "on" : ""}">${label}</a>`).join("")}</nav>` : ""}${isMain ? searchBar() : ""}</header>
    <main>${screen.html}</main>
    <main id="found" hidden></main>
    <nav class="tabbar">${TABS.map(([k, label, , icon]) => `<a href="#/${state.sub[k] || k}" class="${k === tab ? "on" : ""}">${ICON[icon || k]}${esc(label)}</a>`).join("")}</nav>`;
  screen.bind?.($("main"));
  if (isMain) bindSearchBar($("#find"), $("main"), $("#found"));
  $("#showIng")?.addEventListener("click", () => { state.showIng = !state.showIng; save(); render(true); });
  scrollTo(0, y);
}

/** Going to a page from the menus ends the search; opening a result keeps it, so Back returns to the results. */
export function leaveSearch(e) {
  const href = ui.searchQuery && e.target.closest?.('a[href^="#/"]')?.getAttribute("href");
  if (!href || !TABS.some(([, , subs]) => subs.some(([k]) => href === "#/" + k))) return;
  ui.searchQuery = "";
  scrollTo(0, 0);
  delete scrollMemory[href];
  if (href === (location.hash || "#/trends")) render(true); // already there, so the address won't change
}

/** Links inside a page open at the top; Back and the tabs return to where you were. */
export function openAtTop(e) {
  const a = e.target.closest?.('main a[href^="#/"]');
  if (a) delete scrollMemory[a.getAttribute("href")];
}
