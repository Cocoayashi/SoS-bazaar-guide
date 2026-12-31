// The shops in town and the stalls at the bazaar.
import { esc } from "../util.js";
import { SHOPS, V, imgOf, hrefOf } from "../data.js";
import { notFound } from "../router.js";
import { ICON } from "../icons.js";
import { face, foot, thumb } from "../ui/parts.js";

const openRank = s => +(s.unlock.match(/Bazaar rank (\d+)/)?.[1] || 0);
const photo = s => `<div class="thumb shop-pic"><img src="img/${esc(s.img)}" alt="" loading="lazy"></div>`;

/** found: names of things it sells that match a search */
export const shopRow = (s, found = []) => `<a class="row unlock" href="#/shop/${s.id}" data-shop="${s.id}">${photo(s)}
  <div class="row-main"><div class="row-title">${esc(s.name)}</div><div class="needs">${esc(s.sells)}</div>
  <div class="note">${esc(found.length ? `Sells ${found.slice(0, 4).join(", ")}${found.length > 4 ? ` and ${found.length - 4} more` : ""}` : `${s.owner} · ${s.days}`)}</div></div></a>`;

export const shopsScreen = () => {
  const groups = [["In town", SHOPS.filter(s => !s.stall)], ["At the bazaar from the start", SHOPS.filter(s => s.stall && !openRank(s))],
    ...[2, 3, 4, 5, 6].map(n => [`Opens at bazaar rank ${n}`, SHOPS.filter(s => openRank(s) === n)])];
  return {
    title: "Shops",
    html: !SHOPS.length ? `<div class="list"><div class="empty">Couldn't load the shops. Try again when you're online.</div></div>` :
      groups.map(([label, list]) => `<div class="section-title">${label} <span class="count">${list.length}</span></div><div class="list">${list.map(s => shopRow(s)).join("")}</div>`).join("") + foot(),
  };
};

/** something a shop sells; a link when it has a page in the app */
function saleRow(x) {
  if (x.group) return `<div class="list-label">${esc(x.group)}</div>`;
  const img = x.img || (x.id && imgOf(x.id)), tag = x.id ? "a" : "div";
  const note = [...x.bits, x.need].filter(Boolean).join(" · ");
  return `<${tag} class="row unlock"${x.id ? ` href="${hrefOf(x.id)}"` : ""} data-sale="${esc(x.name)}">${img ? thumb(img) : ""}
    <div class="row-main"><div class="row-title">${esc(x.name)}</div>${x.text ? `<div class="needs">${esc(x.text)}</div>` : ""}${note ? `<div class="note">${esc(note)}</div>` : ""}</div>
    ${x.price ? `<div class="row-price">${esc(x.price)}</div>` : ""}</${tag}>`;
}

export const shopScreen = id => {
  const s = SHOPS.find(x => x.id === id);
  if (!s) return notFound();
  const v = s.villager && V.get(s.villager);
  const fact = (k, val) => val ? `<div class="fact"><div class="k">${k}</div><div class="v">${esc(val)}</div></div>` : "";
  return {
    title: s.name,
    back: true,
    html: `
      <div class="cols detail"><div class="col">
      <div class="shop-hero"><img src="img/${esc(s.img)}" alt=""></div>
      <h2 class="shop-name">${esc(s.name)}</h2>
      ${v ? `<a class="row asked" href="#/character/${v.id}">${face(v)}<div class="row-main"><div class="row-title">${esc(v.name)}</div><div class="row-sub">Owner</div></div><span class="chev">${ICON.chevron}</span></a>` : ""}
      <div class="card facts">${v ? "" : fact("Owner", s.owner)}${fact("Open", s.days)}${fact("Hours", s.hours)}${fact("Unlock", s.unlock || "Open from the start")}</div>
      <div class="section-title">About</div>
      <div class="card"><div class="prose">${s.about.map(p => `<p>${esc(p)}</p>`).join("")}</div></div>
      </div><div class="col">
      ${s.outfits ? `<div class="section-title">For sale</div><div class="list"><a class="row" href="#/outfits"><div class="row-main"><div class="row-title">See every outfit</div><div class="row-sub">Hats, glasses and clothes, with what each color needs</div></div><span class="chev">${ICON.chevron}</span></a></div>` : ""}
      ${s.sections.map(x => `<div class="section-title">${esc(x.title || "Details")}${x.rows.length ? ` <span class="count">${x.rows.filter(r => r.name).length}</span>` : ""}</div>
        ${x.text.map(p => `<p class="hint">${esc(p)}</p>`).join("")}${x.rows.length ? `<div class="list">${x.rows.map(saleRow).join("")}</div>` : ""}`).join("")}
      </div></div>
      ${foot()}`,
  };
};
