# Grand Bazaar Cookbook — Plan (updated 2026-12-29)

An offline phone app (PWA) for **Story of Seasons: Grand Bazaar** (2025 remake): crops, recipes, star-level sell prices and bazaar trends, with all data inside the app.

## What's new in this update
- **Star multipliers are now complete.** The Reddit Yellow Brooch post gives the value at every half star. Multipliers (value ÷ ★0.5 value):
  - ★0.5 1.0 · ★1 1.0339 · ★1.5 1.0678 · ★2 1.1162 · ★2.5 1.1647 · ★3 1.2337 · ★3.5 1.3028
  - ★4 1.4014 · ★4.5 1.5001 · ★5 1.6501 · ★5.5 1.8002 · ★6 2.15 · ★6.5 2.4998 · ★7 2.9999
- **Conflict at ★5:** the wiki's recipe prices give 1.6×, but the Brooch gives 1.65×. ★7 (3.0×) agrees. Settled on the brooch amount of 1.65
- **Rounding:** prices round down to whole G (the Reddit poster says so, and the numbers match).
- **Trends checked online:**
  - StratsWiki says 4 new trends become active each month, and any item in at least one of them sells for 1.3× at the bazaar.
- **Stacking is settled:** you confirmed overlapping trends don't stack, so the bonus is a flat 1.3×.
- **More trend groups found:** StratsWiki also lists Bouquets, Accessories, Perfumes, Dyes, Medals and Tea Tins. Their seasons still need checking.
- **Winter trend names** (Small/Medium-Large Winter Fish, Warm Recipes) could only be partly read. Check them on the StratsWiki trends page during the scrape.

## Decisions now made
- **Phone:** iPhone. Install from Safari → Share → Add to Home Screen.
- **Hosting:** your GitHub account plus GitHub Pages. You do the git steps in GitHub Desktop.
- **Existing calculator:** the `sos-price-calculator` folder in Documents\GitHub becomes the Prices screen of this app. Its `data.js` multipliers move into `data.json`, and that separate folder is then retired.

## Data pipeline (unchanged except prices)
1. Scrape StratsWiki once (about 1 request per second): 266 recipes, about 35 crops plus variants, and the full trends page.
2. Normalize into `data.json`, with all 14 `starMultipliers` instead of 3.
3. Validate the counts, flag unknown ingredients and trend names, and spot-check about 10 recipes against the game.
4. Prices are worked out for every star: floor(base × star multiplier × 1.3 if trending).

## Features (unchanged)
- Home/Trends: tick this month's 4 trends and see the best-paying recipes.
- Recipes, recipe page, crops, crop page, trends pages, and one search box.
- Each recipe page shows a price table for all 14 star levels, with a trend toggle.

## Build phases
1. Data: scraper, `data.json` and a validation report.
2. Skeleton app with navigation between recipes, crops and trends.
3. Prices and trends, reusing the calculator logic.
4. Search and filters.
5. PWA offline cache and iPhone home-screen icon.
6. Create the GitHub repo (you), enable Pages, install on the iPhone.

## Decided 2026-12-29
- **★5 uses 1.65×** (the Reddit Brooch curve) for every item. Prices are worked out from the base price and that curve, not copied from the wiki's ★5 and ★7 prices. The wiki's ★0.5 price is the base.
- **Scope: recipes and crops only.** Trend pages list only the recipes and crops in each trend. Fish, bugs, flowers, ore and crafted-only trends still appear in the trend picker, but they show no items.

- **Repo: public**, with free GitHub Pages.
- **Credits:** a small "Credits" link at the bottom of the app (a quiet footer, out of the way) opens a page naming StratsWiki, the Reddit star-curve post and the game's owner. The same text is in `CREDITS.md`.
- **Pictures:** the app includes the wiki's dish, crop and ingredient pictures, stored in `img/` so they work offline.

## Phase 1 status: data done (2026-12-29)
- `data/data.json` (about 470 KB): **266 recipes**, 35 crops, 15 tree fruits, 44 rare variants, 174 other ingredients and 51 trends. `data/validation.txt` reports 0 problems.
- **Recipe categories:** Salad 12, Soup 10, Side 56, Main Dish 80, Dessert 41, Juice 22, Tea 30, Other 15. The wiki's "Other Recipes" group is split into Juice, Tea and Other.
- **Prices:** for all 266 recipes, the wiki's ★7 price equals 3× its base price, which matches the star curve.
- **Crops** include tree fruits and rare variants (Giant Tomato and so on, linked to their normal crop). Each crop has:
  - `usedIn`: recipes that need it
  - `usedInOptional`: recipes where it's an optional "Adapt Recipe" ingredient
  - `usedInVia`: recipes it reaches through a windmill product (Wheat → Wheat Flour → 64 recipes)
- **Trend membership comes from the wiki's trends page**, which is the official list. The recipe pages' own short tags ("Yellow Dish") were cross-checked against it and agree.
- **Trends with no recipes or crops** (fish, bugs, ore and so on) still appear in the trend picker but list no items.
- **Utensils left out:** you already own the Frying Pan, Cooking Pot and Oven, so the app doesn't show or filter by them (decided 2026-12-29).
- `tools/`: `fetch.py` (polite downloader) and `parse.py` (pages → JSON). See `tools/README.md`.

