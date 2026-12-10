"""Find slide pages that carry figures (raster images or many vector drawings) and make a contact sheet.

usage: python3.12 scan.py <pdf> <outdir> [cols]
"""
import sys, os, fitz
from PIL import Image, ImageDraw, ImageFont

pdf, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
os.makedirs(out, exist_ok=True)
doc = fitz.open(pdf)
W = doc[0].rect.width * doc[0].rect.height
rows = []
thumbs = []
for i, pg in enumerate(doc, 1):
    area = 0.0
    for img in pg.get_images(full=True):
        for r in pg.get_image_rects(img[0]):
            area += r.width * r.height
    dr = pg.get_drawings()
    ndraw = len(dr)
    words = len(pg.get_text("words"))
    flag = (area / W > 0.06) or ndraw > 40
    rows.append((i, round(area / W, 3), ndraw, words, flag))
    pix = pg.get_pixmap(dpi=36)
    im = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 58, 16], fill=(139, 0, 41) if flag else (60, 60, 60))
    d.text((3, 2), f"p{i}{'*' if flag else ''}", fill=(255, 255, 255))
    thumbs.append(im)
tw, th = thumbs[0].size
n = len(thumbs)
r = (n + cols - 1) // cols
sheet = Image.new("RGB", (cols * (tw + 6), r * (th + 6)), "white")
for k, im in enumerate(thumbs):
    sheet.paste(im, ((k % cols) * (tw + 6), (k // cols) * (th + 6)))
sheet.save(os.path.join(out, "sheet.png"))
for row in rows:
    print("p%-3d img_area=%-6s drawings=%-4d words=%-4d %s" % (row[0], row[1], row[2], row[3], "FIG" if row[4] else ""))
print("sheet", sheet.size, "pages", n)
