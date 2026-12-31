"""Turn cached StratsWiki villager/request pages into data/villagers.json.

Usage: py -3.13 -I -X utf8 parse_villagers.py <cache_dir> <project_dir>
Needs data/data.json (run parse.py first). Writes:
  <project_dir>/data/villagers.json
  <project_dir>/data/villagers-validation.txt
  <project_dir>/tools/villager-images.txt   (lines: "<image url>\t<local file name>")
"""
import datetime
import html
import json
import re
import sys
from pathlib import Path

S = re.S
TIERS = {"Favorite": "favorite", "Loved": "loved", "Liked": "liked", "OK": "ok", "Disliked": "disliked",
         "Hated": "hated", "Most Hated": "mostHated", "Won't Accept": "wontAccept"}


def text(s: str) -> str:
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"\s+", " ", html.unescape(s)).strip()
    return re.sub(r"\s+([,.;:!?])", r"\1", s)


def key(s: str) -> str:
    """Title key that ignores punctuation, accents-as-typed and case."""
    return re.sub(r"[^a-z0-9]+", "", s.lower().replace("é", "e"))


def content(page: str) -> str:
    i = page.find("section-content")
    return page[i:page.find("</section>", i)]


def item_links(fragment: str):
    """[(section, id, name, img)]"""
    out = []
    for href, inner in re.findall(r'<a href="([^"]+)"[^>]*>(.*?)</a>', fragment, S):
        m = re.search(r"/sos-gb/items/([a-z0-9-]+)/([a-z0-9-]+)/", href)
        if m:
            img = re.search(r'src="([^"]+)"', inner)
            out.append((m.group(1), m.group(2), text(inner), img.group(1) if img else None))
    return out


GEMS = {"Agate", "Amethyst", "Diamond", "Emerald", "Fluorite", "Moonstone", "Peridot", "Pink Diamond", "Ruby", "Sandrose", "Topaz"}
ORES = {"Adamantite", "Copper", "Gold", "Iron", "Mithril", "Orichalcum", "Silver"}
DISHES = {"Salad": "Salads", "Soup": "Soups", "Side": "Side dishes", "Main Dish": "Main dishes", "Dessert": "Desserts",
          "Juice": "Juices", "Tea": "Teas", "Other": "Other dishes"}


def gift_group(iid, it, recipes, crops, fish):
    """General category of a gift, for the 'mostly likes / dislikes' summary."""
    n, sec = it["name"], it["section"]
    if sec == "recipes":
        return DISHES[recipes[iid]["category"]]
    if sec == "rare-crops":
        sec = "trees-fruits" if crops.get(crops[iid]["variantOf"], {}).get("kind") == "fruit" else "crops"
    if sec == "fishing-items":
        return ("Fish" if iid in fish else "Fish bait" if "Bait" in n else
                "Treasures" if re.search("Fossil|Treasure|Starry", n) else "Fishing junk")
    if re.search(r"\b(Wool|Yarn)\b", n):
        return "Wool & yarn"
    if re.search("Lumber|Stone$|^Rock$|^Wood$|^Weeds$", n):
        return "Building materials"
    for pat, g in (("Tea Tin|Coffee Pack", "Tea tins"), ("^Pickled", "Pickles"), ("Perfume", "Perfumes"), (" Dye$", "Dyes"),
                   ("Bouquet", "Bouquets"), ("Necklace|Brooch|Bracelet", "Jewelry"), ("Medal", "Medals"),
                   ("Butter|Cheese|Yogurt|Mayonnaise", "Dairy & mayo"), ("Feed$|Treat$|Pet Food|Fodder", "Animal care")):
        if sec in ("processed-goods", "special-items", "animal-food") and re.search(pat, n):
            return g
    if sec == "forageables":
        return ("Gems" if n in GEMS else "Ores" if n in ORES else "Herbs" if n in ("Chamomile", "Lavender", "Mint") else
                "Nuts" if n in ("Chestnut", "Walnut") else "Flowers")
    return {"animal-products": "Milk & eggs", "bugs-critters": "Bugs & critters", "crops": "Crops", "trees-fruits": "Fruits",
            "flowers": "Flowers", "seeds": "Seeds", "mushrooms": "Mushrooms", "bee-items": "Honey",
            "processed-goods": "Pantry goods", "seasonings": "Pantry goods"}.get(sec, "Other")


