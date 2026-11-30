"""Turn the PNGs from scripts/shots-capture.js into the web JPEGs in assets/shots/full/.

usage: python scripts/shots-convert.py <png dir> assets/shots/full [slug ...]

  <slug>-desk.png  ->  <slug>-desk.jpg (960 wide) and <slug>-desk-520.jpg (520 wide, for small screens)
  <slug>-phone.png ->  <slug>-phone.jpg (390 wide)

Needs Pillow (pip install pillow).
"""
import os
import sys

from PIL import Image

if len(sys.argv) < 3:
    sys.exit(__doc__)
src, out = sys.argv[1], sys.argv[2]
only = set(sys.argv[3:])
os.makedirs(out, exist_ok=True)


def save(im, path, q):
    im.save(path, 'JPEG', quality=q, optimize=True, progressive=True)
    return os.path.getsize(path)


for name in sorted(os.listdir(src)):
    if not name.endswith('.png') or '-' not in name:
        continue
    slug, kind = name[:-4].rsplit('-', 1)
    if only and slug not in only:
        continue
    im = Image.open(os.path.join(src, name)).convert('RGB')
    w, h = im.size
    if kind == 'desk':
        for tw, q, suffix in ((960, 74, ''), (520, 72, '-520')):
            th = round(h * tw / w)
            size = save(im.resize((tw, th), Image.LANCZOS), os.path.join(out, f'{slug}-desk{suffix}.jpg'), q)
            print(f'{slug}-desk{suffix}.jpg {tw}x{th} {size // 1024} KB')
    elif kind == 'phone':
        tw = 390
        th = round(h * tw / w)
        size = save(im.resize((tw, th), Image.LANCZOS), os.path.join(out, f'{slug}-phone.jpg'), 76)
        print(f'{slug}-phone.jpg {tw}x{th} {size // 1024} KB')
