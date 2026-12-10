"""Render and splice the non-lecture sections of sl/final: ov (overview), ap (summary), mock.

usage: python3.12 mdsec.py <ov|ap|mock> <md> <page> [--dry]
[[SLIDE 07:52 | caption]] picks lecture 07 page 52.
"""
import re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mdnote
from mdnote import Math, extract_math, render_blocks, slug


def build(sec, md):
    src = open(md, encoding="utf-8").read()
    src = re.sub(r"<!--.*?-->", "", src, flags=re.S)
    math = Math()
    src = extract_math(src, math)
    figs = []
    body = render_blocks(src, "00", math, figs)
    rendered, errs = math.render()

    def put(m):
        k = int(m.group(1))
        if math.items[k]["display"]:
            return f'<div class="math-display">{rendered[k]}</div>'
        return f'<span class="math inline"><span class="math-inline">{rendered[k]}</span></span>'
    body = re.sub(r"<p>\s*MMATH(\d+)ZZ\s*</p>", lambda mm: put(mm) if math.items[int(mm.group(1))]["display"] else "<p>" + put(mm) + "</p>", body)
    body = re.sub(r"MMATH(\d+)ZZ", put, body)
    body = body.replace("<table>", '<div class="table-wrap"><table>').replace("</table>", "</table></div>")
    seen, heads = set(), []

    def hid(m):
        lvl, inner = m.group(1), m.group(2)
        text = re.sub(r"<[^>]+>", "", inner)
        qm = re.match(r"\s*문제\s*(\d+)\.", text)
        base = f"{sec}-문제-{qm.group(1)}" if (sec == "mock" and qm) else f"{sec}-{slug(text)}"
        idv, n = base, 2
        while idv in seen:
            idv = f"{base}-{n}"; n += 1
        seen.add(idv); heads.append((lvl, idv, inner))
        return f'<h{lvl} id="{idv}">{inner}</h{lvl}>'
    body = re.sub(r"<h([23])>(.*?)</h\1>", hid, body)
    return body, heads, errs, figs


def splice(page, sec, body, heads, dry):
    s = open(page, encoding="utf-8").read()
    if sec == "ov":
        a = s.find('<h2 id="ov-')
        h05 = s.find('<header class="chapter-opener" data-chapter="05">')
        b = s.rfind("<hr/>", a, h05)
    else:
        chap = {"ap": "정리", "mock": "모의고사"}[sec]
        nxt = {"ap": "모의고사", "mock": "예상문제"}[sec]
        h = s.find(f'<header class="chapter-opener" data-chapter="{chap}">')
        a = s.find("</header>", h) + len("</header>")
        b = s.find(f'\n<hr/>\n<header class="chapter-opener" data-chapter="{nxt}">', a)
    assert a > 0 and b > a, (a, b)
    s = s[:a] + "\n" + body + "\n" + s[b:]
    if sec in ("ap", "mock"):
        lvl = "2" if sec == "ap" else "3"
        t = s.find(f'href="#{sec}-top"')
        ul_s = s.find('<ul class="toc-sublist">', t); ul_e = s.find("</ul>", ul_s) + 5
        items = "".join(f'<li><a class="toc-sub" href="#{i}">{re.sub(r"<[^>]+>", "", x)}</a></li>' for l, i, x in heads if l == lvl)
        s = s[:ul_s] + f'<ul class="toc-sublist">{items}</ul>' + s[ul_e:]
    if not dry:
        open(page, "w", encoding="utf-8").write(s)


if __name__ == "__main__":
    sec, md, page = sys.argv[1], sys.argv[2], sys.argv[3]
    body, heads, errs, figs = build(sec, md)
    print(f"[{sec}] h2 {sum(1 for h in heads if h[0]=='2')}, h3 {sum(1 for h in heads if h[0]=='3')}, figures {len(figs)}, katex errors {len(errs)}")
    for tex, e in errs[:15]:
        print("   KATEX:", e[:120], "| tex:", tex[:90])
    print("   ids:", [i for l, i, x in heads if l == "2"][:8])
    splice(page, sec, body, heads, "--dry" in sys.argv)
    print("   (dry)" if "--dry" in sys.argv else "   written")