def main():
    cache, proj = Path(sys.argv[1]), Path(sys.argv[2])
    pages = {re.sub(r"_[0-9a-f]{6}$", "", p.stem): content(p.read_text(encoding="utf-8", errors="replace"))
             for p in cache.glob("*.html")}
    data = json.loads((proj / "data" / "data.json").read_text(encoding="utf-8"))
    recipes = {r["id"]: r for r in data["recipes"]}
    recipe_by_name = {key(r["name"]): r["id"] for r in data["recipes"]}
    asked = {r["id"] for r in data["recipes"] if "request" in (r["learn"] or "").lower()}
    crops = {c["id"]: c for c in data["crops"]}
    fish = {i["id"] for i in data["ingredients"] if i.get("isFish")}
    known_img = {x["id"]: x.get("img") for c in ("recipes", "crops", "ingredients") for x in data[c]}

    problems, items, images = [], {}, {}

    # every request, from the requests list page
    requests = []
    for h2, body in re.findall(r"<h2[^>]*>(.*?)</h2>(.*?)(?=<h2|$)", pages["requests"], S):
        for row in re.findall(r"<tr[^>]*>(.*?)</tr>", body, S):
            cells = re.findall(r"<td[^>]*>(.*?)</td>", row, S)
            if not cells:
                continue
            if len(cells) != 5:
                problems.append(f"request row with {len(cells)} cells: {text(row)[:80]}")
                continue
            hearts = re.match(r"(\d+) hearts?$", text(cells[4]))
            task = re.split(r"<(?:ul|ol|hr|/p)", cells[1 + 1], maxsplit=1)[0]
            reward = text(cells[3])
            rm = re.match(r"Recipe: (.+)$", reward)
            rid = recipe_by_name.get(key(rm.group(1))) if rm else None
            if not rm and recipe_by_name.get(key(reward)) in asked:  # the wiki forgot the "Recipe:" label (Dry Curry)
                rid = recipe_by_name[key(reward)]
                reward = f"Recipe: {reward}"
            if rm and not rid:
                problems.append(f"request {text(cells[1])}: reward recipe not found: {reward}")
            requests.append({
                "id": re.search(r"/requests/([a-z0-9-]+)/", cells[1]).group(1),
                "who": text(cells[0]), "title": text(cells[1]), "task": text(task),
                "steps": [text(li) for li in re.findall(r"<li[^>]*>(.*?)</li>", cells[2], S)],
                "reward": reward, "recipe": rid,
                "hearts": int(hearts.group(1)) if hearts else None,
                "unlock": text(cells[4]), "bazaar": "Bazaar" in text(h2),
            })

    villagers = []
    for slug, c in sorted(pages.items()):
        if not slug.startswith("villagers__") or slug == "villagers__your-child":
            continue
        vid = slug.split("__")[1]
        info = re.search(r"<table.*?</table>", c, S).group()
        f = dict((text(a), b) for a, b in re.findall(r"<th(?:\s[^>]*)?>((?:(?!</th>).)*)</th>\s*<td[^>]*>(.*?)</td>", info, S))
        if "Birthday" not in f:
            continue  # Nature Sprites: no gifts, colors or requests
        name = text(re.search(r'<img[^>]*alt="([^"]*)"', info).group(1)) or vid.title()
        img = re.search(r'<img[^>]*src="([^"]+)"', info).group(1)
        images[img] = f"v-{vid}.webp"
        after = c[c.find("</table>"):]
        about = [text(p) for p in re.findall(r"<p[^>]*>(.*?)</p>", after[:after.find("<h2")], S)]
        gifts = {}
        gp = c[c.find('id="gift_preferences"'):]
        for head, body in re.findall(r'<tr class="tier-header[^>]*>(.*?)</tr>(.*?)(?=<tr class="tier-header|$)', gp, S):
            label = text(re.search(r'class="tier-label"[^>]*>(.*?)</span>', head, S).group(1))
            count = int(re.search(r"\((\d+) items?\)", text(head)).group(1))
            got = []
            for sec, iid, iname, iimg in item_links(body):
                old = items.setdefault(iid, {"name": iname, "section": sec, "_img": iimg})
                if old["section"] != sec:
                    problems.append(f"item id {iid} is in both {old['section']} and {sec}")
                if iid not in got:
                    got.append(iid)
            if label not in TIERS:
                problems.append(f"{vid}: unknown gift tier {label}")
                continue
            if len(got) != count:
                problems.append(f"{vid}: {label} says {count} items, page lists {len(got)}")
            gifts[TIERS[label]] = got
        fav = [x[1] for x in item_links(f.get("Favorite Gift", ""))]
        if fav != gifts.get("favorite"):
            problems.append(f"{vid}: favorite gift {fav} but tier list says {gifts.get('favorite')}")
        color = text(f.get("Favorite Color", ""))
        if not color:
            problems.append(f"{vid}: no favorite color")
        mine = [{k: v for k, v in r.items() if k != "who"} for r in requests if key(r["who"]) == key(name)]
        if len(mine) < 4:  # Isaac's four unlock by date and bazaar rank, not hearts
            problems.append(f"{vid}: only {len(mine)} requests")
        villagers.append({
            "id": vid, "name": name, "img": images[img],
            "birthday": text(f["Birthday"]).replace("Fall", "Autumn"), "color": color,
            "romance": text(f.get("Marriage Candidate", "")).lower().startswith("yes"),
            "home": text(f.get("Residence", "")), "job": text(f.get("Occupation", "")),
            "related": [text(x) for x in re.split(r"<br\s*/?>", f.get("Related Characters", "")) if text(x)],
            "about": about[:1],
            "requests": sorted(mine, key=lambda r: (r["bazaar"], r["hearts"] or 99)), "gifts": gifts,
        })

    # each "Complete X's request" recipe must match a request, by title and by reward
    by_title = {key(r["title"]): (v["id"], r) for v in villagers for r in v["requests"]}
    linked = 0
    for r in recipes.values():
        if "request" not in (r["learn"] or "").lower():
            continue
        q = re.search(r"“(.+?)”", r["learn"])
        hit = by_title.get(key(q.group(1))) if q else None
        if not hit:
            problems.append(f"recipe {r['id']}: request not found: {r['learn']}")
        elif hit[1]["recipe"] != r["id"]:
            problems.append(f"recipe {r['id']}: request {hit[1]['title']} lists reward {hit[1]['reward']}")
        else:
            linked += 1
    for v in villagers:
        for q in v["requests"]:
            if q["recipe"] and "request" not in recipes[q["recipe"]]["learn"].lower():
                problems.append(f"request {q['title']} gives {q['recipe']}, but the recipe page says: {recipes[q['recipe']]['learn']}")

    # pictures: reuse the app's, and fetch only portraits and favorite gifts it doesn't have
    favs = {v["gifts"]["favorite"][0] for v in villagers if v["gifts"].get("favorite")}
    for iid, it in items.items():
        url = it.pop("_img")
        it["group"] = gift_group(iid, it, recipes, crops, fish)
        if known_img.get(iid):
            it["img"] = known_img[iid]
        elif iid in favs and url:
            it["img"] = images.setdefault(url, f"g-{iid}.webp")

    out = {"scraped": datetime.date.today().isoformat(), "villagers": villagers, "items": items}
    (proj / "data" / "villagers.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (proj / "tools" / "villager-images.txt").write_text("\n".join(f"{u}\t{n}" for u, n in images.items()), encoding="utf-8")
    sections = {}
    for it in items.values():
        sections[it["section"]] = sections.get(it["section"], 0) + 1
    nobody = sorted({r["who"] for r in requests} - {v["name"] for v in villagers})
    report = [f"villagers: {len(villagers)} (expected 28)",
              f"heart requests: {sum(bool(q['hearts']) for v in villagers for q in v['requests'])}",
              f"recipes linked to a request: {linked}",
              f"gift items: {len(items)} {sections}", f"new pictures: {len(images)}",
              f"requests from people without a villager page: {nobody}",
              "", f"problems ({len(problems)}):", *problems]
    (proj / "data" / "villagers-validation.txt").write_text("\n".join(report), encoding="utf-8")
    print("\n".join(report))


if __name__ == "__main__":
    main()
