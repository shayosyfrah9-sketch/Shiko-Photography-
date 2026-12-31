#!/usr/bin/env python3
"""Story images: python3 tools/make-story.py <key> <photo-id> ...  (ids in order). Writes media/story/<key>-d<n>.webp (computer) and -m<n>.webp (phone), prints the JS rows."""
import sys
from PIL import Image
k, ids = sys.argv[1], sys.argv[2:]
d_rows, m_rows = [], []
for n, p in enumerate(ids, 1):
    im = Image.open(f'media/photos/{p}.jpg').convert('RGB'); w, h = im.size; wide = w > h
    a = im.copy(); a.thumbnail((2200, 1600) if wide else (1100, 1600), Image.LANCZOS); a.save(f'media/story/{k}-d{n}.webp', quality=80, method=6)
    b = im.copy(); b.thumbnail((1200, 1200) if wide else (1000, 1500), Image.LANCZOS); b.save(f'media/story/{k}-m{n}.webp', quality=78, method=6)
    d_rows.append(f'["{k}-d{n}"]' if wide else f'["{k}-d{n}",1]'); m_rows.append(f'["{k}-m{n}",1]' if wide else f'["{k}-m{n}"]')
print('d:[' + ','.join(d_rows) + '],m:[' + ','.join(m_rows) + ']')
