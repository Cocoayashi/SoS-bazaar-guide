// The fish list.
import { FISH, SPOTS, fact } from "../data.js";
import { catchScreen, WEATHER } from "../ui/catch-list.js";

export const fishScreen = () => catchScreen({
  key: "fish", title: "Fish", items: FISH, word: "fish", placeholder: "Search fish or fishing spots",
  filters: [
    { key: "Spot", label: "Fishing spot", any: "Any spot", options: SPOTS, values: f => f.spots || [] },
    WEATHER,
    { key: "Size", label: "Size", any: "Any size", options: ["Small Fish", "Medium Fish", "Large Fish", "Guardian"], values: f => [fact(f, "Category")] },
  ],
});
