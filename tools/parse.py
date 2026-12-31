"""Turn cached StratsWiki pages into data/data.json and an image download list.

Usage: py -3.13 -I parse.py <cache_dir> <project_dir>
Writes:
  <project_dir>/data/data.json
  <project_dir>/data/validation.txt
  <project_dir>/tools/images.txt   (lines: "<image url>\t<local file name>")
"""
import html
import json
import re
import sys
from pathlib import Path

BASE = "https://stratswiki.com/sos-gb/items/"
S = re.S

SEASON_MAP = {"spring": "Spring", "summer": "Summer", "fall": "Autumn",
              "autumn": "Autumn", "winter": "Winter"}
SEASONS_ALL = ["Spring", "Summer", "Autumn", "Winter"]

# Star multipliers: Reddit "Yellow Brooch" curve, ★5 = 1.65 (decided 2026-12-29)
STAR_MULTIPLIERS = {
    "0.5": 1.0, "1": 1.0339, "1.5": 1.0678, "2": 1.1162, "2.5": 1.1647,
    "3": 1.2337, "3.5": 1.3028, "4": 1.4014, "4.5": 1.5001, "5": 1.6501,
    "5.5": 1.8002, "6": 2.15, "6.5": 2.4998, "7": 2.9999,
}


def text(s: str) -> str:
    s = re.sub(r"<br\s*/?>", " ", s)
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def num(s: str):
    m = re.search(r"[\d,]+", s or "")
    return int(m.group().replace(",", "")) if m else None


def url_id(url: str):
    """'https://.../items/rare-crops/golden-apple/' -> ('rare-crops', 'golden-apple')"""
    m = re.search(r"/sos-gb/items/([a-z0-9-]+)/([a-z0-9-]+)/", url)
    return (m.group(1), m.group(2)) if m else (None, None)


def content(page: str) -> str:
    i = page.find("section-content")
    j = page.find("</section>", i)
    return page[i:j] if i >= 0 else ""


def h1(page: str) -> str:
    m = re.search(r'<h1 class="post-title">(.*?)</h1>', page, S)
    return text(m.group(1)) if m else ""


def info_table(page: str):
    """First table of the content: returns (fields dict of raw html, image url, table html)."""
    c = content(page)
    m = re.search(r"<table.*?</table>", c, S)
    if not m:
        return {}, None, ""
    t = m.group()
    img = re.search(r'<img[^>]*src="([^"]+)"', t)
    fields = {}
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", t, S):
        th = re.match(r"\s*<th[^>]*>(.*?)</th>\s*<td[^>]*>(.*?)</td>\s*$", row, S)
        if th:
            fields[text(th.group(1))] = th.group(2)
    return fields, (img.group(1) if img else None), t


def links(fragment: str):
    """[(section, id, name, img)] for each linkbox / icon link in an html fragment."""
    out = []
    for a in re.finditer(r'<a href="([^"]+)"[^>]*>(.*?)</a>', fragment, S):
        sec, iid = url_id(a.group(1))
        if not iid:
            continue
        img = re.search(r'src="([^"]+)"', a.group(2))
        name = re.search(r'<span class="name">(.*?)</span>', a.group(2), S)
        out.append((sec, iid, text(name.group(1)) if name else text(a.group(2)),
                    img.group(1) if img else None))
    return out


def price_tables(page: str):
    """{'Selling Prices': {'0.5': 1458, ...}, 'Stamina': {...}} from Quality tables."""
    res = {}
    c = content(page)
    for t in re.findall(r"<table.*?</table>", c, S):
        head = [text(h) for h in re.findall(r"<th[^>]*>(.*?)</th>", t, S)]
        if "Quality" in head and head.index("Quality") + 1 < len(head):
            col = head[head.index("Quality") + 1]
            vals = {}
            for q, v in re.findall(r"<tr[^>]*>\s*<td[^>]*>(.*?)</td>\s*<td[^>]*>(.*?)</td>", t, S):
                qm = re.search(r"\d+(\.\d+)?", text(q))
                if qm:
                    vals[qm.group().rstrip("0").rstrip(".") if "." in qm.group() else qm.group()] = text(v)
            res[col] = vals
    return res


