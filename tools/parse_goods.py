"""Everything the windmills make, plus the items that aren't in data.json: trend items (wool, ore, bouquets...),
special items (wonderstones, jewels, sun stones, Power Berry...) and animal food.

Usage: py -3.13 -I -X utf8 parse_goods.py <cache_dir> <project_dir>   (after data.json and critters.json exist)
Writes:
  <project_dir>/data/goods.json
  <project_dir>/data/goods-validation.txt
  <project_dir>/tools/goods-images.txt   (lines: "<image url>\t<local file name>")
  <project_dir>/tools/goods-missing.txt  (pages still to download: fetch them with --list, then run this again)
"""
import datetime
import json
import re
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import parse as P  # noqa: E402  (the shared page helpers next to this file)

S = re.S
ITEM = "https://stratswiki.com/sos-gb/items/"
KINDS = {"seeds": "Seeds & seedlings", "bazaar-decor": "Bazaar decor", "fishing-items": "Bait", "special-items": "Special items",
         "bee-items": "Honey"}


def clean(name):
    """The wiki's page titles say 'Alpaca Wool Plus'; the game says 'Alpaca Wool +'."""
    return re.sub(r" Plus$", " +", name.replace("(*)", "").strip())


def product_kind(section, name, category):
    if section in KINDS:
        return KINDS[section]
    if section is None:
        return "Seeds & seedlings" if name.endswith("Spores") else "Tools"
    for words, kind in ((r"^Pickled", "Pickled foods"), (r"Tea Tin", "Tea tins"), (r"Yarn", "Yarn"), (r"Bouquet", "Bouquets"),
                        (r"Dye$", "Dyes"), (r"Perfume$", "Perfumes"), (r"Necklace|Brooch|Bracelet", "Accessories"),
                        (r"Cheese|Butter|Yogurt|Mayonnaise", "Dairy & mayo"),
                        (r"Stone$|Lumber$|Fertilizer|Sprinkler|Windscreen", "Farm supplies"), (r"Feed$|Pet |Horse ", "Animal food")):
        if re.search(words, name):
            return kind
    return "Cooking ingredients"


def table_rows(page):
    """Each table row as {column: text}, keyed by its first cell."""
    out = {}
    for table in re.findall(r"<table[^>]*>(.*?)</table>", P.content(page), S):
        rows = [[P.text(c) for c in re.findall(r"<t[hd][^>]*>(.*?)</t[hd]>", r, S)] for r in re.findall(r"<tr[^>]*>(.*?)</tr>", table, S)]
        for r in rows[1:]:
            if len(r) == len(rows[0]):
                out.setdefault(r[0], {}).update(zip(rows[0][1:], r[1:]))
    return out


def extra_facts(pages):
    """What the lists and the wonderstone guide say about an item that its own page doesn't: name -> facts."""
    out = {}
    guide = table_rows(pages["guides__wonderstones"])
    for name, r in table_rows(pages["items__special-items"]).items():
        out[name] = [["What it does", guide.get(name, {}).get("Effect") or r["Usage"]]]
        if not re.match(r"Made at|Felipe’s", r["Location"]):  # already on the page: how it's made, or the shop that sells it
            out[name].append(["Where to get it", r["Location"]])
    for name, r in table_rows(pages["items__animal-food"]).items():
        if "Happiness" in r:
            out[name] = [["Happiness", r["Happiness"]], ["Health", r["Health"]]]
    return out


