// Starts the app: registers the screens, loads the data, draws the first page.
import { $, esc } from "./util.js";
import { syncState } from "./state.js";
import { index } from "./data.js";
import { screens, render, openAtTop, leaveSearch, onMenu } from "./router.js";
import { onStorageClick } from "./ui/storage-button.js";
import { onPricesClick, onBrandChange } from "./ui/price-card.js";
import { onWindmillClick } from "./ui/windmill-groups.js";
import { trendsScreen } from "./screens/trends.js";
import { allTrendsScreen } from "./screens/all-trends.js";
import { trendScreen } from "./screens/trend.js";
import { recipesScreen } from "./screens/recipes.js";
import { recipeScreen } from "./screens/recipe.js";
import { windmillScreen } from "./screens/windmill.js";
import { cookScreen } from "./screens/cook.js";
import { ingredientsScreen } from "./screens/ingredients.js";
import { itemScreen } from "./screens/ingredient.js";
import { cropsScreen } from "./screens/crops.js";
import { cropScreen } from "./screens/crop.js";
import { fishScreen } from "./screens/fish.js";
import { bugsScreen } from "./screens/bugs.js";
import { ranksScreen } from "./screens/ranks.js";
import { outfitsScreen } from "./screens/outfits.js";
import { shopsScreen, shopScreen } from "./screens/shops.js";
import { titlesScreen } from "./screens/titles.js";
import { charactersScreen } from "./screens/characters.js";
import { characterScreen } from "./screens/character.js";
import { backupScreen } from "./screens/backup.js";
import { creditsScreen } from "./screens/credits.js";

Object.assign(screens, {
  trends: trendsScreen,
  alltrends: allTrendsScreen,
  trend: trendScreen,
  recipes: recipesScreen,
  recipe: recipeScreen,
  cook: cookScreen,
  windmill: windmillScreen,
  ingredients: ingredientsScreen,
  item: itemScreen,
  crops: cropsScreen,
  crop: cropScreen,
  fish: fishScreen,
  bugs: bugsScreen,
  titles: titlesScreen,
  ranks: ranksScreen,
  outfits: outfitsScreen,
  shops: shopsScreen,
  shop: shopScreen,
  characters: charactersScreen,
  character: characterScreen,
  backup: backupScreen,
  credits: creditsScreen,
});

addEventListener("hashchange", () => render());
document.addEventListener("click", onStorageClick);
document.addEventListener("click", onPricesClick);
document.addEventListener("change", onBrandChange);
document.addEventListener("click", onWindmillClick);
document.addEventListener("click", openAtTop);
document.addEventListener("click", leaveSearch);
document.addEventListener("click", onMenu);
document.addEventListener("keydown", onMenu);

Promise.all([
  fetch("data/data.json").then(r => r.json()),
  // the rest of the app still works if one of these can't be loaded
  fetch("data/villagers.json").then(r => r.json()).catch(() => ({ villagers: [], items: {} })),
  fetch("data/critters.json").then(r => r.json()).catch(() => ({ critters: [] })),
  fetch("data/goods.json").then(r => r.json()).catch(() => ({ goods: [], windmill: [], trends: {} })),
  fetch("data/titles.json").then(r => r.json()).catch(() => ({ titles: [] })),
  fetch("data/ranks.json").then(r => r.json()).catch(() => ({ ranks: [] })),
  fetch("data/shops.json").then(r => r.json()).catch(() => ({ shops: [], outfits: [] })),
])
  .then(([data, people, bugs, goods, titles, ranks, shops]) => {
    index(data, people, bugs, goods, titles, ranks, shops); render();
    // the app can be open twice (two tabs, or two windows on iPad): pick up what the other one saved
    const sync = () => { if (syncState()) render(true); };
    addEventListener("storage", sync);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });
  })
  .catch(err => {
    $("#app").innerHTML = `<main><div class="empty"><div class="big">😿</div>Couldn't load the recipe data.<br><small>${esc(err.message)}</small></div></main>`;
  });

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js");
  // the browser can stop the picture download partway, so carry on each time the app opens
  navigator.serviceWorker.ready.then(reg => reg.active.postMessage("cache-images"));
}
