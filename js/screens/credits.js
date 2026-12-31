// Credits.
import { esc } from "../util.js";
import { D } from "../data.js";

export const creditsScreen = () => ({
  title: "Credits",
  back: true,
  html: `
    <div class="card prose">
      <p><b>Grand Bazaar Guide</b> is an unofficial fan tool for <i>Story of Seasons: Grand Bazaar</i>. It isn't affiliated with Marvelous Inc. or XSEED Games.</p>
      <p><b>Recipes, crops, ingredients, bugs and critters, windmill products, titles, bazaar ranks, shops, outfits, maps, trends, characters, requests, gift preferences and pictures</b> come from <a href="${esc(D.source.url)}" target="_blank" rel="noopener">StratsWiki</a>, by its contributors (collected ${esc(D.source.scraped)}).</p>
      <p><b>Star-quality price curve:</b> the r/storyofseasons post "Yellow Brooch value growth from level 0.5 to 7.0".</p>
      <p><i>Story of Seasons: Grand Bazaar</i> © Marvelous Inc. Game names and images belong to their owners.</p>
    </div>`,
});
