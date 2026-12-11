# -*- coding: utf-8 -*-
"""Fanqie reader fetcher: URL in, decoded text out.

Pipeline
  1. GET the reader page (plain urllib; it is server-rendered).
  2. Read reader.chapterData.content and the font URL from the page's CSS.
  3. Look up data/maps/<font-basename>.map.json, building it with build_map.py
     when missing (font hash changes => new dictionary, fully automatic).
  4. Redact private-use characters, strip tags, write the text file.

Examples
  python fetch_chapter.py "https://fanqienovel.com/reader/7572540571793769022"
  python fetch_chapter.py <url> --single --out-dir D:\\deep\\outputs\\fanqie
  python fetch_chapter.py <url> --max-chapters 5 --delay 1.5
"""
from __future__ import annotations

import argparse
import os
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import decode  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAPS_DIR = os.path.join(ROOT, "data", "maps")
FONT_CACHE = os.path.join(ROOT, "data", "fonts")
DEFAULT_REF = os.environ.get("FQ_REF_FONT", "")

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
HEADERS = {
    "User-Agent": UA,
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "zh-CN,zh;q=0.9",
}
FONT_RE = re.compile(
    r"https://[a-z0-9\-]+\.bytetos\.com/obj/awesome-font/[a-z0-9/\-]+/[0-9a-f]+(?:-\d+)?\.woff2")


def get(url: str, timeout: int = 45) -> bytes:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def page_font_url(html: str) -> str | None:
    """The 400-weight woff2 referenced by the page (the -500/-700 cuts share it)."""
    found = [u for u in dict.fromkeys(FONT_RE.findall(html)) if not re.search(r"-\d+\.woff2$", u)]
    return found[0] if found else None


def font_key(url: str) -> str:
    return os.path.basename(urllib.parse.urlparse(url).path).rsplit(".", 1)[0]


def ensure_map(font_url: str, ref_font: str, verbose: bool = True,
               jobs: int | None = None) -> tuple[dict, str]:
    """Return (mapping, map_path), building the dictionary when not cached."""
    key = font_key(font_url)
    map_path = os.path.join(MAPS_DIR, "%s.map.json" % key)
    if os.path.exists(map_path):
        if verbose:
            print("  dictionary: cached %s" % os.path.basename(map_path))
        return decode.load_map(map_path), map_path

    if not ref_font:
        raise SystemExit(
            "no dictionary for font %s and no reference font configured.\n"
            "Set FQ_REF_FONT (path to SourceHanSans.ttc/otf) or pass --ref-font." % key)
    if verbose:
        print("  dictionary: building for %s (first time for this font)" % key)
    os.makedirs(FONT_CACHE, exist_ok=True)
    obf_path = os.path.join(FONT_CACHE, key + ".woff2")
    if not os.path.exists(obf_path):
        with open(obf_path, "wb") as fh:
            fh.write(get(font_url))
    builder = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build_map.py")
    cmd = [sys.executable, builder, ref_font, obf_path, map_path]
    if jobs:
        cmd += ["--jobs", str(jobs)]
    print("  $ " + " ".join(cmd))
    subprocess.run(cmd, check=True)
    return decode.load_map(map_path), map_path


def fetch_chapter(url: str, ref_font: str, verbose: bool = True,
                  jobs: int | None = None) -> tuple[dict, str, str]:
    """Return (meta, decoded_text, map_path) for one reader URL."""
    html = get(url).decode("utf-8", "replace")
    meta = decode.extract_meta(html)
    raw = decode.extract_content(html)
    font_url = page_font_url(html)
    if verbose:
        print("  font: %s" % (font_url or "none"))
    if font_url:
        mapping, map_path = ensure_map(font_url, ref_font, verbose, jobs)
    else:
        mapping, map_path = {}, ""
    text = decode.decode_text(raw, mapping)
    return meta, text, map_path


def safe_name(name: str) -> str:
    return re.sub(r'[\\/:*?"<>|\s]+', "_", name).strip("_")[:80]


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser(description="Fetch and decode Fanqie chapters")
    ap.add_argument("url", help="reader page URL")
    ap.add_argument("--out-dir", default=r"D:\deep\outputs\fanqie")
    ap.add_argument("--ref-font", default=DEFAULT_REF,
                    help="reference CJK font (.ttc/.otf) used to build dictionaries")
    ap.add_argument("--single", action="store_true", help="only this chapter")
    ap.add_argument("--max-chapters", type=int, default=0, help="0 = all reachable")
    ap.add_argument("--delay", type=float, default=1.2, help="seconds between requests")
    ap.add_argument("--jobs", type=int, default=max(1, (os.cpu_count() or 2) - 1),
                    help="parallel workers when a dictionary has to be built")
    ap.add_argument("--quiet", action="store_true")
    args = ap.parse_args()

    meta, text, map_path = fetch_chapter(args.url, args.ref_font, not args.quiet, args.jobs)
    book = safe_name(meta.get("bookName", "book"))
    os.makedirs(args.out_dir, exist_ok=True)

    if args.single:
        out = os.path.join(args.out_dir, "%s.txt" % safe_name(meta.get("title", "chapter")))
        with open(out, "w", encoding="utf-8") as fh:
            fh.write("%s\n\n%s\n" % (meta.get("title", ""), text))
        print("wrote %s  (%d chars)" % (out, len(text)))
        return 0

    book_path = os.path.join(args.out_dir, "%s.txt" % book)
    written = 0
    seen = set()
    current = args.url
    with open(book_path, "w", encoding="utf-8") as fh:
        fh.write("# %s\n\n" % meta.get("bookName", book))
        while current and current not in seen:
            if written:
                if args.delay:
                    time.sleep(args.delay)
                page = get(current).decode("utf-8", "replace")
                meta = decode.extract_meta(page)
                raw = decode.extract_content(page)
                fnt = page_font_url(page)
                mapping = decode.load_map(map_path) if map_path else {}
                if fnt and font_key(fnt) != (os.path.basename(map_path).split(".")[0] if map_path else ""):
                    mapping, map_path = ensure_map(fnt, args.ref_font, not args.quiet)
                text = decode.decode_text(raw, mapping)
            seen.add(current)
            fh.write("\n\n%s\n\n%s\n" % (meta.get("title", ""), text))
            fh.flush()
            written += 1
            print("  [%d] %s (%d chars)" % (written, meta.get("title", "?"), len(text)))
            if args.max_chapters and written >= args.max_chapters:
                break
            nxt = meta.get("nextItemId")
            current = ("https://fanqienovel.com/reader/%s" % nxt) if nxt else None
    print("wrote %s  (%d chapters)" % (book_path, written))
    return 0


if __name__ == "__main__":
    sys.exit(main())
