"""Turn the cached StratsWiki pages about bazaar ranks into data/ranks.json.

Usage: py -3.13 -I -X utf8 parse_ranks.py <cache_dir> <project_dir>   (after the other data files exist)
The wiki's rank page only covers rank 8 and up well, so ranks 1-7 are put together from the pages on requests,
farm upgrades, techniques, ores and characters.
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
DONATIONS = 239_570_000  # what the wiki says ranks 8-99 cost altogether

# things only mentioned in the text of a page: (rank, page, words that must still be there, name, note, villager)
FACTS = [
    (1, "guides__red-windmill", "Complete Isaac’s request “Windmill Materials”", "Red Windmill", "Isaac’s request “Windmill Materials”, from Spring 6 of year 1", "isaac"),
    (2, "game-mechanics__foraging", "Unlocked at Bazaar Rank 2", "The Mountain Area", "A new area with lots of ore", None),
    (2, "villagers__arata", "first arrives at Bazaar Rank 2", "Arata arrives", "Helps open the path to the mountains", "arata"),
    (2, "villagers__diana", "sent to Zephyr Town at Bazaar Rank 2", "Diana arrives", "Oversees the bazaar’s growth", "diana"),
    (2, "villagers__finley", "The Happy Shoppe Bazaar Rank 2", "The Happy Shoppe", "The Nature Sprites’ shop, after a story event", None),
    (3, "villagers__kagetsu", "only becomes available after you reach Bazaar Rank 3", "Meet Kagetsu", "Lives at a hidden shrine in the mountains", "kagetsu"),
    (3, "game-mechanics__beekeeping", "need to reach Bazaar Rank 3", "Beekeeping", "Sold at Heavy Lifters, once Arata’s stall is open", None),
    (3, "game-mechanics__mushroom-logs", "reaching bazaar rank 3", "Mushroom logs", "Once Arata’s stall is open", None),
    (4, "villagers__samir", "arrives in Zephyr Town at Bazaar Rank 4", "Samir arrives", "Stays at the Sunnywood Hotel", "samir"),
    (5, "villagers__sherene", "first arrives in Zephyr Town after Bazaar Rank 5", "Sherene arrives", "Stays at the Sunnywood Hotel", "sherene"),
    (5, "game-mechanics__crops-care", "after reaching Bazaar Rank 5 and purchasing the Purple Wonderstone", "Purple Wonderstone", "Unlocks special windmill recipes. Sold at Felipe’s Fineries", None),
    (7, "guides__zephyr-town-bazaar-support-fund", "After the Bazaar reaches Rank 7, and after the ending event plays", "The ending, then the Support Fund",
     "From here you raise the rank by donating at the Town Bulletin Board", None),
]


def rows(html):
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", html, S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", row, S)
        if cells:
            yield cells


def task(cell):
    """'Give the decor materials to Rebecca: Iron ×10, Stone ×10'; a single line says it all by itself"""
    lead = P.text(re.split(r"<[uo]l", cell)[0])
    items = [P.text(x) for x in re.findall(r"<li[^>]*>(.*?)</li>", cell, S)]
    if len(items) == 1 and not items[0].startswith("Location"):
        lead, items = re.sub(r"^After accepting the request, (.)", lambda m: m[1].upper(), items[0]), []
    return re.sub(r"\bx(?=\d)", "×", lead + (": " + ", ".join(items).replace("Location: ", "") if items else ""))


def main():
    cache, proj = Path(sys.argv[1]), Path(sys.argv[2])

    def page(stem):
        return P.content(next(cache.glob(stem + "_??????.html")).read_text(encoding="utf-8"))

    def load(name):
        return json.loads((proj / "data" / name).read_text(encoding="utf-8"))

    data, goods = load("data.json"), load("goods.json")
    villagers = {v["name"]: v["id"] for v in load("villagers.json")["villagers"]}
    ids = {x["name"]: x["id"] for x in [*data["recipes"], *data["ingredients"], *goods["goods"], *data["crops"]]}
    pictures = {x["name"]: x["img"] for x in goods["windmill"]}
    problems, ranks = [], {}

    body = page("guides__bazaar-ranks")
    table, extra = body.split("Bazaar Rank Unlockables</h2>")
    for n, title, cost, reward in rows(table):
        n, reward = int(P.text(n)), P.text(reward)
        r = ranks[n] = {"rank": n, "title": P.text(title), "cost": P.num(P.text(cost)) if n > 1 else 0, "unlocks": []}
        if n > 7:
            name = re.sub(r"^★[\d.]+ | ×\d+$", "", reward)
            name = {"Windscreen": "Windscreen Kit"}.get(name, name)
            r["reward"] = {"text": reward, "id": ids.get(name), "img": None if name in ids else pictures.get(name)}

    def unlock(n, kind, name, note="", price=None, villager=None, item=None, todo=""):
        ranks[n]["unlocks"].append({"kind": kind, "name": name, "note": note, "price": price, "villager": villager, "item": item, "task": todo})

    # requests that open stalls and windmills
    for cells in rows(page("requests")):
        n = re.match(r"Rank (\d)", P.text(cells[-1]))
        if not n or len(cells) != 5:
            continue
        who, title, what = P.text(cells[0]), P.text(cells[1]), P.text(cells[3]).replace("Bazaar Stall: ", "")
        stall = "Bazaar Stall" in P.text(cells[3])
        note = f"{who}’s request “{title}”" + (", after you choose to progress the story" if "progress the story" in P.text(cells[-1]) else "")
        unlock(int(n[1]), "stall" if stall else "request", what, note, villager=villagers.get(who), todo=task(cells[2]))
    for n, stem, words, name, note, villager in FACTS:
        if words not in P.text(page(stem)):
            problems.append(f"rank {n}: {stem} no longer says {words!r}")
        unlock(n, "other", name, note, villager=villager)
    # upgrades to buy
    body = page("guides__farm-upgrades")
    parts = re.split(r"<h[23][^>]*>(.*?)</h[23]>", body, flags=S)
    for head, html in zip(map(P.text, parts[1::2]), parts[2::2]):
        for cells in rows(html):
            rank = re.fullmatch(r"Rank (\d+)\+", P.text(cells[-1]))
            if rank and int(rank[1]) < 8:  # the later ones are on the rank page too
                name, shop = P.text(cells[0]), re.search(r"\((.*?)\)", P.text(cells[0]) + " " + head)[1]
                unlock(int(rank[1]), "buy", name.split(" (")[0], f"{P.text(cells[1])}. {shop}", P.num(P.text(cells[2])))
    for cells in rows(page("guides__techniques")):
        if P.text(cells[1]) == "Bazaar Rank 6+":
            unlock(6, "buy", P.text(cells[0]), "Forage while riding your horse", P.num(P.text(cells[2])))
    for cells in rows(extra):
        n, what, price = map(P.text, cells)
        shop, name = what.split(" – ")
        unlock(int(n), "buy", name, shop, P.num(price))
    # ores that a shop starts selling
    for f in sorted(cache.glob("items__forageables__*.html")):
        html = f.read_text(encoding="utf-8")
        m = re.search(r"The Emp-ore-ium — (?:Costs )?([\d,]+) G \(Rank (\d)\+\)", P.text(P.content(html)))
        if m:
            name = P.h1(html)
            unlock(int(m[2]), "stock", name, "", P.num(m[1]), item=ids.get(name))

    if sorted(ranks) != list(range(1, 100)):
        problems.append(f"ranks missing: {sorted(set(range(1, 100)) - set(ranks))}")
    total = sum(r["cost"] or 0 for n, r in ranks.items() if n > 7)
    if total != DONATIONS:
        problems.append(f"donations add up to {total:,}, the wiki says {DONATIONS:,}")
    count = {n: len(ranks[n]["unlocks"]) for n in ranks if ranks[n]["unlocks"]}
    for n, r in ranks.items():
        if n > 7 and (not r["cost"] or r["reward"]["text"] in ("", "–")):
            problems.append(f"rank {n}: no cost or reward")
        if n < 8 and not r["unlocks"]:
            problems.append(f"rank {n}: nothing unlocked")
    (proj / "data" / "ranks.json").write_text(json.dumps(
        {"scraped": datetime.date.today().isoformat(), "donations": DONATIONS, "ranks": [ranks[n] for n in sorted(ranks)]}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"ranks: {len(ranks)}; unlocks per rank: {count}; donations: {total:,}")
    print("rewards without a page:", sorted({r["reward"]["text"] for n, r in ranks.items() if n > 7 and not r["reward"]["id"]}))
    print("problems:", problems)


if __name__ == "__main__":
    main()
