// One character.
import { esc } from "../util.js";
import { ICON } from "../icons.js";
import { R, C, I, V, GIFTS, nameOf, imgOf, hrefOf } from "../data.js";
import { notFound } from "../router.js";
import { heartsLabel, colorDot, foot } from "../ui/parts.js";

function giftChip(id) {
  const g = GIFTS[id] || { name: id };
  const img = g.img || imgOf(id);
  const inner = `${img ? `<img src="img/${esc(img)}" alt="" loading="lazy">` : ""}${esc(g.name)}`;
  return C.has(id) || I.has(id) || R.has(id) ? `<a class="ing${img ? "" : " noimg"}" href="${hrefOf(id)}">${inner}</a>`
    : `<span class="ing${img ? "" : " noimg"}">${inner}</span>`;
}

/** kinds of gift where more than half the items are in the given list, e.g. [["Fish", 40, 45]] */
function giftKinds(ids) {
  const total = {}, got = {};
  for (const g of Object.values(GIFTS)) total[g.group] = (total[g.group] || 0) + 1;
  for (const id of ids) { const g = GIFTS[id].group; got[g] = (got[g] || 0) + 1; }
  return Object.keys(got).filter(g => g !== "Other" && got[g] / total[g] > 0.5)
    .sort((a, b) => got[b] / total[b] - got[a] / total[a] || total[b] - total[a]).map(g => [g, got[g], total[g]]);
}

function requestCard(q) {
  const reward = q.recipe ? `<a class="ing" href="#/recipe/${q.recipe}">${imgOf(q.recipe) ? `<img src="img/${esc(imgOf(q.recipe))}" alt="" loading="lazy">` : ""}${esc(nameOf(q.recipe))} recipe</a>`
    : `<b>${esc(q.reward)}</b>`;
  return `<div class="slot req"><div class="when">${q.hearts ? `<span class="hearts">${heartsLabel(q)}</span>` : esc(q.unlock)}</div>
    <div class="req-main"><div class="row-title">${esc(q.title)}</div><div class="req-task">${esc(q.task)}</div>
    ${q.steps.length ? `<ul>${q.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
    <div class="reward"><span>Reward</span> ${reward}</div></div></div>`;
}

export const characterScreen = id => {
  const v = V.get(id);
  if (!v) return notFound();
  const g = v.gifts;
  const hearts = v.requests.filter(q => q.hearts), other = v.requests.filter(q => !q.hearts);
  const bad = [...g.disliked, ...g.hated, ...g.mostHated];
  const kinds = ids => {
    const ks = giftKinds(ids);
    return ks.length ? `<div class="chips wrap">${ks.map(([k, n, t]) => `<span class="chip kind">${esc(k)} <span class="n">${n === t ? "all" : `${n} of ${t}`}</span></span>`).join("")}</div>`
      : `<p class="hint" style="margin:0">No whole category. See the full list.</p>`;
  };
  const full = (label, ids) => ids?.length ? `<details class="others"><summary>${label} (${ids.length})</summary><div class="chips wrap gift-list">${ids.map(giftChip).join("")}</div></details>` : "";
  return {
    title: v.name,
    back: true,
    html: `
      <div class="cols detail"><div class="col">
      <div class="hero">
        <div class="pic portrait"><img src="img/${esc(v.img)}" alt=""></div>
        <h2>${esc(v.name)}</h2>
        <div class="pills"><span class="pill">Birthday: ${esc(v.birthday)}</span>${v.romance ? `<span class="pill hot">${ICON.heart.replace("<svg", '<svg class="flame"')} Marriage candidate</span>` : ""}</div>
        ${/\w/.test(v.job) ? `<div class="base">${esc(v.job)}</div>` : ""}
      </div>
      <div class="section-title">Favorites</div>
      <div class="card facts">
        <div class="fact"><div class="k">Favorite gift</div><div class="v">${g.favorite.map(giftChip).join("")}</div></div>
        <div class="fact"><div class="k">Favorite color</div><div class="v color">${colorDot(v.color)}${esc(v.color)}</div></div>
      </div>
      ${hearts.length ? `<div class="section-title">Heart requests</div><div class="card">${hearts.map(requestCard).join("")}</div>` : ""}
      ${other.length ? `<div class="section-title">${hearts.length ? "Other requests" : "Requests"}</div><div class="card">${other.map(requestCard).join("")}</div>` : ""}
      </div><div class="col">
      <div class="section-title">Loves <span class="count">${g.loved.length}</span></div>
      <div class="card"><div class="chips wrap gift-list">${g.loved.slice(0, 24).map(giftChip).join("")}</div>${g.loved.length > 24 ? full("All loved gifts", g.loved) : ""}</div>
      <div class="section-title">Generally likes</div>
      <div class="card">${kinds([...g.favorite, ...g.loved, ...g.liked])}${full("All liked gifts", g.liked)}</div>
      <div class="section-title">Generally dislikes</div>
      <div class="card">${kinds(bad)}${full("Most hated", g.mostHated)}${full("Hated", g.hated)}${full("Disliked", g.disliked)}</div>
      <div class="section-title">Everything else</div>
      <div class="card">${full("Neutral gifts", g.ok)}${full("Won't accept", g.wontAccept)}</div>
      <div class="section-title">About</div>
      <div class="card"><div class="prose">${v.about.map(p => `<p>${esc(p)}</p>`).join("")}</div>
        <div class="kv"><div class="k">Home</div><div>${esc(v.home)}</div>${v.related.length ? `<div class="k">Family &amp; ties</div><div>${v.related.map(esc).join("<br>")}</div>` : ""}</div></div>
      </div></div>
      ${foot()}`,
  };
};
