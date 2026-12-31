// Tabs and page switching. Screens are registered in main.js.
import { $, esc } from "./util.js";
import { ICON } from "./icons.js";
import { state, save, ui } from "./state.js";
import { I, isCatch } from "./data.js";
import { searchBar, bindSearchBar } from "./screens/search.js";

export const screens = {};

// bottom tabs, each with the screens inside it (shown as sub-tabs under the title), and its icon if it isn't named after the tab.
// More opens a menu with its screens instead.
const TABS = [
  ["trends", "Trends", [["trends", "This month"], ["alltrends", "All trends"]]],
  ["recipes", "Recipes", [["recipes", "Recipes"], ["cook", "What can I cook?"], ["ingredients", "Pantry"]]],
  ["crops", "Crops", [["crops", "Crops"]]],
  ["fish", "Collection", [["fish", "Fish"], ["bugs", "Bugs"], ["titles", "Titles"], ["ranks", "Bazaar ranks"], ["outfits", "Outfits"]], "collection"],
  ["more", "More", [["characters", "Characters"], ["windmill", "Windmill recipes"], ["shops", "Shops"]], "menu"],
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
  const make = () => screens[name] ? screens[name](decodeURIComponent(arg || "")) : notFound();
  const screen = make();
  const tab = name === "item" && isCatch(I.get(decodeURIComponent(arg || ""))) ? "fish"
    : { recipe: "recipes", crop: "crops", item: "recipes", character: "more", shop: "more", trend: "trends", credits: null, backup: null }[name] ?? TABS.find(([, , subs]) => subs.some(([k]) => k === name))?.[0];
  const subs = TABS.find(([k]) => k === tab)?.[2] || [];
  const isSub = tab !== "more" && subs.length > 1 && subs.some(([k]) => k === name);
  if (isSub && state.sub[tab] !== name) { state.sub[tab] = name; save(); }

  if (!keepScroll && currentHash) scrollMemory[currentHash] = scrollY;
  const y = keepScroll ? scrollY : (scrollMemory[hash] || 0);
  currentHash = hash;

  document.title = `${screen.title} · Grand Bazaar Guide`;
  $("#app").innerHTML = `
    <header class="topbar">${screen.back ? `<button class="back" aria-label="Back" onclick="history.length > 1 ? history.back() : location.hash = '#/trends'">${ICON.back}</button>` : ""}<h1>${esc(screen.title)}</h1>${
      screen.rows ? `<button class="topbtn${state.showIng ? " on" : ""}" id="showIng" aria-pressed="${state.showIng}">${ICON.ings}<span>Show ingredients</span></button>` : ""}${
      isSub ? `<nav class="subtabs">${subs.map(([k, label]) => `<a href="#/${k}" class="${k === name ? "on" : ""}">${label}</a>`).join("")}</nav>` : ""}</header>
    <main>${screen.html}</main>
    <main id="found" hidden></main>
    <div class="menu" id="menu" hidden>${TABS.find(([k]) => k === "more")[2].map(([k, label]) => `<a href="#/${k}" class="${k === name ? "on" : ""}">${ICON[k]}${label}</a>`).join("")}</div>
    <div class="dock"><nav class="tabbar">${TABS.map(([k, label, subs, icon]) => {
      const inner = `${ICON[icon || k]}${esc(label)}`, on = k === tab ? "on" : "";
      // the sub-tab used last, unless it has moved to another tab since
      return k === "more" ? `<button id="more" class="${on}" aria-expanded="false" aria-controls="menu">${inner}</button>`
        : `<a href="#/${subs.some(([s]) => s === state.sub[k]) ? state.sub[k] : k}" class="${on}">${inner}</a>`;
    }).join("")}</nav>${searchBar(hash)}</div>`;
  screen.bind?.($("main"));
  bindSearchBar(hash, $("#find"), $("#found"), () => { // something was ticked in the results, so make the page again
    const fresh = document.createElement("main"), now = make();
    fresh.innerHTML = now.html;
    $("main").replaceWith(fresh);
    now.bind?.(fresh);
  });
  $("#showIng")?.addEventListener("click", () => { state.showIng = !state.showIng; save(); render(true); });
  scrollTo(0, y);
  if (!y && screen.openAt) $(screen.openAt)?.scrollIntoView(); // the part of the page a link was about
}

/** A link always shows the page itself. Going Back to a page you searched from shows the results again. */
export function leaveSearch(e) {
  if (e.defaultPrevented) return; // a + button inside the link was tapped, not the link
  const href = e.target.closest?.('a[href^="#/"]')?.getAttribute("href");
  if (!href || !ui.queries[href]) return;
  delete ui.queries[href];
  if (href === (location.hash || "#/trends")) { scrollTo(0, 0); render(true); } // already there, so the address won't change
  delete scrollMemory[href];
}

/** The More menu: its button opens and closes it, and so does tapping anywhere else, or Escape. */
export function onMenu(e) {
  const menu = $("#menu"), button = $("#more");
  if (!menu || (e.type === "keydown" && e.key !== "Escape")) return;
  menu.hidden = e.type === "keydown" || !(menu.hidden && e.target.closest?.("#more"));
  button.setAttribute("aria-expanded", !menu.hidden);
}

/** Links inside a page open at the top; Back and the tabs return to where you were. */
export function openAtTop(e) {
  if (e.defaultPrevented) return;
  const a = e.target.closest?.('main a[href^="#/"]');
  if (a) delete scrollMemory[a.getAttribute("href")];
}
