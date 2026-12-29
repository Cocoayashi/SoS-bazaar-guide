# Sell Price Calculator

A small phone-friendly page that works out an item's sell price from its base price, quality (half stars) and active trends.

- **Price** = base price × quality multiplier × trend bonus
- Overlapping trends don't stack: only the largest bonus applies.
- The rounding is assumed to be down to a whole number. Change `Math.floor` in `index.html` if the game rounds a different way.

## Editing the data

All game numbers are in `data.js`:

- `QUALITY_MULTIPLIERS`: one number per half star, 0.5 to 7.0.
- `TRENDS`: a name and a bonus multiplier for each trend.

## Hosting it free with GitHub Pages

1. Publish this repository with GitHub Desktop.
2. On github.com, open the repo → **Settings** → **Pages**.
3. Under "Branch", choose `main` and `/ (root)`, then **Save**.
4. After a minute the page is live at `https://<your-username>.github.io/sos-price-calculator/`.
