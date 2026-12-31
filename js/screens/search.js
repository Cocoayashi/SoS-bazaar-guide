// The search bar on every main page. It looks through everything at once: recipes, crops, items, fish, bugs, windmill products, characters, trends, titles and bazaar ranks.
import { esc } from "../util.js";
import { ICON } from "../icons.js";
import { ui } from "../state.js";
import { D, C, I, R, T, V, FISH, BUGS, MILLED, TITLES, RANKS, fact, isCatch, nameOf, searchText, words } from "../data.js";
import { face, foot } from "../ui/parts.js";
import { recipeRow, cropRow, catchRow, goodRow, milledRow } from "../ui/rows.js";
import { tapCraft } from "../ui/craft-button.js";
import { storeButton } from "../ui/storage-button.js";
import { trendRow } from "./all-trends.js";
import { rankRow } from "./ranks.js";
import { titleRow, tapTitle } from "./titles.js";

const FEW = 5; // results shown per group before "Show all"

const requestText = q => searchText([q.title, q.task, q.reward, q.recipe ? nameOf(q.recipe) : ""].join(" "));

/** a character, with the request that matches the search (if that's why they're here) */
function personRow(v, ws) {
  const q = ws.every(w => searchText(v.name).includes(w)) ? null : v.requests.find(x => ws.every(w => requestText(x).includes(w)));
  return `<a class="row" href="#/character/${v.id}" data-person="${v.id}">${face(v)}
    <div class="row-main"><div class="row-title">${esc(v.name)}</div>${q ? `<div class="needs">Request: ${esc(q.title)}</div>` : ""}
    <div class="row-sub">${esc([v.birthday, v.gifts.favorite.length && `Favorite gift: ${v.gifts.favorite.map(nameOf).join(", ")}`].filter(Boolean).join(" · "))}</div></div></a>`;
}

/** what the + buttons in a group are for */
const TICKS = [["data-store", "tap + if it's in your storage"], ["data-craft", "tap + when crafted"], ["data-title", "tap + when earned"]];

/** the same row, with a storage button if it's something recipes use */
const withStore = (html, id) => html.replace(/<\/a>$/, `${storeButton(id, true)}</a>`);
const STORABLE = new Set([recipeRow, cropRow, goodRow, catchRow]);

let groups; // [{ label, row, items: [{ x, name, text }] }], made on the first search

function build() {
  const trendNames = x => (x.trends || []).map(t => T.get(t)?.name || "");
  const group = (label, list, row, more) => ({ label, row, items: list.map(x => {
    const name = searchText(x.name);
    return { x, name, text: [name, x._search || "", searchText(more(x).join(" "))].join(" ") };
  }).sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true })) });
  const goods = D.ingredients.filter(x => !isCatch(x) && !C.has(x.id) && !R.has(x.id));
  return [
    group("Recipes", D.recipes, recipeRow, () => []), // their search text already has ingredients and trends
    group("Crops & fruit", D.crops, cropRow, c => [...(c.seasons || []), ...trendNames(c)]),
    group("Ingredients & goods", goods, goodRow, x =>
      [fact(x, "Category") || "", fact(x, "Made At") || "", ...(x.inputs || []).flatMap(s => s.options.map(nameOf)), ...trendNames(x)]),
    group("Fish", FISH, catchRow, trendNames),
    group("Bugs & critters", BUGS, catchRow, trendNames),
    // the ones with their own page are already in the groups above
    group("More from the windmill", MILLED.filter(x => !I.has(x.id) && !C.has(x.id) && !R.has(x.id)), milledRow, x => [x.windmill]),
    group("Characters", [...V.values()], personRow, v => [v.birthday, v.job, ...v.gifts.favorite.map(nameOf), ...v.requests.map(requestText)]),
    group("Trends", D.trends, trendRow, t => [t.group || ""]),
    group("Titles", TITLES, titleRow, () => []),
    group("Bazaar ranks", RANKS, (r, ws) => rankRow(r, text => ws.some(w => searchText(text).includes(w))), r =>
      ["bazaar rank", r.reward?.text || "", ...r.unlocks.flatMap(u => [u.name, u.kind === "stall" ? "stall" : "", u.note, u.task])]),
  ];
}

/** 0 = the exact name, up to 4 = only mentioned somewhere (an ingredient, a reward...) */
function rank(item, q, ws) {
  if (item.name === q) return 0;
  if (item.name.startsWith(q)) return 1;
  if (ws.every(w => ` ${item.name}`.includes(` ${w}`))) return 2;
  return ws.every(w => item.name.includes(w)) ? 3 : 4;
}

function results() {
  const ws = words(ui.searchQuery), q = ws.join(" ");
  groups ||= build();
  const found = groups.map(g => {
    const hits = g.items.filter(i => ws.every(w => i.text.includes(w))).map(i => ({ x: i.x, rank: rank(i, q, ws) })).sort((a, b) => a.rank - b.rank);
    return { ...g, hits };
  }).filter(g => g.hits.length).sort((a, b) => a.hits[0].rank - b.hits[0].rank); // the best match's group comes first
  if (!found.length) return `<div class="list"><div class="empty">Nothing matches “${esc(ui.searchQuery.trim())}”. Check the spelling, or try a shorter word.</div></div>`;
  return found.map(({ label, row, hits }) => {
    const shown = ui.searchOpen[label] ? hits : hits.slice(0, FEW);
    const rows = shown.map(({ x }) => STORABLE.has(row) ? withStore(row(x), x.id) : row(x, ws)).join("");
    const tip = TICKS.find(([attr]) => rows.includes(attr))?.[1];
    return `<div class="section-title">${esc(label)} <span class="count">${tip ? `${tip} · ` : ""}<b>${hits.length}</b></span></div>
      <div class="list" data-found="${esc(label)}">${rows}${
        hits.length > shown.length ? `<button class="more" data-all="${esc(label)}">Show all ${hits.length}</button>` : ""}</div>`;
  }).join("");
}

export const searchBar = () => `<div class="search find">${ICON.search}<input id="find" type="search" placeholder="Search everything" aria-label="Search everything" value="${esc(ui.searchQuery)}" autocomplete="off" autocapitalize="off" enterkeyhint="search"></div>`;

/** While there's something in the bar, the results take the place of the page. */
export function bindSearchBar(input, page, box) {
  const update = () => {
    const on = !!ui.searchQuery.trim();
    box.innerHTML = on ? results() + foot() : "";
    box.hidden = !on;
    page.hidden = on;
  };
  input.oninput = e => { ui.searchQuery = e.target.value; ui.searchOpen = {}; update(); scrollTo(0, 0); };
  input.onkeydown = e => { if (e.key === "Enter") e.target.blur(); }; // puts the keyboard away
  // the storage buttons are handled in storage-button.js
  box.addEventListener("click", e => {
    const all = e.target.closest("[data-all]");
    if (all) { ui.searchOpen[all.dataset.all] = true; update(); }
    else tapTitle(e) || tapCraft(e);
  });
  update();
}
