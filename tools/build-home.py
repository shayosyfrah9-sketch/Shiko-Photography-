#!/usr/bin/env python3
"""Build index.html (the gallery home page) from tools/home.src.html.

The event list is read from the ROOMS block in world.html (the 3D village),
so both versions of the site always show the same events and photos.
Run from the repository root:  python3 tools/build-home.py
"""
import json, re, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, "world.html"), encoding="utf-8").read()
i = src.find("var ROOMS=[")
j = src.find("var T={", i)
block = src[i:j]

# event cover images (media/home/ev-<id>.webp)
events = []
cat = None
group = None
for line in block.splitlines():
    m = re.search(r'\{key:"(fest|sport|model|video)", tag:', line)
    if m:
        cat, group = m.group(1), None
        continue
    g = re.search(r'\{key:"(football|basketball|surfing)", title:', line)
    if g:
        group = g.group(1)
    for e in re.finditer(r'\{id:"([a-z0-9]+)"(?:[^{}]|\{[^{}]*\})*?title:"([^"]*)",link:"([^"]*)",photos:\[(.*?)\]\]\}', line):
        photos = re.findall(r'\["([a-z0-9]+)","([vhs])"\]', e.group(4) + "]")
        events.append({
            "id": e.group(1), "c": cat, "g": group, "t": e.group(2), "l": e.group(3),
            "p": [p for p, _ in photos], "o": "".join(o for _, o in photos),
        })

ids = [p for e in events for p in e["p"]]
assert len(ids) == len(set(ids)), "duplicate photo ids"
for p in ids:
    assert os.path.exists(os.path.join(ROOT, "media/w", p + ".webp")), "missing media/w/" + p + ".webp"
for e in events:
    assert os.path.exists(os.path.join(ROOT, "media/home", "ev-" + e["id"] + ".webp")), "missing cover " + e["id"]

from PIL import Image as _I
for e in events:
    e["r"] = []
    for p in e["p"]:
        w, h = _I.open(os.path.join(ROOT, "media/w", p + ".webp")).size
        e["r"].append(round(w / h, 3))

data = json.dumps(events, ensure_ascii=False, separators=(",", ":"))
tpl = open(os.path.join(ROOT, "tools/home.src.html"), encoding="utf-8").read()
import base64, io
from PIL import Image
im = Image.open(os.path.join(ROOT, "media/home/hero-01-m.webp")).convert("RGB"); im.thumbnail((24, 40))
buf = io.BytesIO(); im.save(buf, "WEBP", quality=40)
out = tpl.replace("/*@DATA@*/[]", data).replace("@LQIP@", base64.b64encode(buf.getvalue()).decode())

# Search engines and AI crawlers mostly do not run JavaScript, so the Hebrew texts are also
# written into the HTML itself. The page script replaces them with the chosen language.
import build_pages
out = build_pages.prerender(out, events)
build_pages.write_pages(ROOT, out, events)
open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8").write(out)
print("index.html:", len(out.encode()), "bytes,", len(events), "events,", len(ids), "photos")
