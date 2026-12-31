"""Turn the cached StratsWiki titles page into data/titles.json.

Usage: py -3.13 -I -X utf8 parse_titles.py <cache_dir> <project_dir>
"""
import datetime
import json
import re
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import parse as P  # noqa: E402  (the shared page helpers next to this file)

EXPECTED = 208


def main():
    cache, proj = Path(sys.argv[1]), Path(sys.argv[2])
    body = P.content(next(cache.glob("guides__titles_*.html")).read_text(encoding="utf-8"))
    parts = re.split(r"<h2[^>]*>(.*?)</h2>", body, flags=re.S)
    titles, problems = [], []
    for group, section in zip(map(P.text, parts[1::2]), parts[2::2]):
        for row in re.findall(r"<tr[^>]*>(.*?)</tr>", section, re.S):
            cells = [P.text(c) for c in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]
            if not cells:
                continue
            if len(cells) != 3 or not all(cells):
                problems.append(f"{group}: odd row {cells}")
                continue
            name, how, reward = cells
            how = re.sub(r"(?<=\d) (?=\d)", "", how)          # "1 00 bugs" on the page
            reward = re.sub(r"\b\d(?=[A-Z][a-z])", "", reward)  # "4Rose Seeds" on the page
            titles.append({"id": P.slugify(f"{group} {name}"), "name": name, "group": group,
                           "how": how if how.endswith((".", "!")) else how + ".", "reward": reward})
    if len(titles) != EXPECTED:
        problems.append(f"found {len(titles)} titles, expected {EXPECTED}")
    if len({t["id"] for t in titles}) != len(titles):
        problems.append("two titles share an id")
    (proj / "data" / "titles.json").write_text(json.dumps(
        {"scraped": datetime.date.today().isoformat(), "titles": titles}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"titles: {len(titles)} (expected {EXPECTED}) in {len({t['group'] for t in titles})} groups; problems: {problems}")


if __name__ == "__main__":
    main()
