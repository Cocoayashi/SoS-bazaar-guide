# Grand Bazaar Guide

An offline phone app for **Story of Seasons: Grand Bazaar** (2025 remake). It covers all 266 recipes, the crops, fruits and rare variants, sell prices at every star level, and this month's bazaar trends.

- **Trends:** pick the 4 trends shown in-game and see the best-paying recipes and crops right now (×1.3, no stacking).
- **Recipes:** search by name, ingredient or trend; filter by category or trend; sort by price at any star level.
- **Crops:** filter by season, with seed price, grow time, regrowth, and every recipe a crop is used in (directly, optionally, or through a windmill product).
- **What can I cook?** (inside the Recipes tab): tick the ingredients you have to see what you can make, what you could make after using the windmill, and what you're one ingredient away from. Teas are included.
- **More** is a menu with Characters, Windmill recipes and Shops.
- **Shops:** the 2 shops and 21 bazaar stalls: owner, hours, how to unlock them, and everything they sell.
- **Windmill recipes:** everything the three windmills make, with ingredients, price and time. Tick off what you've crafted, with progress toward the crafting titles.
- **Pantry** (inside the Recipes tab): look up any ingredient, like Butter +, and see every recipe that uses it.
- **Collection:** fish, bugs, titles (the game's achievements), bazaar ranks (what each of the 99 costs and unlocks, split into main story and post-game) and outfits (every color, with materials and price). Tick off what you've caught, and see when, where and in what weather to find each one. Bugs have maps, and titles show how to earn them and their rewards.
- **Characters:** heart requests and rewards, favorite gift and color, and what each villager likes and dislikes.
- **Search:** a bar at the very bottom of every page that looks through everything in the app. You can add ingredients to your storage from the results. Best matches come first, then things that only mention the word (recipes using an ingredient, a title's reward, a character's request).

Price = floor(base × star multiplier × 1.3 if trending). The star multipliers are in `data/data.json` (`starMultipliers`).

## Files
- `index.html`, `app.css`: the page and its styles
- `js/`: the app's code
  - `main.js` starts the app; `router.js` handles tabs and page switching
  - `screens/`: one file per screen
  - `ui/`: pieces shared by screens (list rows, chips, buttons)
  - `data.js` (game data), `cooking.js` (ingredient and windmill rules), `state.js` (what's saved on the device), `util.js`, `icons.js`
  - when you add a file here, add it to the list in `sw.js` too, or it won't work offline
- `data/data.json`: all game data. `data/validation.txt` is the last data check.
- `data/villagers.json`: characters, requests and gift preferences. `data/villagers-validation.txt` is its last check.
- `data/critters.json`: bugs and critters. `data/critters-validation.txt` is its last check.
- `data/goods.json`: windmill products, and the goods in trends like Wool, Ore and Bouquets. `data/goods-validation.txt` is its last check.
- `data/shops.json`: shops, what they sell, and outfits.
- `data/ranks.json`: the bazaar ranks.
- `data/titles.json`: every title, how to earn it and its reward.
- `img/`: pictures (WebP). `icons/`: home-screen icons.
- `sw.js`, `manifest.webmanifest`: offline support and installing
- `tools/`: scripts that rebuild the data from StratsWiki (see `tools/README.md`)
- `CREDITS.md`: where the data comes from

## Try it on your PC
From this folder, run `py -m http.server 8000`, then open http://localhost:8000.

## Put it on your phone (GitHub Pages)
1. On github.com, open the repo → **Settings** → **Pages**.
2. Under "Branch", choose `main` and `/ (root)`, then **Save**.
3. After a minute, the app is live at `https://cocoayashi.github.io/SoS-bazaar-guide/`.
4. On the iPhone, open that link in **Safari** → **Share** → **Add to Home Screen**.
5. Open it once while online. After that it works offline, including the pictures (they download in the background).