def main():
    cache, proj = Path(sys.argv[1]), Path(sys.argv[2])
    data = json.loads((proj / "data" / "data.json").read_text(encoding="utf-8"))
    bugs = json.loads((proj / "data" / "critters.json").read_text(encoding="utf-8"))["critters"]
    known = {x["id"]: x for c in ("recipes", "crops", "ingredients") for x in data[c]} | {b["id"]: b for b in bugs}
    pages = {re.sub(r"_[0-9a-f]{6}$", "", f.stem): f.read_text(encoding="utf-8", errors="replace") for f in cache.glob("*.html")}
    problems, images = [], {}

    # 1. which items are needed: trend members, and everything on these lists
    wanted = {}  # id -> (section, name, icon)
    members = {}
    for t in P.parse_trends(pages["guides__trends"]):
        members[t["id"]] = [m["id"] for m in t["members"]]
        for m in t["members"]:
            wanted.setdefault(m["id"], (m["section"], m["name"], None))
    for sec in ("processed-goods", "animal-products", "special-items", "animal-food"):
        for s, iid, name, img in P.links(pages[f"items__{sec}"]):
            if s == sec:
                wanted.setdefault(iid, (s, name, img))
    extra = extra_facts(pages)

    # 2. their pages, and the pages of whatever they're made from
    goods, missing, queue = {}, [], [i for i in wanted if i not in known]
    while queue:
        iid = queue.pop(0)
        if iid in goods or iid in known:
            continue
        sec, name, icon = wanted[iid]
        page = pages.get(f"items__{sec}__{iid}")
        if page is None:
            missing.append(f"{ITEM}{sec}/{iid}/")
            goods[iid] = None
            continue
        found = {}
        info = P.parse_ingredient(page, iid, found, problems)
        prices = next((v for k, v in P.price_tables(page).items() if "Sell" in k), {})
        img = info["img"] or icon
        # items without star quality (Sprinkler, Fodder...) have one plain "Sell Price" instead of a base price
        base = info["basePrice"] or P.num(prices.get("0.5", ""))
        flat = None if base else P.num(P.text(P.info_table(page)[0].get("Sell Price", "")))
        goods[iid] = {
            "id": iid, "name": clean(name or P.h1(page)), "section": sec,
            "img": images.setdefault(img, f"i-{iid}.webp") if img else None,
            "facts": info["facts"] + extra.get(P.h1(page), []), "inputs": info["inputs"],
            # a last sentence like "The requirements are:" introduces a table that isn't copied
            "about": [p for p in (re.sub(r" +(?=[.,”])", "", re.sub(r"(^|(?<=[.!?]) )[^.!?]*:$", "", p)) for p in info["about"]) if p],
            "basePrice": base or flat, "noQuality": info["noQuality"] or bool(flat),
            "usedIn": [], "usedInOptional": [],
        }
        for oid, o in found.items():
            wanted.setdefault(oid, (o["section"], o["name"], o["img"]))
            queue.append(oid)
    goods = {k: v for k, v in goods.items() if v}

    # 3. the windmill lists
    everything = known | goods

    def squash(n):  # "Sugar Cane" and "Sugarcane" are the same thing
        return re.sub(r"[^a-z0-9+]", "", clean(n).lower())
    by_name = {squash(x["name"]): x["id"] for x in everything.values()}
    by_name["coffee"] = by_name.get("coffeebean")  # the list just says "Coffee"
    products = []
    parts = re.split(r"<h2[^>]*>(.*?)</h2>", P.content(pages["items__processed-goods"]), flags=S)
    for title, body in zip(parts[1::2], parts[2::2]):
        mill = P.text(title).replace(" Items", "")
        for row in re.findall(r"<tr[^>]*>(.*?)</tr>", body, S):
            cells = re.findall(r"<td[^>]*>(.*?)</td>", row, S)
            if len(cells) != 4:
                continue
            raw = P.text(cells[0])
            name = clean(raw)
            href = re.search(r'href="([^"]+)"', cells[0])
            sec, iid = P.url_id(href.group(1)) if href else (None, None)
            icon = re.search(r'src="([^"]+)"', cells[0])
            inputs = []
            for li in re.findall(r"<li[^>]*>(.*?)</li>", cells[1], S) or [cells[1]]:
                line = P.text(li).replace("Watering Can Copper", "Watering Can | Copper").replace("Copper x3 Iron", "Copper x3 | Iron")
                for bit in ([line] if "or –" in line else line.split(" | ")):
                    m = re.match(r"(.*?)(?: x(\d+))?$", bit)
                    inputs.append((clean(m.group(1)).replace("– or –", "or"), int(m.group(2) or 1)))
            for n, (text, qty) in enumerate(inputs):
                names = [n.strip() for n in re.split(r" or ", text)]
                ids = [by_name.get(squash(n)) for n in names]
                inputs[n] = {"text": text, "qty": qty, "ids": ids if all(ids) else []}
            item = everything.get(iid)
            img = item["img"] if item else None
            if not img and icon:
                url = icon.group(1)
                img = images.get(url) or images.setdefault(url, f"w-{re.sub(r'[^a-z0-9]+', '-', name.lower().replace('+', 'plus')).strip('-')}.webp")
            products.append({
                "id": iid if item else None, "name": name, "windmill": mill, "wonderstone": "(*)" in raw,
                "kind": product_kind(sec, name, None), "inputs": inputs, "basePrice": P.num(P.text(cells[2])),
                "time": P.text(cells[3]), "img": img,
            })
            if not inputs or not products[-1]["time"]:
                problems.append(f"{mill}: {name}: no ingredients or time")
            if item and item.get("basePrice") and products[-1]["basePrice"] and item["basePrice"] != products[-1]["basePrice"]:
                problems.append(f"{name}: list says {products[-1]['basePrice']} G, its page says {item['basePrice']} G")

    # 4. which trends the leftover members belong to
    shown = {t["id"]: set(t["recipes"]) | set(t["crops"]) | set(t["fish"]) for t in data["trends"]}
    bug_ids = {b["id"] for b in bugs}
    trends = {}
    for tid, ids in members.items():
        rest = list(dict.fromkeys(i for i in ids if i not in shown[tid] and i not in bug_ids))
        lost = [i for i in rest if i not in everything]
        if lost:
            problems.append(f"trend {tid}: not found: {lost}")
        if rest:
            trends[tid] = [i for i in rest if i in everything]
    for iid in {i for ids in trends.values() for i in ids}:
        if not everything[iid].get("basePrice"):
            problems.append(f"{iid}: in a trend but has no price")
    for g in goods.values():
        if not g["img"]:
            problems.append(f"{g['id']}: no picture")
        for s in g["inputs"]:
            for o in s["options"]:
                if o not in everything:
                    problems.append(f"{g['id']}: made from {o}, which has no page")

    out = {"scraped": datetime.date.today().isoformat(), "goods": sorted(goods.values(), key=lambda g: g["id"]),
           "windmill": products, "trends": trends}
    (proj / "data" / "goods.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    (proj / "tools" / "goods-images.txt").write_text("\n".join(f"{u}\t{n}" for u, n in images.items()), encoding="utf-8")
    (proj / "tools" / "goods-missing.txt").write_text("\n".join(sorted(set(missing))), encoding="utf-8")
    kinds = {}
    for p in products:
        kinds[p["kind"]] = kinds.get(p["kind"], 0) + 1
    unlinked = sorted({i["text"] for p in products for i in p["inputs"] if not i["ids"]})
    report = [f"new items: {len(goods)}", f"windmill products: {len(products)} (expected 269)", f"kinds: {kinds}",
              f"trends with other items: {len(trends)}", f"pictures: {len(images)}", f"pages to download: {len(set(missing))}",
              f"ingredients without a page: {unlinked}", "", f"problems ({len(problems)}):", *problems]
    (proj / "data" / "goods-validation.txt").write_text("\n".join(report), encoding="utf-8")
    print("\n".join(report))


if __name__ == "__main__":
    main()
