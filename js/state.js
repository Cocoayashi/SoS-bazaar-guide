// What the app remembers on this device (saved), and what it only remembers while open (ui).

const STORE_KEY = "sosgb:v1";

export const state = Object.assign({
  season: "Spring",
  active: [],          // active trend ids
  star: "5",           // star level used in lists
  recipeCat: "All",
  recipeSort: "price",
  recipeTrend: "",     // "" | "active" | trend id
  cropSeason: "All",
  showRare: false,
  cooked: {},          // recipe id -> true
  favs: {},            // recipe id -> true
  caught: {},          // fish or bug id -> true
  fishSeason: "All",
  fishSpot: "",
  fishSize: "",
  fishWeather: "",
  fishStatus: "",      // "" | "todo" | "done"
  fishSort: "name",
  bugSeason: "All",
  bugKind: "",
  bugArea: "",
  bugWhen: "",         // "" | "Day" | "Night"
  bugWeather: "",
  bugStatus: "",       // "" | "todo" | "done"
  bugSort: "name",
  millColor: "All",    // "All" | "Red" | "Blue" | "Yellow"
  millKind: "",
  millOrder: "game",   // "game" | "name" | "price" | "time"
  millStatus: "",      // "" | "todo" | "done"
  crafted: {},         // windmill item key ("red:alpaca-yarn") -> true
  branded: {},         // crop or animal product id (the normal version) -> true: sells for 3x
  titles: {},          // title id -> true: earned
  outfits: {},         // outfit id -> true: collected
  outfitKind: "All",
  rankPart: "story",   // "story" | "after"
  outfitStatus: "",    // "" | "todo" | "done"
  titleGroup: "",
  titleStatus: "",     // "" | "todo" | "done"
  showIng: false,      // show ingredients in recipe rows
  recipeStatus: "",    // "" | "todo" | "done"
  recipeOrigin: "",    // origin tag
  ingKind: "All",
  ingSeason: "All",    // season shown in ingredient lists (crops, fruit and fish)
  ingSort: "name",     // "name" | "uses"
  charKind: "All",
  pantry: {},          // ingredient id -> true: what you have, for "What can I cook?"
  cookTodo: false,     // only show recipes not cooked yet
  sub: {},             // tab -> the sub-tab used last
}, JSON.parse(localStorage.getItem(STORE_KEY) || "{}"));

let lastSaved = localStorage.getItem(STORE_KEY);

export const save = () => localStorage.setItem(STORE_KEY, lastSaved = JSON.stringify(state));

/** Take over what another open tab or window saved, so saving here doesn't undo it. Returns true if anything changed. */
export function syncState() {
  const saved = localStorage.getItem(STORE_KEY);
  if (!saved || saved === lastSaved) return false;
  lastSaved = saved;
  // keep our own sub-tabs: render() saves them, and two tabs would answer each other forever
  Object.assign(state, JSON.parse(saved), { sub: state.sub });
  return true;
}
export const ui = { recipeQuery: "", cropQuery: "", fishQuery: "", bugQuery: "", millQuery: "", titleQuery: "", outfitQuery: "", queries: {}, searchOpen: {}, ingQuery: "", cookQuery: "", shown: {}, pricesOpen: {}, editTrends: false, quickCheck: false, fishQuick: false, bugQuick: false, millQuick: false };
export const isCaught = f => !!state.caught[f.id];

export function setCaught(id, on) {
  if (on) state.caught[id] = true; else delete state.caught[id];
  save();
}

export const isCooked = r => !!state.cooked[r.id];
export const isFav = r => !!state.favs[r.id];

export function setFav(id, on) {
  if (on) state.favs[id] = true; else delete state.favs[id];
  save();
}

export function setCooked(id, on) {
  if (on) state.cooked[id] = true; else delete state.cooked[id];
  save();
}