def parse_recipe(page: str, rid: str, items: dict, problems: list):
    f, img, table = info_table(page)
    cat = text(f.get("Category", ""))
    cm = re.search(r"\((.*?)\)", cat)
    # required slots: rows after the "Required Ingredients" header row
    slots = []
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", table, S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", row, S)
        if len(cells) == 3 and re.match(r"#\d+", text(cells[0])):
            opts = []
            for sec, iid, name, iimg in links(cells[2]):
                items.setdefault(iid, {"id": iid, "name": name, "section": sec, "img": iimg})
                opts.append(iid)
            if not opts:
                problems.append(f"recipe {rid}: slot {text(cells[0])} has no ingredient links: {text(cells[2])}")
            slots.append({"qty": num(text(cells[1])) or 1, "options": opts})
    optional = []
    om = re.search(r"Optional Ingredients.*?<td[^>]*>(.*?)</td>", table, S)
    if om:
        for sec, iid, name, iimg in links(om.group(1)):
            items.setdefault(iid, {"id": iid, "name": name, "section": sec, "img": iimg})
            optional.append(iid)
    pt = price_tables(page)
    stamina = next((v for k, v in pt.items() if "Stamina" in k), {})
    sell = next((v for k, v in pt.items() if "Sell" in k), {})
    rec = {
        "id": rid,
        "name": h1(page),
        "category": {"Sides": "Side", "Side Dish": "Side"}.get(cm.group(1) if cm else cat, cm.group(1) if cm else cat),
        "learn": text(f.get("Where to Learn", "")),
        "buyPrice": num(text(f.get("Buy Price", ""))),
        "basePrice": num(text(f.get("Base Sell Price", ""))),
        "effect": text(f.get("Effect", "")),
        "slots": slots,
        "optional": optional,
        "stamina": num(stamina.get("0.5", "")),
        "wikiTrendText": text(f.get("Trend", "")),
        "img": img,
        "wikiPrices": {k: num(v) for k, v in sell.items()},
    }
    if not rec["basePrice"]:
        problems.append(f"recipe {rid}: no base sell price")
    if not slots:
        problems.append(f"recipe {rid}: no required ingredients parsed")
    return rec


def parse_crop(page: str, cid: str, kind: str, problems: list):
    f, img, _ = info_table(page)
    seasons_raw = text(f.get("Season", f.get("Seasons", f.get("Harvest Season", ""))))
    seasons = []
    for w in re.findall(r"[A-Za-z]+", seasons_raw):
        s = SEASON_MAP.get(w.lower())
        if s and s not in seasons:
            seasons.append(s)
    if re.search(r"\b(all|year)\b", seasons_raw.lower()):
        seasons = ["Spring", "Summer", "Autumn", "Winter"]
    rv = re.search(r'href="([^"]+)"', f.get("Rare Variant", ""))
    regrow = text(f.get("Regrowable", "")) or None
    crop = {
        "id": cid,
        "name": h1(page),
        "kind": kind,  # crop | fruit | rare
        "seasons": seasons,
        "seasonText": seasons_raw,
        "seedShop": text(f.get("Where to Buy Seeds", f.get("Where to Buy Seedling", f.get("Where to Buy", "")))) or None,
        "seedPrice": num(text(f.get("Seed Price", f.get("Seedling Price", "")))),
        "basePrice": num(text(f.get("Base Sell Price", ""))),
        "growDays": num(text(f.get("Growth Time", ""))),
        "growText": text(f.get("Growth Time", "")) or None,
        "regrow": regrow,
        "yield": text(f.get("Yield", "")) or None,
        "rareVariant": url_id(rv.group(1))[1] if rv else None,
        "variantOf": None,
        "img": img,
        "wikiTrendText": text(f.get("Trends", f.get("Trend", ""))),
        "fields": {k: text(v) for k, v in f.items()},
    }
    crop["processedInto"] = []
    wm = re.search(r'id="windmill_processing".*?<tbody>(.*?)</tbody>', page, S)
    if wm:
        for prod, mill in re.findall(r"<tr[^>]*>\s*<td[^>]*>(.*?)</td>\s*<td[^>]*>(.*?)</td>", wm.group(1), S):
            name = text(prod)
            if not re.search(r"\b(Seeds?|Seedlings?)$", name):
                crop["processedInto"].append({"name": name, "windmill": text(mill)})
    vo = re.search(r'href="([^"]+)"', f.get("Normal Variant", f.get("Base Crop", f.get("Variant Of", ""))))
    if vo:
        crop["variantOf"] = url_id(vo.group(1))[1]
    if crop["basePrice"] is None:
        problems.append(f"{kind} {cid}: no base sell price")
    return crop


