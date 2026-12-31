"""Turn cached StratsWiki bug and critter pages into data/critters.json and an image download list.

Usage: py -3.13 -I -X utf8 parse_critters.py <cache_dir> <project_dir>   (after data/data.json exists)
Writes:
  <project_dir>/data/critters.json
  <project_dir>/data/critters-validation.txt
  <project_dir>/tools/critter-images.txt   (lines: "<image url>\t<local file name>")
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
EXPECTED = 47
FOUND = {"Tree": "On trees", "Air": "Flying", "Ground": "On the ground"}


def hour(s: str) -> int:
    m = re.match(r"(\d+):\d+ (AM|PM)", s)
    return int(m.group(1)) % 12 + (12 if m.group(2) == "PM" else 0)


def day_or_night(time: str):
    """'4:00 PM – 4:59 AM' -> ['Day', 'Night']. Day is 6 AM to 6 PM."""
    if re.match(r"any", time, re.I):
        return ["Day", "Night"]
    a, b = (hour(x.strip()) for x in time.split("–"))
    hours = {(a + i) % 24 for i in range((b - a) % 24 + 1)}
    return [n for n, hs in (("Day", set(range(6, 18))), ("Night", set(range(24)) - set(range(6, 18)))) if hours & hs]


def spots(page: str):
    """[(area, where in it, map image url)]"""
    m = re.search(r"<h2[^>]*>\s*Spawn Locations.*?<tbody>(.*?)</tbody>", page, S)
    out = []
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", m.group(1) if m else "", S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", row, S)
        if not cells:
            continue
        area, _, where = P.text(cells[0]).partition(" Location ")
        img = re.search(r'src="([^"]+)"', cells[1]) if len(cells) > 1 else None
        out.append((area.replace("Your Farm", "Farm"), where, img.group(1) if img else None))
    return out


def main():
    cache, proj = Path(sys.argv[1]), Path(sys.argv[2])
    data = json.loads((proj / "data" / "data.json").read_text(encoding="utf-8"))
    taken = {x["id"] for c in ("recipes", "crops", "ingredients") for x in data[c]}
    trend_ids = {t["name"]: t["id"] for t in data["trends"]}
    trends_page = next(cache.glob("guides__trends_*.html")).read_text(encoding="utf-8")
    in_trend = {}
    for t in P.parse_trends(trends_page):
        for m in t["members"]:
            if m["section"] == "bugs-critters":
                in_trend.setdefault(m["id"], []).append(t["id"])

    critters, problems, images = [], [], {}
    for path in sorted(cache.glob("items__bugs-critters__*.html")):
        cid = re.match(r"items__bugs-critters__([a-z0-9-]+)_[0-9a-f]{6}$", path.stem).group(1)
        page = path.read_text(encoding="utf-8")
        f, img, _ = P.info_table(page)
        field = {k: P.text(v) for k, v in f.items()}
        info = P.parse_ingredient(page, cid, {}, problems)
        prices = next(iter(P.price_tables(page).values()), {})
        season = field.get("Season", "")
        where = spots(page)
        facts = dict(info["facts"])
        c = {
            "id": cid, "name": P.h1(page), "section": "bugs-critters", "isBug": True,
            "img": images.setdefault(img, f"b-{cid}.png") if img else None,
            "facts": [[k, v] for k, v in (
                ("Category", field.get("Category")), ("Season", season), ("Days", field.get("Days")),
                ("Time", field.get("Time")), ("Weather", facts.get("Weather")),
                ("Found", FOUND.get(field.get("Spawn Type"))), ("Rarity", field.get("Rarity"))) if v],
            "about": info["about"],
            "seasons": P.SEASONS_ALL if re.search(r"\ball\b", season, re.I) else
            [P.SEASON_MAP[w.lower()] for w in re.findall(r"[A-Za-z]+", season) if w.lower() in P.SEASON_MAP],
            "when": day_or_night(field.get("Time", "")),
            "areas": list(dict.fromkeys(a for a, _, _ in where)),
            "places": [{"area": a, "where": w, "map": images.setdefault(u, "map-" + u.rsplit("/", 1)[-1]) if u else None}
                       for a, w, u in where],
            "basePrice": P.num(prices.get("0.5", "")),
            "trends": in_trend.get(cid, []),
            "inputs": [], "usedIn": [], "usedInOptional": [],
        }
        critters.append(c)
        # checks
        if cid in taken:
            problems.append(f"{cid}: id is already used in data.json")
        for k in ("img", "seasons", "when", "areas", "basePrice", "about"):
            if not c[k]:
                problems.append(f"{cid}: no {k}")
        if len(c["facts"]) != 7:
            problems.append(f"{cid}: only has facts {[k for k, _ in c['facts']]}")
        if any(not p["map"] or not p["where"] for p in c["places"]):
            problems.append(f"{cid}: a place has no map or description")
        listed = [trend_ids.get(t.strip()) for t in field.get("Trends", "—").split(",") if t.strip() not in ("", "—", "-")]
        if sorted(map(str, listed)) != sorted(c["trends"]):
            problems.append(f"{cid}: its page says trends {listed}, the trends page says {c['trends']}")
        if c["basePrice"] and P.num(prices.get("7", "")) != c["basePrice"] * 3:
            problems.append(f"{cid}: wiki 7★ price isn't 3x the base price")
    if len(critters) != EXPECTED:
        problems.append(f"found {len(critters)} critters, expected {EXPECTED}")
    unknown = set(in_trend) - {c["id"] for c in critters}
    if unknown:
        problems.append(f"in a trend but no page: {sorted(unknown)}")

    out = {"scraped": datetime.date.today().isoformat(), "critters": critters}
    (proj / "data" / "critters.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    (proj / "tools" / "critter-images.txt").write_text("\n".join(f"{u}\t{n}" for u, n in images.items()), encoding="utf-8")
    report = [f"critters: {len(critters)} (expected {EXPECTED})", f"in a trend: {sum(bool(c['trends']) for c in critters)}",
              f"pictures: {len(images)}", "", f"problems ({len(problems)}):", *problems]
    (proj / "data" / "critters-validation.txt").write_text("\n".join(report), encoding="utf-8")
    print("\n".join(report))


if __name__ == "__main__":
    main()
