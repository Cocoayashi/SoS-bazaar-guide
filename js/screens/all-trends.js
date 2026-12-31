// Every trend in the game, by season.
import { SEASONS, esc } from "../util.js";
import { ICON } from "../icons.js";
import { state } from "../state.js";
import { D, seasonLabel, trendCount } from "../data.js";
import { foot } from "../ui/parts.js";

export function trendRow(t) {
  const count = (list, one, many) => list?.length && `${list.length} ${list.length === 1 ? one : many}`;
  const sub = [t.group, count(t.recipes, "recipe", "recipes"), count(t.crops, "crop", "crops"), count(t.fish, "fish", "fish"),
    count(t.bugs, "bug", "bugs"), count(t.goods, "good", "goods"), !trendCount(t) && "nothing in this app"].filter(Boolean).join(" · ");
  return `<a class="row" href="#/trend/${t.id}"><div class="row-main"><div class="row-title"><span class="dot s-${t.season}" style="display:inline-block;margin-right:.45rem"></span>${esc(t.name)}</div>
    <div class="row-sub">${state.active.includes(t.id) ? ICON.flame + " " : ""}${esc(sub)}</div></div></a>`;
}

export const allTrendsScreen = () => ({
  title: "All Trends",
  html: [...SEASONS, "Any"].map(s => [s, D.trends.filter(t => t.season === s)]).filter(([, ts]) => ts.length).map(([s, ts]) =>
    `<div class="section-title">${seasonLabel(s)} <span class="count">${ts.length}</span></div><div class="list">${ts.map(trendRow).join("")}</div>`).join("") + foot(),
});
