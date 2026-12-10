"""Insert slide figures into a standalone note page (sl/midterm, sl/final).

Each figure goes right after a top-level body block found by a unique text snippet.
The page gets one CSS block and one lightbox script (idempotent, marked "slide-fig").
"""
import html as H, re, sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from blocks import blocks

CSS = """
/* slide-fig: lecture slide figures and their lightbox */
.slide-fig { margin: 1.25rem 0 1.6rem; }
.slide-fig-grid { display: grid; gap: .5rem; }
.slide-fig-grid.n2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.slide-fig-grid.n3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.slide-fig-open { display: block; width: 100%; padding: 0; margin: 0; border: 1px solid var(--border-strong); border-radius: 8px; background: #fff; overflow: hidden; cursor: zoom-in; }
.slide-fig-open:focus-visible { outline: 3px solid var(--crimson); outline-offset: 2px; }
.slide-fig-open img { display: block; width: 100%; height: auto; }
.slide-fig figcaption { margin-top: .45rem; font-size: .84rem; line-height: 1.55; color: var(--ink-muted); }
.slide-fig figcaption b { color: var(--crimson); font-weight: 700; margin-right: .35rem; }
body.filter-emphasis .study-body > figure.slide-fig { display: none; }
dialog.fig-lightbox { width: 100vw; height: 100dvh; max-width: none; max-height: none; margin: 0; padding: 3.5rem 4.25rem 1.25rem; border: 0; background: #161011; color: #fff; box-sizing: border-box; }
dialog.fig-lightbox[open] { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .6rem; }
dialog.fig-lightbox::backdrop { background: rgba(20, 14, 15, .6); }
dialog.fig-lightbox img { max-width: 100%; max-height: calc(100dvh - 7rem); object-fit: contain; background: #fff; border-radius: 4px; }
dialog.fig-lightbox .fig-lb-cap { margin: 0; max-width: 60rem; font-size: .9rem; line-height: 1.5; text-align: center; color: #F1EAEA; }
dialog.fig-lightbox button { position: absolute; min-width: 48px; min-height: 48px; border: 1px solid rgba(255, 255, 255, .35); border-radius: 999px; background: rgba(0, 0, 0, .55); color: #fff; font-size: 1.6rem; line-height: 1; cursor: pointer; }
dialog.fig-lightbox button:hover { background: rgba(0, 0, 0, .8); }
dialog.fig-lightbox .fig-lb-close { top: .5rem; right: .75rem; }
dialog.fig-lightbox .fig-lb-prev { left: .5rem; top: 50%; transform: translateY(-50%); }
dialog.fig-lightbox .fig-lb-next { right: .5rem; top: 50%; transform: translateY(-50%); }
dialog.fig-lightbox .fig-lb-count { position: absolute; top: 1.1rem; left: 1rem; font-size: .85rem; color: #D9CFCF; }
@media (max-width: 640px) { dialog.fig-lightbox { padding: 3.5rem .5rem 4.75rem; } dialog.fig-lightbox .fig-lb-prev, dialog.fig-lightbox .fig-lb-next { top: auto; bottom: .9rem; transform: none; } dialog.fig-lightbox .fig-lb-prev { left: 25%; } dialog.fig-lightbox .fig-lb-next { right: 25%; } }
@media print { dialog.fig-lightbox { display: none !important; } .slide-fig { break-inside: avoid; } .slide-fig-open { border-color: #999; } }
/* /slide-fig */
"""

