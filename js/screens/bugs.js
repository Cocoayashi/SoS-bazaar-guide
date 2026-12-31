// The bugs and critters list.
import { BUGS, fact } from "../data.js";
import { catchScreen, WEATHER } from "../ui/catch-list.js";

const each = pick => [...new Set(BUGS.flatMap(pick))].sort();
const kind = b => [fact(b, "Category")];

export const bugsScreen = () => catchScreen({
  key: "bug", title: "Bugs & Critters", items: BUGS, word: "bugs & critters", placeholder: "Search bugs or places",
  filters: [
    { key: "Kind", label: "Kind", any: "Any kind", options: each(kind), values: kind },
    { key: "Area", label: "Area", any: "Any area", options: each(b => b.areas), values: b => b.areas },
    { key: "When", label: "Time of day", any: "Any time", options: [["Day", "Day (6 AM–6 PM)"], ["Night", "Night (6 PM–5 AM)"]], values: b => b.when },
    WEATHER,
  ],
});