INGREDIENT_FACTS = [  # info-box fields worth showing, in display order
    "Category", "Made At", "Processing Time", "Source Animals", "Tool Required", "Season", "Time", "Weather",
    "Rarity", "Min. Rod Level", "Where to Buy", "Where to Buy Spores", "Spore Price", "Buy Price", "Location",
]


def parse_ingredient(page: str, iid: str, items: dict, problems: list):
    """How to get a non-crop ingredient: info-box facts, windmill inputs, intro text, fishing spots."""
    f, img, table = info_table(page)
    facts = []
    for k in INGREDIENT_FACTS:
        if k in f:
            v = text(f[k])
            if k == "Weather":
                # the wiki shows every weather icon and greys out ("inactive") the ones that don't apply
                active = re.findall(r'<span class="iconbox-item(?! inactive)[^"]*">.*?<span class="label">(.*?)</span>', f[k], S)
                v = ", ".join(text(a) for a in active) if active else v
            if v and v not in ("—", "-", "N/A"):
                facts.append([k, v])
    # windmill inputs: the "Required Ingredients" slots in the info box
    inputs = []
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", table, S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", row, S)
        if len(cells) == 3 and re.match(r"#\d+", text(cells[0])):
            opts = []
            for sec, oid, name, oimg in links(cells[2]):
                items.setdefault(oid, {"id": oid, "name": name, "section": sec, "img": oimg, "extra": True})
                opts.append(oid)
            if opts:
                inputs.append({"qty": num(text(cells[1])) or 1, "options": opts})
    # intro paragraphs (between the info box and the first heading): the wiki's "how to get it" text
    c = content(page)
    end_table = c.find("</table>")
    first_h2 = c.find("<h2", end_table)
    intro = c[end_table:first_h2 if first_h2 > 0 else None]
    about = [text(p) for p in re.findall(r"<p[^>]*>(.*?)</p>", intro, S)]
    about = [a for a in about if a][:3]
    # fishing spots
    spots = []
    sm = re.search(r'<h2[^>]*>\s*Spawn Locations.*?<tbody>(.*?)</tbody>', page, S)
    if sm:
        spots = [text(td) for td in re.findall(r"<tr[^>]*>\s*<td[^>]*>(.*?)</td>", sm.group(1), S)]
        spots = [s for s in spots if s]
    no_quality = "does not have star quality" in page
    base = num(text(f.get("Base Sell Price", "")))
    # items without star quality (Oil, Rock Salt...) have one plain "Sell Price" instead
    flat = None if base else num(text(f.get("Sell Price", "")))
    if not about and not facts:
        problems.append(f"ingredient {iid}: no how-to-get info found")
    return {
        "facts": facts, "inputs": inputs, "about": about, "spots": spots,
        "basePrice": base or flat, "noQuality": no_quality or bool(flat),
        "img": img,
    }