JS = """<script>/* slide-fig lightbox */
(function () {
  var opens = Array.prototype.slice.call(document.querySelectorAll('.slide-fig-open'));
  if (!opens.length) return;
  var dlg = document.createElement('dialog');
  dlg.className = 'fig-lightbox';
  dlg.setAttribute('aria-label', '장표 크게 보기');
  dlg.innerHTML = '<span class="fig-lb-count"></span><img alt=""><p class="fig-lb-cap"></p>' +
    '<button type="button" class="fig-lb-close" aria-label="닫기">×</button>' +
    '<button type="button" class="fig-lb-prev" aria-label="이전 장표">‹</button>' +
    '<button type="button" class="fig-lb-next" aria-label="다음 장표">›</button>';
  document.body.appendChild(dlg);
  var img = dlg.querySelector('img'), cap = dlg.querySelector('.fig-lb-cap'), count = dlg.querySelector('.fig-lb-count');
  var idx = 0, pushed = false, last = null;
  function show(i) {
    idx = (i + opens.length) % opens.length;
    var b = opens[idx], t = b.querySelector('img');
    img.src = b.getAttribute('data-full') || t.src;
    img.alt = t.alt;
    cap.textContent = b.getAttribute('data-cap') || '';
    count.textContent = (idx + 1) + ' / ' + opens.length;
  }
  function open(i) {
    last = opens[i];
    show(i);
    if (!dlg.open) {
      dlg.showModal();
      try { history.pushState({ figLightbox: true }, ''); pushed = true; } catch (e) { pushed = false; }
    }
  }
  dlg.addEventListener('close', function () {
    if (pushed) { pushed = false; history.back(); }
    if (last) last.focus({ preventScroll: true });
  });
  window.addEventListener('popstate', function () { if (dlg.open) { pushed = false; dlg.close(); } });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.querySelector('.fig-lb-close').addEventListener('click', function () { dlg.close(); });
  dlg.querySelector('.fig-lb-prev').addEventListener('click', function () { show(idx - 1); });
  dlg.querySelector('.fig-lb-next').addEventListener('click', function () { show(idx + 1); });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
  });
  var x0 = null;
  dlg.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  dlg.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
  }, { passive: true });
  opens.forEach(function (b, i) { b.addEventListener('click', function () { open(i); }); });
})();
</script>
"""

def esc(s):
    return H.escape(s, quote=True)

def figure_html(imgs, caption_b, caption, base="../../assets/images/sl/"):
    """imgs: list of (file, alt, short_label)."""
    n = len(imgs)
    btns = []
    for f, alt, label in imgs:
        cap = f"{label} {caption}".strip() if n > 1 else f"{caption_b} {caption}".strip()
        btns.append(
            f'<button type="button" class="slide-fig-open" data-full="{base}{f}" data-cap="{esc(cap)}" aria-label="{esc(label)} 크게 보기">'
            f'<img src="{base}{f}" alt="{esc(alt)}" width="1600" height="900" loading="lazy" decoding="async"></button>'
        )
    inner = "".join(btns) if n == 1 else f'<div class="slide-fig-grid n{min(n, 3)}">' + "".join(btns) + "</div>"
    return f'\n<figure class="slide-fig">{inner}<figcaption><b>{esc(caption_b)}</b>{esc(caption)}</figcaption></figure>'

def ensure_assets(text):
    if "/* slide-fig:" not in text:
        i = text.find("</style>")
        text = text[:i] + CSS + text[i:]
    if "slide-fig lightbox" not in text:
        i = text.rfind("</body>")
        text = text[:i] + JS + text[i:]
    return text

def apply(path, specs, scope_start, scope_end=None):
    """specs: list of dict(after=snippet, imgs=[(file, alt, label)], cap_b, cap)."""
    text = open(path, encoding="utf-8").read()
    bl = blocks(text)
    s = next(i for i, b in enumerate(bl) if scope_start in b["text"] and b["tag"] in ("header", "h1"))
    e = next((i for i, b in enumerate(bl) if i > s and scope_end and scope_end in b["text"] and b["tag"] in ("header", "h1")), len(bl))
    scope = bl[s:e]
    ins = []
    for sp in specs:
        hits = [b for b in scope if sp["after"] in b["text"]]
        if len(hits) != 1:
            raise SystemExit(f"anchor not unique ({len(hits)}): {sp['after']}")
        b = hits[0]
        files = [f for f, _, _ in sp["imgs"]]
        if any(f in text for f in files):
            print("skip (already in page):", files)
            continue
        ins.append((b["end"], figure_html(sp["imgs"], sp["cap_b"], sp["cap"])))
    for pos, frag in sorted(ins, reverse=True):
        text = text[:pos] + frag + text[pos:]
    text = ensure_assets(text)
    open(path, "w", encoding="utf-8").write(text)
    print(f"inserted {len(ins)} figures into {path}")
