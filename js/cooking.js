// Rules for ingredients: which recipes use one, what the windmills can make, what ends up in a recipe.
import { D, I, BASE } from "./data.js";

/**
 * How recipes use an item, split by how strictly they need it:
 *  needs      - this item (or one of its own upgrades) is the only choice for a slot
 *  choice     - one of several interchangeable choices (alts = the others)
 *  substitute - an upgrade that may replace its normal version (base)
 *  optional   - "Adapt Recipe" extra
 */
export function usage(id) {
  const out = { needs: [], choice: [], substitute: [], optional: [] };
  const upgradesOf = x => new Set([...BASE].filter(([, b]) => b === x).map(([u]) => u));
  const mine = upgradesOf(id);
  for (const r of D.recipes) {
    let best = null; // strongest use across slots: needs > choice > substitute
    for (const s of r.slots) {
      if (!s.options.includes(id)) continue;
      const base = BASE.get(id);
      let use;
      if (base && s.options.includes(base)) use = { kind: "substitute", base };
      else {
        const others = s.options.filter(o => o !== id && !mine.has(o));
        // list alternatives without their own upgrades ("Buffalo Milk", not also "Buffalo Milk +")
        const alts = others.filter(o => !others.includes(BASE.get(o)));
        use = others.length ? { kind: "choice", alts } : { kind: "needs" };
      }
      const rank = { needs: 3, choice: 2, substitute: 1 };
      if (!best || rank[use.kind] > rank[best.kind]) best = use;
    }
    if (best) out[best.kind].push({ r, ...best });
    else if (r.optional.includes(id)) out.optional.push({ r });
  }
  for (const k in out) out[k].sort((a, b) => b.r.basePrice - a.r.basePrice);
  return out;
}

/**
 * What the windmills can make from the ingredients you have, including things made from other milled things.
 * Returns item id -> the inputs used, one per slot. Easier (fewer-step) items come first.
 */
export function millable(has) {
  const made = new Map();
  for (let more = true; more;) {
    const round = [];
    for (const it of D.ingredients) {
      if (!it.inputs?.length || has(it.id) || made.has(it.id)) continue;
      const from = it.inputs.map(s => s.options.find(has) || s.options.find(o => made.has(o)));
      if (from.every(Boolean)) round.push([it.id, from]);
    }
    for (const [id, from] of round) made.set(id, from);
    more = round.length > 0;
  }
  return made;
}

/** Everything that can end up in these recipes: their ingredients, and whatever those are milled from. */
export function ingredientsFor(recipes, withOptional) {
  const ids = new Set(recipes.flatMap(r => [...r.slots.flatMap(s => s.options), ...(withOptional ? r.optional : [])]));
  for (const id of ids) for (const s of I.get(id)?.inputs || []) for (const o of s.options) ids.add(o); // a Set also visits ids added on the way
  return ids;
}
