"""Download StratsWiki pages into a local cache (one request per second).

Usage: py -3.13 -I fetch.py <cache_dir> <url> [<url> ...]
       py -3.13 -I fetch.py <cache_dir> --list <file_with_urls>
       py -3.13 -I fetch.py <cache_dir> --detail   (detail pages linked from cached list pages)
       py -3.13 -I fetch.py <cache_dir> --ingredients <data.json>   (ingredient pages named in data.json)
       py -3.13 -I fetch.py <image_dir> --images <images.txt>
Files already downloaded are skipped.
Pictures are saved as WebP, about a fifth of the size (needs Pillow: py -3.13 -m pip install Pillow).
"""
import hashlib
import io
import sys
import time
import urllib.request
from pathlib import Path

UA = "python-urllib (polite, 1 request per second)"


def cache_path(cache: Path, url: str) -> Path:
    slug = url.rstrip("/").split("/sos-gb/")[-1].replace("/", "__") or "index"
    return cache / (slug + "_" + hashlib.md5(url.encode()).hexdigest()[:6] + ".html")


def fetch_all(cache: Path, urls):
    cache.mkdir(parents=True, exist_ok=True)
    failed = []
    for i, url in enumerate(urls, 1):
        out = cache_path(cache, url)
        if out.exists():
            continue
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                out.write_bytes(r.read())
            print(f"[{i}/{len(urls)}] ok   {url}")
        except Exception as e:  # noqa: BLE001
            failed.append(url)
            print(f"[{i}/{len(urls)}] FAIL {url}: {e}")
        time.sleep(1)
    return failed


def to_webp(data: bytes, trim=False) -> bytes:
    """The same picture at the same size, saved smaller. trim: cut off the empty (transparent) border."""
    from PIL import Image
    im = Image.open(io.BytesIO(data))
    photo = im.format == "JPEG"
    im = im.convert("RGB" if photo else "RGBA")
    if trim and not photo:
        im = im.crop(im.getchannel("A").getbbox())
    small = io.BytesIO()
    im.save(small, "WEBP", quality=80 if photo else 86, alpha_quality=95, method=6)
    return small.getvalue()


def fetch_images(out: Path, listfile: Path):
    """listfile lines: '<url>\t<file name>'. Saves to out/<file name>."""
    out.mkdir(parents=True, exist_ok=True)
    rows = [l.split("\t") for l in listfile.read_text(encoding="utf-8-sig").splitlines() if "\t" in l]
    failed = []
    for i, (url, name) in enumerate(rows, 1):
        dest = out / name
        if dest.exists():
            continue
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                dest.write_bytes(to_webp(r.read(), trim=name.startswith("b-")))  # bugs are tiny inside their frames
            if i % 50 == 0:
                print(f"[{i}/{len(rows)}] images")
        except Exception as e:  # noqa: BLE001
            failed.append(url)
            print(f"[{i}/{len(rows)}] FAIL {url}: {e}")
        time.sleep(0.5)
    return failed


if __name__ == "__main__":
    cache = Path(sys.argv[1])
    args = sys.argv[2:]
    if args and args[0] == "--images":
        failed = fetch_images(cache, Path(args[1]))
        print(f"done, {len(failed)} failed")
        sys.exit()
    if args and args[0] == "--detail":
        # build detail-page URLs from list pages already in the cache
        import re
        urls = set()
        for sec in ("recipes", "crops", "trees-fruits", "rare-crops"):
            for p in cache.glob(f"items__{sec}_*.html"):
                page = p.read_text(encoding="utf-8", errors="replace")
                urls.update(re.findall(rf"https://stratswiki\.com/sos-gb/items/{sec}/[a-z0-9-]+/", page))
        failed = fetch_all(cache, sorted(urls))
        print(f"done, {len(failed)} failed")
        sys.exit()
    if args and args[0] == "--ingredients":
        # every non-recipe ingredient page named in data.json (run parse.py first, then again after)
        import json
        data = json.loads(Path(args[1]).read_text(encoding="utf-8"))
        urls = [f"https://stratswiki.com/sos-gb/items/{i['section']}/{i['id']}/"
                for i in data["ingredients"] if i["section"] != "recipes"]
        failed = fetch_all(cache, urls)
        print(f"done, {len(failed)} failed")
        sys.exit()
    if args and args[0] == "--list":
        lines = Path(args[1]).read_text(encoding="utf-8-sig").splitlines()
        urls = [l.strip() for l in lines if l.strip()]
    else:
        urls = args
    failed = fetch_all(cache, urls)
    print(f"done, {len(failed)} failed")