def slugify(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def parse_trends(page: str):
    c = content(page)
    trends = []
    for h2, body in re.findall(r"<h2[^>]*>(.*?)</h2>(.*?)(?=<h2|$)", c, S):
        year_round = "year" in text(h2).lower()
        group = None
        current = None
        for row in re.findall(r"<tr[^>]*>(.*?)</tr>", body, S):
            th = re.findall(r"<th[^>]*>(.*?)</th>", row, S)
            if th and len(th) == 1:
                group = text(th[0])
                continue
            cells = re.findall(r"<td([^>]*)>(.*?)</td>", row, S)
            if not cells:
                continue
            if len(cells) == 2:
                name = text(cells[0][1])
                current = {"id": slugify(name), "name": name,
                           "season": "Any" if year_round else group.replace(" Only", ""),
                           "group": group if year_round else None, "members": []}
                trends.append(current)
                cell = cells[1][1]
            else:  # continuation row of a rowspan trend (Autumn Flavors)
                cell = cells[0][1]
            for sec, iid, name, img in links(cell):
                current["members"].append({"section": sec, "id": iid, "name": name})
    return trends


def main():
    cache, proj = Path(sys.argv[1]), Path(sys.argv[2])
    pages = {}
    for p in cache.glob("*.html"):
        slug = re.sub(r"_[0-9a-f]{6}$", "", p.stem)
        pages[slug] = p.read_text(encoding="utf-8", errors="replace")

    problems, items = [], {}
    recipes, crops = [], []
    for slug, page in sorted(pages.items()):
        parts = slug.split("__")
        if len(parts) != 3 or parts[0] != "items":
            continue
        sec, iid = parts[1], parts[2]
        if sec == "recipes":
            recipes.append(parse_recipe(page, iid, items, problems))
        elif sec in ("crops", "trees-fruits", "rare-crops"):
            kind = {"crops": "crop", "trees-fruits": "fruit", "rare-crops": "rare"}[sec]
            crops.append(parse_crop(page, iid, kind, problems))

    crop_ids = {c["id"] for c in crops}
    recipe_ids = {r["id"] for r in recipes}
    # link rare variants back to their normal crop
    for c in crops:
        if c["rareVariant"] in crop_ids:
            rv = next(x for x in crops if x["id"] == c["rareVariant"])
            rv["variantOf"] = rv["variantOf"] or c["id"]

    # used-in, computed from recipes so it always matches
    used = {}
    for r in recipes:
        for s in r["slots"]:
            for o in s["options"]:
                used.setdefault(o, {"required": [], "optional": []})["required"].append(r["id"])
        for o in r["optional"]:
            used.setdefault(o, {"required": [], "optional": []})["optional"].append(r["id"])
    for c in crops:
        u = used.get(c["id"], {"required": [], "optional": []})
        c["usedIn"] = sorted(set(u["required"]))
        c["usedInOptional"] = sorted(set(u["optional"]) - set(u["required"]))

    # windmill products: link by name to ingredients, and collect recipes reached that way
    by_name = {it["name"].lower(): iid for iid, it in items.items()}
    for c in crops:
        via = set()
        for p in c["processedInto"]:
            pid = by_name.get(p["name"].lower())
            p["id"] = pid
            if pid:
                u = used.get(pid, {"required": []})
                via.update(u["required"])
        c["usedInVia"] = sorted(via - set(c["usedIn"]))

    # ingredients that are not crops or recipes: how to get them (from their own wiki pages)
    # every fish (from the "All Fish" section of the fishing list page), for catch tracking
    fish_ids = []
    fish_list = pages.get("items__fishing-items", "")
    m = re.search(r"<h2[^>]*>\s*All Fish\s*</h2>(.*?)(?=<h2|$)", content(fish_list), S)
    if m:
        fish_ids = sorted(set(re.findall(r"/sos-gb/items/fishing-items/([a-z0-9-]+)/", m.group(1))))
    else:
        problems.append("fish: 'All Fish' list not found on the fishing items page")
    for fid in fish_ids:
        page = pages.get(f"items__fishing-items__{fid}")
        items.setdefault(fid, {"id": fid, "name": h1(page) if page else fid, "section": "fishing-items", "img": None})
        items[fid]["isFish"] = True

    # windmill inputs found on these pages (Buckwheat, Honeycomb...) are added and parsed too
    done = set()
    while True:
        todo = [i for i in items if i not in done and i not in crop_ids and i not in recipe_ids]
        if not todo:
            break
        for iid in todo:
            done.add(iid)
            it = items[iid]
            page = pages.get(f"items__{it['section']}__{iid}")
            if page is None:
                problems.append(f"ingredient {iid}: page not downloaded (run fetch.py --ingredients, then parse again)")
                continue
            info = parse_ingredient(page, iid, items, problems)
            info["img"] = info["img"] or it["img"]
            it.update(info)
            if it.get("isFish"):
                season_text = dict(info["facts"]).get("Season", "")
                it["seasons"] = (SEASONS_ALL if re.search(r"\b(all|year)\b", season_text, re.I) else
                                 [SEASON_MAP[w.lower()] for w in re.findall(r"[A-Za-z]+", season_text) if w.lower() in SEASON_MAP])

    # ingredients that are not crops: keep name/icon + used-in
    ingredients = []
    for iid, it in sorted(items.items()):
        if iid in crop_ids:
            continue
        u = used.get(iid, {"required": [], "optional": []})
        ingredients.append({**it, "usedIn": sorted(set(u["required"])),
                            "usedInOptional": sorted(set(u["optional"]) - set(u["required"]))})

    trends_page = next((v for k, v in pages.items() if k == "guides__trends"), "")
    trends = parse_trends(trends_page)
    for t in trends:
        t["recipes"] = sorted({m["id"] for m in t["members"] if m["section"] == "recipes" and m["id"] in recipe_ids})
        t["crops"] = sorted({m["id"] for m in t["members"] if m["id"] in crop_ids})
        t["fish"] = sorted({m["id"] for m in t["members"] if m["id"] in fish_ids})
        t["otherCount"] = sum(1 for m in t["members"] if m["section"] != "recipes" and m["id"] not in crop_ids and m["id"] not in fish_ids)
        missing = [m["id"] for m in t["members"] if m["section"] == "recipes" and m["id"] not in recipe_ids]
        if missing:
            problems.append(f"trend {t['id']}: recipe links not in recipe list: {missing}")
        del t["members"]
    for r in recipes:
        r["trends"] = [t["id"] for t in trends if r["id"] in t["recipes"]]
    for c in crops:
        c["trends"] = [t["id"] for t in trends if c["id"] in t["crops"]]
    for it in ingredients:
        if it.get("isFish"):
            it["trends"] = [t["id"] for t in trends if it["id"] in t["fish"]]
    if fish_ids and len(fish_ids) != 45:
        problems.append(f"fish: found {len(fish_ids)}, expected 45")
    for it in ingredients:
        if it.get("isFish") and not it.get("seasons"):
            problems.append(f"fish {it['id']}: no season")

    # checks
    expected = {"Salad": 12, "Soup": 10, "Side": 56, "Main Dish": 80, "Dessert": 41}
    for c in crops:
        for p in c["processedInto"]:
            if not p["id"] and not p["name"].startswith("Pickled") and not p["name"].endswith(("Tea Tin", "Perfume", "Dye")):
                problems.append(f"{c['id']}: windmill product '{p['name']}' not matched to an ingredient")
    cats = {}
    for r in recipes:
        cats[r["category"]] = cats.get(r["category"], 0) + 1
    for r in recipes:
        wp = r.get("wikiPrices") or {}
        b = r["basePrice"]
        if not wp.get("7"):
            problems.append(f"recipe {r['id']}: no wiki price table found (price check skipped)")
        elif b and abs(wp["7"] - int(b * 3)) > 2:
            problems.append(f"recipe {r['id']}: wiki 7★ {wp['7']} != 3x base {b}")
        if r["basePrice"] and not r["trends"] and r["wikiTrendText"] not in ("", "—", "-"):
            problems.append(f"recipe {r['id']}: wiki lists trend '{r['wikiTrendText']}' but trends page has none")

    # images: local file names
    images = {}
    for coll, prefix in ((recipes, "r"), (crops, "c"), (ingredients, "i")):
        for x in coll:
            if x.get("img"):
                # several items can share one picture: keep the first file name for it
                fn = images.setdefault(x["img"], f"{prefix}-{x['id']}.webp")
                x["img"] = fn
    for r in recipes:
        r.pop("wikiPrices", None)

    data = {
        "source": {
            "name": "StratsWiki — Story of Seasons: Grand Bazaar",
            "url": "https://stratswiki.com/sos-gb/",
            "starCurve": "r/storyofseasons — \"Yellow Brooch value growth from level 0.5 to 7.0\"",
            "scraped": __import__("datetime").date.today().isoformat(),
        },
        "starMultipliers": STAR_MULTIPLIERS,
        "trendBonus": 1.3,
        "recipes": recipes,
        "crops": crops,
        "ingredients": ingredients,
        "trends": trends,
    }
    (proj / "data").mkdir(exist_ok=True)
    (proj / "data" / "data.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    (proj / "tools" / "images.txt").write_text(
        "\n".join(f"{u}\t{fn}" for u, fn in images.items()), encoding="utf-8")

    report = [
        f"recipes: {len(recipes)} (expected 266)",
        "by category: " + ", ".join(f"{k} {v}" + (f" (expected {expected[k]})" if k in expected else "") for k, v in sorted(cats.items())),
        f"crops: {sum(c['kind']=='crop' for c in crops)}, fruits: {sum(c['kind']=='fruit' for c in crops)}, rare: {sum(c['kind']=='rare' for c in crops)}",
        f"other ingredients: {len(ingredients)} (fish: {len(fish_ids)})",
        f"trends: {len(trends)}",
        f"images: {len(images)}",
        f"crops used in no recipe: {[c['id'] for c in crops if not c['usedIn'] and not c['usedInOptional'] and not c['usedInVia']]}",
        "", f"problems ({len(problems)}):", *problems,
    ]
    (proj / "data" / "validation.txt").write_text("\n".join(report), encoding="utf-8")
    print("\n".join(report[:8]))
    print(f"problems: {len(problems)} (see data/validation.txt)")


if __name__ == "__main__":
    main()
