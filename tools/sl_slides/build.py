"""Build the slide-and-explanation pages under sl/slides/.

usage: python3.12 tools/sl_slides/build.py [lecture ...]      (no argument: all lectures)

Source: notes/sl/_slides_md/<lecture>.md, blocks that start with `=== <page> | <title>`, Markdown body
with $...$ / $$ math and :::강조 [ts] / :::보충 / :::핵심 boxes. Slide images must already be in
sl/slides/<lecture>/img/sNN.webp. Output: sl/slides/<lecture>/index.html and sl/slides/index.html.
KaTeX is the copy in sl/slides/assets/katex, so node is the only outside program.
"""
import hashlib
import html
import json
import pathlib
import subprocess
import sys

from convert import body_to_html, parse_pages
from lectures import EXAMS, LECTURES, short

ROOT = pathlib.Path(__file__).resolve().parents[2]
SITE = ROOT / "sl" / "slides"
SRC = ROOT / "notes" / "sl" / "_slides_md"
KATEX_JS = SITE / "assets" / "katex" / "katex.min.js"
ACCENT = "#8b1538"
SUBJECT = "subject.html?s=sl"

KATEX_RUN = """const k=require(process.argv[1]);let b='';process.stdin.on('data',d=>b+=d);
process.stdin.on('end',()=>{const o=(t,d,e)=>k.renderToString(t,{displayMode:d,output:'html',throwOnError:e,strict:'ignore'});
process.stdout.write(JSON.stringify(JSON.parse(b).map(([t,d])=>{try{return [o(t,d,true),null]}catch(e){return [o(t,d,false),String(e.message)]}})))});"""


def make_renderer(errors):
    def render(items):
        if not items:
            return []
        r = subprocess.run(["node", "-e", KATEX_RUN, str(KATEX_JS)], input=json.dumps(items),
                           capture_output=True, text=True, check=True)
        out = json.loads(r.stdout)
        errors.extend((items[i][0][:60], e) for i, (_, e) in enumerate(out) if e)
        return [h for h, _ in out]
    return render


def asset(up, name):
    """Address of a shared asset with a content hash, so a changed file is not served from cache."""
    ver = hashlib.sha256((SITE / "assets" / name).read_bytes()).hexdigest()[:10]
    return f"{up}assets/{name}?v={ver}"


def head(title, desc, up):
    hub = up + "../../"
    return f"""<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="{ACCENT}">
<link rel="icon" type="image/svg+xml" href="{hub}assets/favicon.svg">
<link rel="apple-touch-icon" href="{hub}icons/icon-192.png">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="{asset(up, 'katex/katex.min.css')}">
<link rel="stylesheet" href="{asset(up, 'slides.css')}">
<link rel="stylesheet" href="{asset(up, 'tiger.css')}">
</head>"""


def lecture_nav(lec, label):
    keys = list(LECTURES)
    i = keys.index(lec)
    links = [f'<a class="note" href="../../{LECTURES[lec][3]}">{short(lec)} 통합 노트</a>', '<a href="../">강 목록</a>']
    if i > 0:
        links.append(f'<a href="../{keys[i - 1]}/">이전: {short(keys[i - 1])}</a>')
    if i + 1 < len(keys):
        links.append(f'<a href="../{keys[i + 1]}/">다음: {short(keys[i + 1])}</a>')
    return f'<nav class="lec-nav" aria-label="{label}">{"".join(links)}</nav>'


