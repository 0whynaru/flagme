#!/usr/bin/env python3
"""Build the FLAGME distribution files from the split sources.

Source layout (edit these, not the generated files):
  src/parts/00_constants.py     imports, constants, built-in payload data
  webui/page.html               the whole web page (HTML/CSS/JS)
  src/parts/10_state.py         persistence, sessions, wordlists, snapshot
  src/parts/20_fetch_engine.py  fetch/download/explore engine
  src/parts/30_asset_cache.py   asset cache + HTML mirror rewriting
  src/parts/40_http_server.py   HTTP request handler (all routes)
  src/parts/50_main.py          server bootstrap, banner, CLI entry point

Assembly order is ASSEMBLY below. The output is the single-file app:
`ctf.py` (canonical, shipped by flagme.sh) and `flagme.py` (identical copy
for users who run `python flagme.py`). Run:

    python build.py
"""

import hashlib
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent
PARTS_DIR = ROOT / "src" / "parts"
PAGE_TEMPLATE = "__PAGE_TEMPLATE__"

ASSEMBLY = [
    "00_constants.py",
    PAGE_TEMPLATE,
    "10_state.py",
    "20_fetch_engine.py",
    "30_asset_cache.py",
    "40_http_server.py",
    "50_main.py",
]


def build_page_template():
    content = (ROOT / "webui" / "page.html").read_text(encoding="utf-8")
    if '"""' in content:
        raise ValueError('webui/page.html contains a triple-quote sequence')
    return 'PAGE_TEMPLATE = r"""' + content + '"""\n'


def build_bytes():
    chunks = []
    for item in ASSEMBLY:
        if item == PAGE_TEMPLATE:
            chunks.append(build_page_template())
        else:
            chunks.append((PARTS_DIR / item).read_text(encoding="utf-8"))
    return "".join(chunks).encode("utf-8")


def main():
    data = build_bytes()
    compile(data, "ctf.py", "exec")
    for name in ("ctf.py", "flagme.py"):
        (ROOT / name).write_bytes(data)
    digest = hashlib.sha256(data).hexdigest()
    print("Built ctf.py + flagme.py (%d bytes, sha256 %s...)" % (len(data), digest[:12]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
