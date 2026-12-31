// Bazaar ranks: what each one costs and unlocks.
import { $, esc, fmt } from "../util.js";
import { ICON } from "../icons.js";
import { state, save } from "../state.js";
import { RANKS, SHOPS, V, imgOf, hrefOf } from "../data.js";
import { face, foot, thumb } from "../ui/parts.js";

const STORY = 7; // the ranks you reach by selling; after that you donate

const KINDS = [
  [["request", "stall"], "Requests that open something"],
  [["other"], "Also new"],
  [["buy"], "Upgrades you can buy"],
  [["shop"], "New in shops, once they're open"],
];

const cost = r => r.rank === 1 ? "Where you start" : r.rank <= STORY ? `${fmt(r.cost)} G in sales` : `Donate ${fmt(r.cost)} G`;

/** one thing a rank unlocks; a link when it has a page in the app */
function unlockRow(u) {
  const who = u.villager && V.get(u.villager);
  const shop = u.shop && SHOPS.find(s => s.id === u.shop);
  const href = shop ? `#/shop/${shop.id}` : who ? `#/character/${who.id}` : "";
  const tag = href ? "a" : "div";
  return `<${tag} class="row unlock"${href ? ` href="${href}"` : ""} data-unlock="${esc(u.name)}">${shop && u.kind !== "buy" ? `<div class="thumb shop-pic"><img src="img/${esc(shop.img)}" alt="" loading="lazy"></div>` : who ? face(who) : ""}
    <div class="row-main"><div class="row-title">${esc(u.name)}${u.kind === "stall" ? ` <small>stall</small>` : ""}</div>
    ${u.task ? `<div class="needs">${esc(u.task)}</div>` : ""}${u.note ? `<div class="note">${esc(u.note)}</div>` : ""}</div>
    ${u.price ? `<div class="row-price">${fmt(u.price)} G</div>` : ""}</${tag}>`;
}

const head = r => `<div class="rank-head"><span class="rank-no">${r.rank}</span><div><b>${esc(r.title)}</b><small>${cost(r)}</small></div></div>`;

const storyRank = r => `<section class="rank" data-rank="${r.rank}">${head(r)}<div class="list">${KINDS.map(([kinds, label]) => {
  const us = r.unlocks.filter(u => kinds.includes(u.kind));
  return us.length ? `<div class="list-label">${label}</div>${us.map(unlockRow).join("")}` : "";
}).join("")}</div></section>`;

/** a rank with a thank-you gift, and sometimes an upgrade you can buy */
function donationRow(r) {
  const { id, img, text } = r.reward, tag = id ? "a" : "div";
  return `<${tag} class="row unlock"${id ? ` href="${hrefOf(id)}"` : ""} data-rank="${r.rank}"><span class="rank-no">${r.rank}</span>${thumb(id ? imgOf(id) : img)}
    <div class="row-main"><div class="row-title">${esc(text)}</div><div class="note">${cost(r)}</div>
    ${r.unlocks.map(u => `<div class="unlocks">${ICON.plus}<span>Unlocks <b>${esc(u.name)}</b><br>${esc(u.note)}, ${fmt(u.price)} G</span></div>`).join("")}</div></${tag}>`;
}

/** for the search results: a rank, with whatever in it matches the search */
export function rankRow(r, matches) {
  const found = [...r.unlocks.map(u => [u.name, `${u.name} ${u.note} ${u.task || ""}`]), ...(r.reward ? [[`Reward: ${r.reward.text}`, r.reward.text]] : [])]
    .filter(([, text]) => matches(text)).map(([name]) => name);
  return `<a class="row unlock" href="#/ranks/${r.rank}" data-rank="${r.rank}"><span class="rank-no">${r.rank}</span>
    <div class="row-main"><div class="row-title">${esc(r.name)}</div>${found.length ? `<div class="needs">${esc(found.join(", "))}</div>` : ""}<div class="note">${cost(r)}</div></div></a>`;
}

const PARTS = [["story", "1–7 Main story"], ["after", "8–99 Post-game"]];

/** goTo: a rank to open at, when you come from a search result */
export const ranksScreen = goTo => {
  // not saved here: two open tabs at different ranks would answer each other forever
  if (+goTo) state.rankPart = +goTo <= STORY ? "story" : "after";
  const story = RANKS.filter(r => r.rank <= STORY), later = RANKS.filter(r => r.rank > STORY);
  const names = [...new Set(later.map(r => r.title))];
  const span = rs => rs.length > 1 ? `Ranks ${rs[0].rank}–${rs[rs.length - 1].rank}` : `Rank ${rs[0].rank}`;
  return {
    title: "Bazaar ranks",
    openAt: +goTo ? `main [data-rank="${+goTo}"]` : "",
    html: !RANKS.length ? `<div class="list"><div class="empty">Couldn't load the bazaar ranks. Try again when you're online.</div></div>` : `
      <div class="seg">${PARTS.map(([k, label]) => `<button data-part="${k}" class="${k === state.rankPart ? "on" : ""}" aria-pressed="${k === state.rankPart}">${label}</button>`).join("")}</div>
      <div id="story"${state.rankPart === "story" ? "" : " hidden"}><div class="rank-story">${story.map(storyRank).join("")}</div></div>
      <div id="after"${state.rankPart === "after" ? "" : " hidden"}>
      <p class="hint">Donate at the Town Bulletin Board to raise the rank. Each amount is for that rank alone, and Felix brings a thank-you gift the next morning. All of them together cost ${fmt(later.reduce((sum, r) => sum + r.cost, 0))} G.</p>
      ${names.map(n => { const rs = later.filter(r => r.title === n); return `<div class="section-title">${esc(n)} <span class="count">${span(rs)}</span></div><div class="list">${rs.map(donationRow).join("")}</div>`; }).join("")}</div>
      ${foot()}`,
    bind(main) {
      main.querySelectorAll("[data-part]").forEach(b => b.onclick = () => {
        state.rankPart = b.dataset.part; save();
        main.querySelectorAll("[data-part]").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
        for (const [k] of PARTS) $("#" + k, main).hidden = k !== state.rankPart;
        if (+goTo) history.replaceState(null, "", "#/ranks"); // so coming Back doesn't return to the searched rank's part
      });
    },
  };
};