## Phases 2–5 status: app built (2026-12-29)
- **Screens:**
  - Trends: season, a picker that collapses once 4 are picked, and best recipes and crops to sell
  - Recipes: search, category, trend filter, sort and star level
  - Recipe page: ingredients with pictures, optional ingredients, prices at all 14 stars (normal and trending), effect and how to learn
  - Crops: season filter and rare-variant toggle
  - Crop and ingredient pages, trend pages, the calculator, and Credits (linked from a small footer)
- **"Used in" is split by how strictly a recipe needs the item** (computed in `js/cooking.js`):
  - **Needs it:** the only choice for a slot, apart from the item's own upgrades
  - **One of a few choices:** the row shows the alternatives
  - **Can stand in for X:** an upgrade, meaning a rare crop or a "+" item, used where X works
  - **Optional extra** and **used via windmill** are listed separately
- **Look:** warm cream and brown theme, rounded cards, season colors and automatic dark mode.
- **Offline:** `sw.js` caches the app files and data, then all pictures in the background. The home-screen icon is in `icons/`.
- The old calculator's `data.js` has been removed. Its star values are in `data/data.json`.

## Added 2026-12-29 (round 2)
- **iPad layout:** lists show two columns. Detail pages and the trends screen split into two columns when the iPad is sideways, and the tab bar floats.
- **Ingredients switch** in the top bar: every recipe row on every screen shows one ingredient per slot, with "+n" when other items also work. Your choice is remembered.
- **Cooked tracking** for the "cook everything once" achievement:
  - a "Mark as cooked" button on recipe pages and green checks in all lists
  - a progress bar, a "Not cooked yet / Cooked" filter, and Check-off mode (tap rows to tick)
  - Back up: a copy-and-paste code to save progress or move it between devices. Progress is stored per device.
- **Origin:** a "Where to get it" card on recipe pages with tags (shop name, Villager request, Bookshelf, Festival, Letter, Happy Shoppe, From the start), and a "Where to get" filter in Recipes. Tapping a tag opens that filter.

- **Favorites:**
  - a heart button on recipe pages and a small heart in lists
  - a "♥ Favorites" filter at the front of the Recipes category row
  - a "Your favorites" section at the top of the Trends results, trending favorites first
  - favorites are included in the backup code

- **How to get each ingredient:** I scraped the 130 ingredient pages (windmill and shop goods, animal products, mushrooms, forageables, seasonings, bee items, fish). Each ingredient page now has:
  - a "How to get it" card with the wiki's text and key facts: windmill and time, shop and price, animal and tool, and for fish the season, time, weather, rarity, rod and spot
  - "Made from" (the windmill inputs) and "Used to make" (for raw inputs like Buckwheat)
  - prices by star level
- **Raw inputs are included too:** Buckwheat, Sugarcane, Peppercorn, Rock Salt and the four Honeycombs.
- **Dishes that are ingredients** (Cooked Rice, Pasta and so on) show "Used in other recipes" on their recipe page.

- **Fish tracking:** a new Fish tab covering all 45 fish (17 small, 13 medium, 7 large, 8 Guardians; bait and junk left out).
  - Fish tab: a "Caught x of 45" progress bar, Check-off mode, search, and filters for season, spot, weather, size and caught status. Sort by name, price or rarity.
  - Fish page: "Mark as caught", season tags, trends, how to catch it (season, time, the weather it appears in, rarity, rod, spots) and prices.
  - The 8 fish trends now list their fish, and the Trends screen shows trending fish.
  - Caught fish are included in the backup code.

- **Backup file:** the Back up page has "Share backup file" (iOS share sheet: AirDrop, Save to Files and so on; downloads on desktop) and "Restore from file". Restoring merges and never removes ticks. Copy and paste of the code is still there as a fallback.

## Added 2026-12-31 (round 3)
- **Ingredient lookup:** a Recipes | Ingredient lookup switch at the top of the Recipes tab lists every ingredient with how many recipes use it. Searching in Recipes also shows matching ingredients as shortcuts. "butter +" and "butter+" both find Butter +.
- **Request recipes** show the villager, heart level and request name, linked to the character's page.
- **Characters tab:** all 28 villagers. Each page has favorite gift and color, heart requests with rewards, other requests, loved gifts, general likes and dislikes, and full gift lists.
  - "Generally likes/dislikes" lists a gift category when more than half of its items are in that villager's lists.
  - Isaac's requests unlock by date and bazaar rank, not hearts.
  - Left out: the Nature Sprites (no requests or gifts), your child, and the bazaar-only visitors.
- Data comes from StratsWiki (`data/villagers.json`), so no new sites were added to the credits.

## Added 2026-12-31 (round 4)
- **What can I cook?** Tick the ingredients you have (search or browse). It lists the recipes you can make and the ones you're one ingredient away from, best price first, with trends counted. Your ingredients are remembered on the device. Amounts aren't checked, and optional ingredients are ignored.
- **Fewer tabs:** the bottom bar went from six to five (Trends, Recipes, Crops, Fish, Characters). The calculator is a sub-tab of Trends; What can I cook? and Ingredient lookup are sub-tabs of Recipes. Each tab reopens on the sub-tab used last.

