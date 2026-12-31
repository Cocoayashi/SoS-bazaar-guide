// Starts the app: registers the screens, loads the data, draws the first page.
import { $, esc } from "./util.js";
import { syncState } from "./state.js";
import { index } from "./data.js";
import { screens, render, openAtTop } from "./router.js";
import { onStorageClick } from "./ui/storage-button.js";
import { onPricesClick } from "./ui/price-card.js";
import { trendsScreen } from "./screens/trends.js";
import { trendScreen } from "./screens/trend.js";
import { calcScreen } from "./screens/calculator.js";
import { recipesScreen } from "./screens/recipes.js";
import { recipeScreen } from "./screens/recipe.js";
import { cookScreen, teaScreen } from "./screens/cook.js";
import { ingredientsScreen } from "./screens/ingredients.js";
import { itemScreen } from "./screens/ingredient.js";
import { cropsScreen } from "./screens/crops.js";
import { cropScreen } from "./screens/crop.js";
import { fishScreen } from "./screens/fish.js";
import { charactersScreen } from "./screens/characters.js";
import { characterScreen } from "./screens/character.js";
import { backupScreen } from "./screens/backup.js";
import { creditsScreen } from "./screens/credits.js";

Object.assign(screens, {
  trends: trendsScreen,
  trend: trendScreen,
  calc: calcScreen,
  recipes: recipesScreen,
  recipe: recipeScreen,
  cook: cookScreen,
  tea: teaScreen,
  ingredients: ingredientsScreen,
  item: itemScreen,
  crops: cropsScreen,
  crop: cropScreen,
  fish: fishScreen,
  characters: charactersScreen,
  character: characterScreen,
  backup: backupScreen,
  credits: creditsScreen,
});

addEventListener("hashchange", () => render());
document.addEventListener("click", onStorageClick);
document.addEventListener("click", onPricesClick);
document.addEventListener("click", openAtTop);

Promise.all([
  fetch("data/data.json").then(r => r.json()),
  // the rest of the app still works if the characters can't be loaded
  fetch("data/villagers.json").then(r => r.json()).catch(() => ({ villagers: [], items: {} })),
])
  .then(([data, people]) => {
    index(data, people); render();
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
