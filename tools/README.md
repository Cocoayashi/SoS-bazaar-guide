# Data tools

These rebuild `data/data.json` and `img/` from StratsWiki. You only need them if the wiki changes. They need Python 3 (`py -3.13`) and, for the pictures, Pillow (`py -3.13 -m pip install Pillow`); the commands below are for PowerShell.

```powershell
$cache = "$env:TEMP\sos-wiki-cache"   # downloaded pages (not committed)
$b = "https://stratswiki.com/sos-gb"

# 1. list pages
py -3.13 -I tools\fetch.py $cache "$b/items/recipes/" "$b/items/crops/" "$b/items/trees-fruits/" "$b/items/rare-crops/" "$b/items/fishing-items/" "$b/guides/trends/"
# 2. every recipe/crop/fruit/rare-crop page linked from those list pages (about 6 minutes)
py -3.13 -I tools\fetch.py $cache --detail
# 3. parse -> data/data.json, data/validation.txt, tools/images.txt
py -3.13 -I tools\parse.py $cache .
# 3b. ingredient pages (how to get each ingredient), then parse again.
#     Repeat once more if validation.txt still says "page not downloaded" (raw inputs like Buckwheat).
py -3.13 -I tools\fetch.py $cache --ingredients data\data.json
py -3.13 -I tools\parse.py $cache .
# 4. pictures -> img/
py -3.13 -I tools\fetch.py img --images tools\images.txt
```

Characters, requests and gift preferences (after `data/data.json` exists):

```powershell
py -3.13 -I tools\fetch.py $cache "$b/villagers/" "$b/requests/"
$html = Get-Content "$cache\villagers_*.html" -Raw
[regex]::Matches($html, "$b/villagers/[a-z0-9-]+/").Value | Sort-Object -Unique | Set-Content "$env:TEMP\villagers.txt"
py -3.13 -I tools\fetch.py $cache --list "$env:TEMP\villagers.txt"
py -3.13 -I -X utf8 tools\parse_villagers.py $cache .
py -3.13 -I tools\fetch.py img --images tools\villager-images.txt
```

Bugs and critters (after `data/data.json` exists):

```powershell
py -3.13 -I tools\fetch.py $cache "$b/items/bugs-critters/" "$b/guides/trends/"
$html = Get-Content "$cache\items__bugs-critters_*.html" -Raw
[regex]::Matches($html, "$b/items/bugs-critters/[a-z0-9-]+/").Value | Sort-Object -Unique | Set-Content "$env:TEMP\critters.txt"
py -3.13 -I tools\fetch.py $cache --list "$env:TEMP\critters.txt"
py -3.13 -I -X utf8 tools\parse_critters.py $cache .
py -3.13 -I tools\fetch.py img --images tools\critter-images.txt
```

Windmill products and trend goods (after the two above):

```powershell
py -3.13 -I tools\fetch.py $cache "$b/items/processed-goods/" "$b/items/animal-products/"
# repeat these two until it says "pages to download: 0" (or only pages the wiki doesn't have)
py -3.13 -I -X utf8 tools\parse_goods.py $cache .
py -3.13 -I tools\fetch.py $cache --list tools\goods-missing.txt
py -3.13 -I tools\fetch.py img --images tools\goods-images.txt
```

Titles:

```powershell
py -3.13 -I tools\fetch.py $cache "$b/guides/titles/"
py -3.13 -I -X utf8 tools\parse_titles.py $cache .
```

Special items and animal food are part of `parse_goods.py` too: fetch `$b/items/special-items/`, `$b/items/animal-food/`, the pages they link to and `$b/guides/wonderstones/` first.

Shops and outfits (after `parse_goods.py`, before the bazaar ranks, which use them):

```powershell
py -3.13 -I tools\fetch.py $cache "$b/shops/"      # then every shop page linked from it
# pictures of what they sell: these lists, and each "$b/animals/.../" page
py -3.13 -I tools\fetch.py $cache "$b/items/bazaar-decor/" "$b/items/gliders/" "$b/items/utensils/" "$b/items/treasure-recyclables/" "$b/items/fishing-items/" "$b/items/forageables/"
py -3.13 -I -X utf8 tools\parse_shops.py $cache .
py -3.13 -I tools\fetch.py img --images tools\shops-images.txt
```

Bazaar ranks (also uses the character and ore pages from the steps above):

```powershell
py -3.13 -I tools\fetch.py $cache "$b/guides/bazaar-ranks/" "$b/requests/" "$b/guides/techniques/" "$b/guides/red-windmill/" "$b/guides/zephyr-town-bazaar-support-fund/" "$b/game-mechanics/foraging/" "$b/game-mechanics/beekeeping/" "$b/game-mechanics/mushroom-logs/" "$b/game-mechanics/crops-care/"
py -3.13 -I -X utf8 tools\parse_ranks.py $cache .
```

`fetch.py` waits 1 second between pages (0.5 s between images) and skips files it already has. It saves pictures as WebP. Check `data/validation.txt` after parsing: it should say `problems: 0`.