## Added 2026-12-31 (round 5)
- **Tea** has its own dropdown in What can I cook? (leaves, tins and brewed teas) and its own filter in Lookup. Teas you can make are listed with the food.
- **If you use the windmill:** recipes you can make after processing something you have, with each step and which windmill (Rice → Rice Flour). Steps can chain (tea leaves → Green Tea Tin → Matcha Tea Tin). Raw inputs like tea leaves and Buckwheat can now be ticked.
- One ingredient away also counts things you could mill.
- **The picker stays still while you tap:** the list of what you have is below it, and unticked ones stay in place (faded) until you come back to the page.
- **My storage:** a + button on every Lookup row, and "Add to my storage" on each ingredient's page, add it to the list used by What can I cook? and Tea.
- **Season buttons** on Crops & fruit and Fish in What can I cook?, Tea and Lookup. The choice is remembered and shared between them.

## Code split up 2026-12-31
- `app.js` was split into small files in `js/`: `main.js` starts everything, each screen has its own file in `js/screens/`, shared pieces are in `js/ui/`. No build step. New files in `js/` must be added to the list in `sw.js`.

- **Sell price by quality** is short on phones (★0.5, ★5, ★7 and the star picked in the lists) with a button for all 14. Tablets start with all of them.

- **Windmill lists** on crop and ingredient pages name each windmill once, with its items under it.
- **iPad:** recipe, crop, ingredient, fish and character pages have the picture and name at the top of the left column.

## Fish & Bugs, All trends (2026-12-31)
- The Fish tab is now **Fish & Bugs**, with sub-tabs Fish and Bugs & critters (all 47: insects, frogs and the Hermit Crab). Same tools as fish: check-off mode, progress, prices, search, and filters for season, kind, area, time of day and weather.
- Each bug's page shows the days, time and weather it appears in, and the wiki's map of where to find it.
- The three bug trends list their bugs, and trending bugs show on This month. Caught bugs are in the backup.
- **All trends** is its own sub-tab in Trends, grouped by season.

## Windmill tab, goods trends, branding (2026-12-31)
- **Every trend now lists its items:** wool, yarn, ore, gemstones, dairy, oils, pickles, tea tins, bouquets, accessories, perfumes, dyes, medals and so on. Ingredients like milk and mushrooms now show their trending price too.
- **Windmill** is a sub-tab in Recipes: all 269 products (tool upgrades, seeds and decor included), split by windmill, with ingredients, time and price.
- **Branded** tick in the price card of raw crops and animal products: ×3, remembered per item, and used in lists as well. The wiki's branding page confirms the ×3 and that it stacks with trends. One tick covers the normal and the rare or + version, because that's how brands work in the game.

- **Collection** (was Fish & Bugs) now holds Fish, Bugs & critters and **Titles**: all 208 achievements in 22 categories, with how to earn them, rewards, ticks and progress. Titles and brands are in the backup.

- **Search** is the sixth tab: one box for recipes, crops, ingredients and goods, fish, bugs, windmill items, characters, trends and titles, grouped, with the closest name first. Titles can be ticked right there.

- **Crafted ticks** on windmill items, counted per windmill (Fertilizer counts at each), with how many more the next crafting title needs and a filter. In the backup too.

- **Menus tidied:** search is a bar at the top of every main page instead of a sixth tab, and its results have storage buttons. Lookup is now called Pantry. Characters has no search box of its own. The calculator is gone, and so is the color dot on the Characters list.

- **Windmill lists are in game order** by default (tools, fertilizer, dairy, ...). It's the order of the wiki's tables, which looks like the in-game menu; no source confirms it. A–Z, price and time are still in the sort menu.

- **Bazaar ranks** is a sub-tab in Collection. Ranks 1-7 list the requests, stalls, windmills, people, upgrades and ores they open (put together from several wiki pages); 8-99 list the donation, gift and upgrades. The donations add up to the wiki's own total.

- **More menu:** Characters became a hamburger menu with Characters, Windmill recipes (moved out of Recipes) and Shops.
- **Shops:** a page for each of the 23, and **Outfits** in Collection: 126 colors of 30 designs with ticks and progress toward the fashion titles (in the backup too). Bazaar ranks now also list what each shop adds.
- **Search** moved to the very bottom, under the tabs, on every page. While typing on a touch screen it moves to the top (following the iPhone keyboard was jumpy).
- **Special items and animal food** (wonderstones, jewels, sun stones, Power Berry, fodder seeds) have pages, with what they do and which shops sell them.

- **Windmill names are links** (2027-01-01) on item and crop pages: tapping "Blue Windmill" opens Windmill recipes showing everything that windmill makes, with old filters cleared. "Any Windmill" opens all three.

## Next
- Phase 6: you publish the repo with GitHub Desktop, turn on Pages, and add the app to your iPhone (steps in `README.md`).

## Remaining open questions
- None right now.