def build_lecture(lec, render_math):
    _, title, desc, _ = LECTURES[lec]
    pages = parse_pages((SRC / f"{lec}.md").read_text(encoding="utf-8"))
    nums = [p for p, _, _ in pages]
    count = image_count(lec)
    assert nums == list(range(1, count + 1)), f"{lec}: pages {nums} do not match {count} images"
    sections, options = [], []
    for n, t, body in pages:
        cap = f"{n}쪽. {t}"
        sections.append(f"""<section class="pg" id="p{n}">
  <div class="slide"><button type="button" class="slide-open" data-full="img/s{n:02d}.webp" data-cap="{html.escape(cap)}" aria-label="{n}쪽 장표 크게 보기">
    <img src="img/s{n:02d}.webp" alt="{n}쪽 장표: {html.escape(t)}" width="1600" height="900" loading="{'eager' if n <= 2 else 'lazy'}"></button>
    <p class="slide-no">{n} / {count}</p></div>
  <article class="exp"><p class="pno">{n}쪽</p><h2>{html.escape(t)}</h2>
{body_to_html(body, render_math)}
  </article>
</section>""")
        options.append(f'<option value="p{n}">{html.escape(cap)}</option>')
    page = f"""{head(f"{title} | 장표와 해설", desc, "../")}
<body>
<header class="top"><a class="home" href="../../../{SUBJECT}" aria-label="통계적학습개론 과목 화면으로">← <span>통계적학습개론</span><span class="home-short">과목</span></a><h1>{html.escape(title)}</h1>
<label class="jump"><span class="sr">쪽 이동</span><select id="jump">{''.join(options)}</select></label></header>
<main>
{lecture_nav(lec, "강 이동")}
<p class="intro">장표마다 해설을 옆에(휴대폰에서는 아래에) 붙였습니다. 장표를 누르면 크게 보입니다. 해설은 장표와 강의 녹음을 기준으로 했고, 강의 자료에 없는 설명은 회색 점선 상자(보충)로 따로 표시했습니다. 녹음 시각은 Alt 전사 기준입니다.</p>
{chr(10).join(sections)}
{lecture_nav(lec, "강 이동(아래)")}
</main>
<footer class="foot">SW AI 융합정보대학원 61기 최경찬 개인 학습용</footer>
<script src="{asset('../', 'slides.js')}"></script>
<script src="{asset('../', 'tiger.js')}" defer></script>
</body></html>
"""
    (SITE / lec / "index.html").write_text(page, encoding="utf-8")
    return len(pages)


def image_count(lec):
    return len(list((SITE / lec / "img").glob("s*.webp")))


def index_line(lec):
    extra = ", 교수님이 시험과 관계없다고 한 강" if lec == "08" else ""
    return f"장표 {image_count(lec)}쪽{extra}"


def build_index():
    groups = []
    for exam, name in EXAMS.items():
        cards = "".join(f'<li><a href="{k}/"><b>{html.escape(t)}</b><span>{index_line(k)}</span></a></li>'
                        for k, (e, t, _, _) in LECTURES.items() if e == exam)
        groups.append(f'<section id="{exam}"><h2>{name}</h2><ul class="lec-list">{cards}</ul></section>')
    title = "통계적학습개론 장표와 해설"
    page = f"""{head(title, "통계적학습개론 강의 장표와 쪽별 해설을 나란히 보는 공부 페이지 모음", "")}
<body class="lec-index">
<header class="top"><a class="home" href="../../{SUBJECT}" aria-label="통계적학습개론 과목 화면으로">← <span>통계적학습개론</span><span class="home-short">과목</span></a><h1>장표와 쪽별 해설</h1></header>
<main>
<nav class="lec-nav" aria-label="통합 노트"><a class="note" href="../midterm/">중간 통합 노트</a><a class="note" href="../final/">기말 통합 노트</a></nav>
{chr(10).join(groups)}
</main>
<footer class="foot">SW AI 융합정보대학원 61기 최경찬 개인 학습용</footer>
<script src="{asset('', 'tiger.js')}" defer></script>
</body></html>
"""
    (SITE / "index.html").write_text(page, encoding="utf-8")


def main(argv):
    errors = []
    render = make_renderer(errors)
    for lec in argv[1:] or LECTURES:
        print(f"[{lec}] pages {build_lecture(lec, render)}")
    build_index()
    for tex, e in errors:
        print("   KaTeX error:", tex, "->", e[:120])
    print(f"KaTeX errors {len(errors)}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
