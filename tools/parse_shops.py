"""Turn the cached StratsWiki shop pages into data/shops.json: the 23 shops and stalls, and the boutique's outfits.

Usage: py -3.13 -I -X utf8 parse_shops.py <cache_dir> <project_dir>   (after data.json, goods.json and villagers.json exist)
Also writes tools/shops-images.txt (lines: "<image url>\t<local file name>").
"""
import datetime
import difflib
import json
import re
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import parse as P  # noqa: E402  (the shared page helpers next to this file)

S = re.S
PRICE = {"Cost", "Price", "Charles’ Price", "Cost Per Entry", "Recyclables Required"}
TEXT = {"Description", "Effect", "Villagers", "Prize Pool"}
SEASON = {"Season", "Seasons", "Seasonal Availability"}
GROUP = {"Category", "Type"}


def grid(table):
    """Rows of (html, spans the whole row), with merged cells filled in."""
    out, carry = [], {}
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", table, S):
        row, cells = [], re.findall(r"<t[hd]([^>]*)>(.*?)</t[hd]>", tr, S)
        while cells or len(row) in carry:
            if len(row) in carry:
                left, html = carry.pop(len(row))
                if left > 1:
                    carry[len(row)] = (left - 1, html)
                row.append(html)
                continue
            attrs, html = cells.pop(0)
            down = int((re.search(r'rowspan="?(\d+)', attrs) or [0, 1])[1])
            for _ in range(int((re.search(r'colspan="?(\d+)', attrs) or [0, 1])[1])):
                if down > 1:
                    carry[len(row)] = (down - 1, html)
                row.append(html)
        out.append(row)
    return out


def gallery(cache):
    """Pictures of things that don't have a page in the app, from the wiki's lists: name -> picture address."""
    out = {}
    for sec in ("bazaar-decor", "gliders", "utensils", "treasure-recyclables", "fishing-items", "forageables"):
        for f in cache.glob(f"items__{sec}_??????.html"):
            for row in re.findall(r"<tr[^>]*>(.*?)</tr>", P.content(f.read_text(encoding="utf-8")), S):
                cell, icon = re.search(r"<td[^>]*>(.*?)</td>", row, S), re.search(r'src="([^"]+)"', row)
                if cell and icon:
                    out.setdefault(P.text(cell[1]), icon[1])
    for f in cache.glob("animals__*.html"):
        page = f.read_text(encoding="utf-8")
        slug = f.stem.split("__")[1].rsplit("_", 1)[0]
        icon = re.search(rf'src="([^"]+/{slug}\.png)"', P.content(page))
        if icon:
            out[P.h1(page)] = icon[1]
    return out


def money(s):
    return re.sub(r"(?<=\d)g$", " G", s)


def need(s):
    """'Reach Bazaar Rank 4' -> 'Bazaar rank 4'"""
    return "" if s == "Unlocked by default" else re.sub(r"^(Reach )?Bazaar Rank", "Bazaar rank", s)


