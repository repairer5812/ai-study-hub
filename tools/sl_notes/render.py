"""Render chosen PDF pages to WebP for the hub.

usage: python3.12 render.py <pdf> <outdir> <prefix> page:slide [page:slide ...]
  page  = 1-based page in this PDF
  slide = slide number the note uses (file name and caption)
"""
import sys, os, fitz
from PIL import Image

pdf, out, prefix = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
doc = fitz.open(pdf)
for spec in sys.argv[4:]:
    page, slide = (int(x) for x in spec.split(":"))
    pg = doc[page - 1]
    zoom = 1600 / pg.rect.width
    pix = pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
    im = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
    name = f"{prefix}_s{slide:02d}.webp"
    path = os.path.join(out, name)
    im.save(path, "WEBP", quality=80, method=6)
    print(name, im.size, os.path.getsize(path))
