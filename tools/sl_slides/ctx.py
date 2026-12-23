"""Write what the tiger chat server needs to know about the pages.

usage: python3.12 tools/sl_slides/ctx.py <output folder>      (the server's site/api/_ctx/)

- <lecture>.json: title and manuscript of every slide, from notes/sl/_slides_md/
- final.json: the final-exam note by section, from notes/sl/_final_md/ (math kept as TeX), keyed by the
  heading ids of sl/final/index.html. An id that is not on the page stops the run.

Rerun after a manuscript changes, then deploy the server. Nothing is written into this repository.
"""
import html as H
import json
import pathlib
import re
import sys

from convert import parse_pages
from lectures import LECTURES

ROOT = pathlib.Path(__file__).resolve().parents[2]
SLIDES_SRC = ROOT / "notes" / "sl" / "_slides_md"
SRC = ROOT / "notes" / "sl" / "_final_md"
PAGE = ROOT / "sl" / "final" / "index.html"
MAX_BODY = 9000
SOURCES = [("ov", "ov"), ("l05", "05"), ("l06", "06"), ("l07", "07"), ("l08", "08"), ("ap", "ap"), ("mock", "mock")]


def slug(text):  # same rule as tools/sl_notes/mdnote.py
    t = re.sub(r"<[^>]+>", "", text)
    t = H.unescape(t).lower()
    t = re.sub(r"[^\w\s-]", "", t)
    t = re.sub(r"\s+", "-", t.strip())
    return re.sub(r"-+", "-", t).strip("-")


def plain(md_heading):
    """Heading text as the page shows it: inline markdown and TeX markers dropped."""
    return re.sub(r"[*_`]", "", md_heading).strip()


def first_slide(body, lec):
    m = re.search(r"\[\[SLIDE\s+(?:(\d{2}):)?(\d+)", body)
    if not m:
        return None
    return [m.group(1) or lec, int(m.group(2))] if (m.group(1) or lec.isdigit()) else None


def label_for(prefix, lec, title):
    if prefix == "mock":
        return f"모의고사 {title}"
    if prefix == "ap":
        return f"통합 정리: {title}"
    if prefix == "ov":
        return f"전체 흐름: {title}"
    return f"{lec}강 기말 노트: {title}"


def split(prefix, lec, text):
    sections, seen = {}, set()
    parts = re.split(r"^(#{2,3})\s+(.+)$", text, flags=re.M)
    intro = parts[0].strip()
    top = {"ov": None, "ap": "ap-top", "mock": "mock-top"}.get(prefix, f"{prefix}-top")
    if top and intro:
        sections[top] = {"label": label_for(prefix, lec, "처음 부분"), "body": intro[:MAX_BODY]}
    h2 = ""
    for i in range(1, len(parts), 3):
        lvl, head, body = len(parts[i]), parts[i + 1].strip(), parts[i + 2].strip()
        title = plain(head)
        qm = re.match(r"\s*문제\s*(\d+)\.", title)
        if prefix == "mock":
            base = f"mock-문제-{qm.group(1)}" if qm else f"mock-{slug(title)}"
        else:
            base = f"{prefix}-문제-{qm.group(1)}" if (lvl == 3 and qm) else f"{prefix}-{slug(title)}"
        idv, n = base, 2
        while idv in seen:
            idv = f"{base}-{n}"; n += 1
        seen.add(idv)
        if lvl == 2:
            h2 = title
        shown = title if lvl == 2 or not h2 else f"{h2} > {title}"
        entry = {"label": label_for(prefix, lec, title), "body": f"[{shown}]\n{body}"[:MAX_BODY]}
        if lec.isdigit() or lec[:2].isdigit():
            entry["lec"] = lec
        s = first_slide(body, lec)
        if s:
            entry["slide"] = s
        sections[idv] = entry
    return sections


def lecture(lec):
    pages = parse_pages((SLIDES_SRC / f"{lec}.md").read_text(encoding="utf-8"))
    return {"lec": lec, "title": LECTURES[lec][1], "count": len(pages),
            "pages": {str(n): {"title": t, "body": body} for n, t, body in pages}}


def final_note():
    page_ids = set(re.findall(r'<h[1-3][^>]*\bid="([^"]+)"', PAGE.read_text(encoding="utf-8")))
    out = {}
    for prefix, lec in SOURCES:
        out.update(split(prefix, lec, (SRC / f"{prefix}.md").read_text(encoding="utf-8")))
    missing = [k for k in out if k not in page_ids]
    if missing:
        sys.exit(f"ids not on the page: {missing[:10]} ({len(missing)})")
    return {"sections": out}


def main(argv):
    if len(argv) != 2:
        sys.exit(__doc__)
    out = pathlib.Path(argv[1])
    out.mkdir(parents=True, exist_ok=True)
    files = {lec: lecture(lec) for lec in LECTURES}
    files["final"] = final_note()
    for name, data in files.items():
        (out / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    print(f"{len(files)} files, {len(files['final']['sections'])} note sections -> {out}")


if __name__ == "__main__":
    main(sys.argv)