def main():
    cache, proj = Path(sys.argv[1]), Path(sys.argv[2])

    def load(name):
        return json.loads((proj / "data" / name).read_text(encoding="utf-8"))

    data, goods = load("data.json"), load("goods.json")
    villagers = {v["name"]: v["id"] for v in load("villagers.json")["villagers"]}
    crops = {x["name"]: x["id"] for x in data["crops"]}
    ids = {x["name"]: x["id"] for x in [*data["recipes"], *data["ingredients"], *goods["goods"], *data["crops"]]}
    dishes = [x["name"] for x in data["recipes"]]
    pictures = {x["name"]: x["img"] for x in goods["windmill"]}
    problems, images, shops, outfits = [], {}, [], []
    photos = gallery(cache)

    def item(cell):
        """name, the app page it belongs to, and a picture for things without a page"""
        name = P.text(cell).replace("Study Lumber", "Sturdy Lumber").replace("Matcah", "Matcha").replace("Florist Conter", "Florist Counter").replace("Burdock Seed", "Burdock Seeds").replace("Seedss", "Seeds").replace("Rare Can", "Rare Empty Can")
        star = re.search(r" \(☆([\d.]+)\)$", name)
        name = name[:star.start()] if star else name
        if name not in ids:  # the shop pages misspell a few dishes ("Hash Brown", "Cappucchino")
            close = difflib.get_close_matches(name, dishes, 1, 0.87)
            name = close[0] if close else name
        page = ids.get(name) or crops.get(re.sub(r" (Seeds|Seedling)$", "", name))
        img = pictures.get(name) if name not in ids else None
        if not img and not page and name in photos:
            img = images.setdefault(photos[name], f"p-{P.slugify(name)}.webp")
        return {"name": name, "id": page, "img": img, "star": star and star[1].removesuffix(".0")}

    def rows_of(table):
        rows = grid(table)
        head = [P.text(c) for c in rows[0]]
        out, group = [], None
        if "Ball (" in head[0]:  # Prize Palooza's prizes: a name per cell under each ball color
            for row in rows:
                if "Ball (" in P.text(row[0]):
                    out.append({"group": P.text(row[0])})
                else:
                    for c in dict.fromkeys(row):
                        if P.text(c):
                            it = item(c)
                            out.append({**it, "bits": [f"★{it['star']}"] if it["star"] else []})
            return out
        for row in rows[1:]:
            cells = dict(zip(head, map(P.text, row)))
            entry, bits = {**item(row[0]), "bits": []}, []
            if head[0] in ("Ball Color", "Effect", "Favorite Giftwrap Color"):  # not things you can look up
                entry.update(id=None, img=None, name=entry["name"] + (" ball" if head[0] == "Ball Color" else ""))
            for key, value in list(cells.items())[1:]:
                if key in PRICE:
                    entry["price"] = money(value).replace("Item", "recyclable") + (" medal" + "s" * (value != "1") if key == "Cost Per Entry" else "")
                elif key in GROUP:
                    if value != group:
                        group = value
                        out.append({"group": value})
                elif value in ("", "None", "All", "Year-round", "Unlocked by default"):
                    continue
                elif key == "Requirements":
                    entry["need"] = need(value)
                elif key in TEXT and not re.search(r"Lv\. \d", value):
                    entry["text"] = value
                elif key == "Stock":
                    bits.append("Unlimited" if value == "∞" else value if not value.isdigit() else f"{value} in stock")
                elif key == "Bazaar Price":
                    bits.append(f"{money(value)} at your own stall")
                elif key == "Series":
                    bits.append(f"{value} series")
                elif key in SEASON or key in ("Food Effect", "Effect"):
                    bits.append(value)
                else:
                    problems.append(f"unknown column {key}")
            note = re.fullmatch(r"(.+?) \((.+)\)", entry.get("price", ""))
            if note:  # "15,000 HE (first purchase only)"
                entry["price"] = note[1]
                bits.append(note[2][:1].upper() + note[2][1:])
            entry["bits"] = bits
            out.append(entry)
        return out

    def outfit_rows(table):
        kind = P.text(grid(table)[0][0])
        for name, color, materials, req in grid(table)[1:]:
            label, color = P.text(name), P.text(color)
            if (label, color) == ("Knit Vest", "Blue"):  # it takes Warm and Natural Dye, like every yellow outfit; fogu.com lists it as yellow
                color = "Yellow"
            icon = re.search(r'src="([^"]+)"', name)
            slug = P.slugify(label)
            if icon:
                images[icon[1]] = f"o-{slug}.webp"
            parts = [P.text(x) for x in re.findall(r"<li[^>]*>(.*?)</li>", materials, S)] or [P.text(materials)]
            price = next((P.num(x) for x in parts if re.fullmatch(r"[\d,]+ ?g", x, re.I)), None)
            needs = [re.sub(r" x(\d+)$", r" ×\1", x) for x in parts if not re.fullmatch(r"[\d,]+ ?g", x, re.I)]
            outfits.append({"id": P.slugify(f"{label} {color}"), "name": label, "color": color, "kind": {"Outfit": "Clothing"}.get(kind, kind),
                            "img": images.get(icon[1]) if icon else None, "needs": needs, "price": price, "need": need(P.text(req))})

    listing = P.content(next(cache.glob("shops_??????.html")).read_text(encoding="utf-8"))
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", listing, S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", row, S)
        if len(cells) != 5:
            continue
        sid = re.search(r"/shops/([a-z0-9-]+)/", cells[0])[1]
        icon = re.search(r'src="([^"]+)"', cells[0])[1]
        images[icon] = f"s-{sid}.webp"
        page = next(cache.glob(f"shops__{sid}_??????.html")).read_text(encoding="utf-8")
        body = re.sub(r"<(script|style)\b.*?</\1>", "", P.content(page), flags=S)
        facts = {P.text(r[0]): P.text(r[1]) for r in grid(re.search(r"<table[^>]*>(.*?)</table>", body, S)[1]) if len(r) == 2}
        unlock = [P.text(x) for x in re.split(r"<br\s*/?>|</p>|\n", cells[4]) if P.text(x)]
        shop = {"id": sid, "name": P.h1(page), "owner": P.text(cells[1]), "villager": villagers.get(P.text(cells[1])), "sells": P.text(cells[2]),
                "hours": facts["Hours"], "days": facts["Days Open"], "stall": "(Stall)" in body, "img": images[icon],
                "unlock": "" if unlock == ["Unlocked by default"] else ", then ".join(re.sub(r"^Complete “(.*)” Request$", r"the request “\1”", need(u)) for u in unlock),
                "about": [], "sections": []}
        body = re.sub(r"<table[^>]*>.*?</table>", "", body, count=1, flags=S)
        own = re.search(r"Bazaar Rank (\d)", P.text(body))  # the list says 5 for Nadine's Bistro, but its page and the requests page say 6
        if shop["unlock"] and own:
            shop["unlock"] = re.sub(r"(?<=Bazaar rank )\d", own[1], shop["unlock"])
        section = None
        for m in re.finditer(r"<h[23][^>]*>(.*?)</h[23]>|<table[^>]*>(.*?)</table>|<p[^>]*>(.*?)</p>|<li[^>]*>(.*?)</li>", body, S):
            if m[1]:
                if P.text(m[1]) in ("Table of Contents", "Back to:"):
                    continue
                section = {"title": P.text(m[1]), "text": [], "rows": []}
                shop["sections"].append(section)
            elif m[2]:
                if sid == "ailes-dange-boutique":
                    outfit_rows(m[2])
                elif len(grid(m[2])) > 1:
                    if section is None or section["rows"]:
                        section = {"title": "", "text": [], "rows": []}
                        shop["sections"].append(section)
                    section["rows"] = rows_of(m[2])
            elif m[3] and "<img" not in m[3] and P.text(m[3]) and not P.text(m[3]).startswith("Back to"):
                (section["text"] if section else shop["about"]).append(P.text(m[3]))
        if sid == "ailes-dange-boutique":
            shop["sections"], shop["outfits"] = [], True
        shop["sections"] = [s for s in shop["sections"] if s["text"] or s["rows"]]
        shops.append(shop)

    if len(shops) != 23:
        problems.append(f"{len(shops)} shops, expected 23")
    if len(outfits) != 126 or len({o["id"] for o in outfits}) != 126:
        problems.append(f"{len(outfits)} outfits, {len({o['id'] for o in outfits})} different ids, expected 126")
    problems += [f"{o['id']}: no materials" for o in outfits if not o["needs"]]
    for s in shops:
        if not s["about"] or not s["sells"]:
            problems.append(f"{s['id']}: nothing about it")
    (proj / "data" / "shops.json").write_text(json.dumps(
        {"scraped": datetime.date.today().isoformat(), "shops": shops, "outfits": outfits}, ensure_ascii=False, indent=1), encoding="utf-8")
    (proj / "tools" / "shops-images.txt").write_text("\n".join(f"{u}\t{n}" for u, n in images.items()), encoding="utf-8")
    print(f"shops: {len(shops)}, things for sale: {sum('name' in r for s in shops for x in s['sections'] for r in x['rows'])}, outfits: {len(outfits)}, pictures: {len(images)}")
    print("problems:", problems)


if __name__ == "__main__":
    main()
