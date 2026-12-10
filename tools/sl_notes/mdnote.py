"""Render a rebuilt lecture (SPEC.md dialect) to the note page's HTML and splice it in.

usage: python3.12 mdnote.py <lecture 05|06|07|08> <md file> <page> [--dry]

- math: $...$ and $$...$$ rendered once with KaTeX (node, output html)
- :::강조 [ts]..., :::혼동, :::답 blocks; [[SLIDE n,m | caption]] figures
- replaces the lecture section, its TOC sublist and its exam-bank copy
"""
import html as H
import json
import os
import re
import subprocess
import sys

import markdown

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
SLIDES = os.environ.get("SL_SLIDES_DIR", "")  # folder with l05/slides.pdf ... (not committed)
from figkit import figure_html  # noqa: E402

ASSETS = os.path.join(os.path.dirname(os.path.dirname(HERE)), "assets", "images", "sl")
TOC_ICON = None  # copied from the page


def slug(text):
    t = re.sub(r"<[^>]+>", "", text)
    t = H.unescape(t).lower()
    t = re.sub(r"[^\w\s-]", "", t)
    t = re.sub(r"\s+", "-", t.strip())
    return re.sub(r"-+", "-", t).strip("-")


class Math:
    def __init__(self):
        self.items = []

    def add(self, tex, display):
        self.items.append({"tex": tex.strip(), "display": display})
        return f"MMATH{len(self.items) - 1}ZZ"

    def render(self):
        if not self.items:
            return [], []
        p = subprocess.run(["node", os.path.join(HERE, "katex_render.js")], input=json.dumps(self.items),
                           capture_output=True, text=True, check=True)
        out = json.loads(p.stdout)
        errs = [(self.items[i]["tex"], o["error"]) for i, o in enumerate(out) if o.get("error")]
        return [o["html"] for o in out], errs


def extract_math(text, math):
    # display blocks: $$ on their own lines or $$...$$ inline-in-line
    text = re.sub(r"\$\$(.+?)\$\$", lambda m: "\n\n" + math.add(m.group(1), True) + "\n\n", text, flags=re.S)
    text = re.sub(r"(?<![\\$])\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\$)", lambda m: math.add(m.group(1), False), text)
    return text


def ensure_slide(lec, page):
    name = f"sl{lec}_s{page:02d}.webp"
    path = os.path.join(ASSETS, name)
    if not os.path.exists(path):
        pdf = os.path.join(SLIDES, f"l{lec}", "slides.pdf")
        subprocess.run([os.path.expanduser("~/.local/bin/python3.12"), "-W", "ignore",
                        os.path.join(HERE, "render.py"), pdf, ASSETS, f"sl{lec}", f"{page}:{page}"],
                       check=True, capture_output=True)
    return name


def slide_fig(lec, pages, caption):
    """pages: ints (this lecture) or (lecture, page) tuples."""
    imgs, labels = [], []
    for p in pages:
        lc, pg = (p if isinstance(p, tuple) else (lec, p))
        f = ensure_slide(lc, pg)
        lab = f"Slide {pg}" if lc == lec else f"{lc}강 Slide {pg}"
        imgs.append((f, f"{lab}: {caption}"[:180], lab))
        labels.append(str(pg) if lc == lec else f"{lc}강 {pg}")
    label = ("Slide " if len(pages) == 1 else "Slides ") + ", ".join(labels)
    return figure_html(imgs, label, caption).strip()


LIST = re.compile(r"^(\s*)([-*]|\d+\.)\s+")
TABLE = re.compile(r"^\s*\|")


def normalize(text):
    out = []
    prev = ""
    for ln in text.split("\n"):
        m = LIST.match(ln)
        if m:
            n = len(m.group(1).replace("\t", "    "))
            ln = " " * (4 * ((n + 1) // 2 if n < 4 else n // 4)) + ln.lstrip()
            if prev.strip() and not LIST.match(prev) and not prev.startswith(" "):
                out.append("")
        elif TABLE.match(ln) and prev.strip() and not TABLE.match(prev):
            out.append("")
        out.append(ln)
        prev = ln
    return "\n".join(out)


def md_to_html(text):
    return markdown.markdown(normalize(text), extensions=["tables", "sane_lists"], output_format="html")


def render_blocks(src, lec, math, figs_used):
    """Split custom blocks out, convert markdown, return html."""
    out = []
    lines = src.split("\n")
    i = 0
    buf = []

    def flush():
        if buf:
            out.append(md_to_html("\n".join(buf)))
            buf.clear()

    while i < len(lines):
        ln = lines[i]
        m = re.match(r"^:::(강조|혼동|답)\s*(.*)$", ln.strip())
        if m:
            flush()
            kind, rest = m.group(1), m.group(2)
            j = i + 1
            inner = []
            while j < len(lines) and lines[j].strip() != ":::":
                inner.append(lines[j]); j += 1
            body = render_blocks("\n".join(inner), lec, math, figs_used)
            if kind == "강조":
                ts = "".join(f'<code class="ts-chip">{H.escape(t)}</code>' for t in re.findall(r"\[[0-9:]+\]", rest))
                head = '<span class="callout-badge callout-badge-emphasis">교수님 강조</span>' + (f'<span class="callout-timestamps">{ts}</span>' if ts else "")
                out.append(f'<aside class="callout callout-emphasis"><div class="callout-header">{head}</div><div class="callout-body">{body}</div></aside>')
            elif kind == "혼동":
                out.append('<aside class="callout callout-confusion"><div class="callout-header"><span class="callout-badge callout-badge-confusion">헷갈리기 쉬운 포인트</span></div>'
                           f'<div class="callout-body">{body}</div></aside>')
            else:
                out.append(f'<details class="answer"><summary><span class="answer-label">모범 답안 보기</span></summary><div class="answer-body">{body}</div></details>')
            i = j + 1
            continue
        m = re.match(r"^\[\[SLIDE\s+([\d:,\s]+)\|(.*)\]\]\s*$", ln.strip())
        if m:
            flush()
            pages = [(t.split(":")[0].zfill(2), int(t.split(":")[1])) if ":" in t else int(t) for t in re.findall(r"[\d:]+", m.group(1))]
            cap = m.group(2).strip()
            cap = re.sub(r"MMATH(\d+)ZZ", lambda mm: math.items[int(mm.group(1))]["tex"], cap)
            out.append(slide_fig(lec, pages, cap))
            figs_used.extend(pages)
            i += 1
            continue
        buf.append(ln)
        i += 1
    flush()
    return "\n".join(out)


def build(lec, md_path):
    src = open(md_path, encoding="utf-8").read()
    src = re.sub(r"<!--.*?-->", "", src, flags=re.S)
    math = Math()
    src = extract_math(src, math)
    figs = []
    body = render_blocks(src, lec, math, figs)
    rendered, errs = math.render()

    def put_math(m):
        k = int(m.group(1))
        if math.items[k]["display"]:
            return f'<div class="math-display">{rendered[k]}</div>'
        return f'<span class="math inline"><span class="math-inline">{rendered[k]}</span></span>'
    body = re.sub(r"<p>\s*MMATH(\d+)ZZ\s*</p>", lambda mm: put_math(mm) if math.items[int(mm.group(1))]["display"] else "<p>" + put_math(mm) + "</p>", body)
    body = re.sub(r"MMATH(\d+)ZZ", put_math, body)
    body = re.sub(r"<table>", '<div class="table-wrap"><table>', body)
    body = body.replace("</table>", "</table></div>")
    # headings with ids
    seen = set()
    heads = []

    def hid(m):
        lvl, inner = m.group(1), m.group(2)
        text = re.sub(r"<[^>]+>", "", inner)
        qm = re.match(r"\s*문제\s*(\d+)\.", text)
        base = f"l{lec}-문제-{qm.group(1)}" if (lvl == "3" and qm) else f"l{lec}-{slug(text)}"
        idv, n = base, 2
        while idv in seen:
            idv = f"{base}-{n}"; n += 1
        seen.add(idv)
        heads.append((lvl, idv, inner))
        return f'<h{lvl} id="{idv}">{inner}</h{lvl}>'
    body = re.sub(r"<h([23])>(.*?)</h\1>", hid, body)
    body = re.sub(r'(<h2 id="[^"]*핵심-암기-노트">)', r"<hr/>\n\1", body)
    return body, heads, errs, figs


def splice(page_path, lec, body, heads, dry=False):
    s = open(page_path, encoding="utf-8").read()
    start = s.find(f'<header class="chapter-opener" data-chapter="{lec}">')
    hdr_end = s.find("</header>", start) + len("</header>")
    nxt = s.find('\n<hr/>\n<header class="chapter-opener"', hdr_end)
    assert start > 0 and nxt > 0
    new_section = s[start:hdr_end] + "\n" + body + "\n"
    s = s[:start] + new_section + s[nxt:]
    # TOC sublist
    a = s.find(f'href="#l{lec}-top"')
    ul_s = s.find('<ul class="toc-sublist">', a)
    ul_e = s.find("</ul>", ul_s) + len("</ul>")
    items = "".join(f'<li><a class="toc-sub" href="#{i}">{re.sub(r"<[^>]+>", "", t)}</a></li>' for lvl, i, t in heads if lvl == "2")
    s = s[:ul_s] + f'<ul class="toc-sublist">{items}</ul>' + s[ul_e:]
    # exam bank copy
    q0 = body.find(f'<h2 id="l{lec}-예상-문제">')
    exam = body[q0:] if q0 >= 0 else ""
    exam = re.sub(r'<h2 id="l' + lec + r'-예상-문제">.*?</h2>', "", exam, count=1)
    exam = re.sub(r'id="l' + lec + r'-문제-', f'id="exam-all-{lec}-문제-', exam)
    nq = len(re.findall(r'id="exam-all-' + lec + r'-문제-\d+"', exam))
    b0 = s.find(f'<h2 id="exam-all-{lec}">')
    nxt_ids = [s.find(f'<h2 id="exam-all-{k}">') for k in ("05", "06", "07", "08") if k > lec]
    nxt_ids = [x for x in nxt_ids if x > b0]
    b1 = min(nxt_ids) if nxt_ids else s.find("</section>", b0)
    title = re.search(r'<h2 id="exam-all-' + lec + r'"><span>(.*?) · \d+문항</span>', s).group(1)
    bank = (f'<h2 id="exam-all-{lec}"><span>{title} · {nq}문항</span><a class="exam-back-link" href="#l{lec}-top">본문 ↗</a></h2>\n'
            f'<h2 id="exam-all-{lec}-예상-문제">📝 예상 문제</h2>\n{exam}\n')
    s = s[:b0] + bank + s[b1:]
    # counts
    s = re.sub(r'(<a class="(?:exam-bank-pill|toc-sub)" href="#exam-all-' + lec + r'">' + lec + r'강 · )\d+(문항</a>)', lambda m: f"{m.group(1)}{nq}{m.group(2)}", s)
    counts = [int(x) for x in re.findall(r'<a class="exam-bank-pill" href="#exam-all-0[5-8]">0[5-8]강 · (\d+)문항</a>', s)]
    total = sum(counts)
    s = re.sub(r"EXAM BANK · \d+ QUESTIONS", f"EXAM BANK · {total} QUESTIONS", s)
    s = re.sub(r"본문에 흩어진 강의별 예상 문제 \d+문항", f"본문에 흩어진 강의별 예상 문제 {total}문항", s)
    s = re.sub(r'(id="examBankProgress">풀이 체크 \d+ / )\d+', lambda m: f"{m.group(1)}{total}", s)
    s = re.sub(r"예상 문제 모아보기 \(\d+\)", f"예상 문제 모아보기 ({total})", s)
    if not dry:
        open(page_path, "w", encoding="utf-8").write(s)
    return nq, total


if __name__ == "__main__":
    lec, md, page = sys.argv[1], sys.argv[2], sys.argv[3]
    dry = "--dry" in sys.argv
    body, heads, errs, figs = build(lec, md)
    print(f"[{lec}] h2 {sum(1 for h in heads if h[0]=='2')}, h3 {sum(1 for h in heads if h[0]=='3')}, figures {len(figs)} slides, katex errors {len(errs)}")
    for tex, e in errs[:20]:
        print("   KATEX:", e[:120], "| tex:", tex[:100])
    nq, total = splice(page, lec, body, heads, dry)
    print(f"   exam questions {nq}, bank total {total}", "(dry)" if dry else "written")
