/* 호랑이 선배 질문 창: floating launcher, Channel Talk style panel, streamed answers.
   This site has no server: questions go to the Vercel project sl-slide-study, which holds the keys and the
   slide text (built by tools/sl_slides/ctx.py). See tools/sl_slides/README.md */
(function () {
  'use strict';
  if (window.__tiger) return;
  window.__tiger = true;

  var TIGER = '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
    '<circle cx="15" cy="17" r="9" fill="#F28C28"/><circle cx="49" cy="17" r="9" fill="#F28C28"/>' +
    '<circle cx="15" cy="17" r="4.6" fill="#FBE3C8"/><circle cx="49" cy="17" r="4.6" fill="#FBE3C8"/>' +
    '<ellipse cx="32" cy="35" rx="24" ry="22" fill="#F28C28"/>' +
    '<g stroke="#2B1B17" stroke-width="3" stroke-linecap="round" fill="none">' +
    '<path d="M32 14v7M25.5 15.5l2 5.5M38.5 15.5l-2 5.5M9 31h6.5M10 38.5h5.5M48.5 31H55M48.5 38.5H54"/></g>' +
    '<ellipse cx="32" cy="44" rx="11.5" ry="8.5" fill="#FFF8EF"/>' +
    '<circle cx="24" cy="32" r="2.7" fill="#2B1B17"/><circle cx="40" cy="32" r="2.7" fill="#2B1B17"/>' +
    '<path d="M28.6 38.6h6.8L32 42.2z" fill="#2B1B17"/>' +
    '<path d="M32 42.2v2.2M32 44.4c-1.6 2.2-4 2.4-5.6 1M32 44.4c1.6 2.2 4 2.4 5.6 1" stroke="#2B1B17" stroke-width="1.8" stroke-linecap="round" fill="none"/>' +
    '</svg>';
  var ICON_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  var ICON_NEW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4.5h-4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
  var ICON_BIG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
  var ICON_SMALL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10h-6V4M4 14h6v6M14 10l7-7M10 14l-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
  var ICON_SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';

  var API = 'https://sl-slide-study.vercel.app/api/ask';
  var root = (document.currentScript && document.currentScript.src) ? new URL('../', document.currentScript.src).href : '/';
  var lecMatch = location.pathname.match(/\/(0\d(?:-\d)?)\/?(?:index\.html)?$/);
  var LEC = lecMatch ? lecMatch[1] : null;
  // Another page (the final note, sl/final/) can define window.tigerView() -> { label, section }
  // before this script runs; the answer then starts from that note section (final.json on the server).
  var VIEW = typeof window.tigerView === 'function' ? window.tigerView : null;
  function view() { try { var v = VIEW && VIEW(); return v && v.label ? v : null; } catch (e) { return null; } }
  var MAX_Q = 1200, MAX_HIST = 8, CUT = '(답이 중간에 끊겼어요.';
  var history = [], busy = false, katexReady = null;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function lecLabel(l) { return l === '03-1' ? '03강 1부' : l === '03-2' ? '03강 2부' : l + '강'; }
  // The slide whose box crosses 35% of the viewport height, read fresh each time (the jump select lags).
  function currentPage() {
    var secs = document.querySelectorAll('.pg'), y = window.innerHeight * 0.35, best = null;
    for (var i = 0; i < secs.length; i++) {
      var r = secs[i].getBoundingClientRect();
      if (r.top <= y) best = secs[i]; else break;
    }
    var m = best && best.id.match(/^p(\d+)$/);
    return m ? Number(m[1]) : (secs.length ? 1 : null);
  }

  /* ---------- DOM ---------- */
  var wrap = el('div', 'tg');
  var launch = el('button', 'tg-launch', TIGER);
  launch.type = 'button';
  launch.setAttribute('aria-label', '호랑이 선배에게 질문하기');
  launch.setAttribute('aria-expanded', 'false');
  launch.setAttribute('aria-controls', 'tg-panel');
  if (!document.querySelector('link[href*="tiger.css"]')) {
    var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = root + 'assets/tiger.css'; document.head.appendChild(css);
  }
  var hint = el('div', 'tg-hint', VIEW ? '읽다가 막히면 물어봐요' : LEC ? '헷갈리는 장표 있으면 물어봐요' : '장표 내용, 선배한테 물어봐요');
  hint.hidden = true;

  var panel = el('section', 'tg-panel tg-shut');
  panel.id = 'tg-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', '호랑이 선배 질문 창');
  panel.innerHTML =
    '<header class="tg-head"><span class="tg-ava">' + TIGER + '</span>' +
    '<div class="tg-who"><b>호랑이 선배</b><span>통계적학습개론, 보통 몇 초 안에 답해요</span></div>' +
    '<button type="button" class="tg-icon tg-new" aria-label="새 대화">' + ICON_NEW + '</button>' +
    '<button type="button" class="tg-icon tg-big-btn" aria-label="크게 보기" aria-pressed="false">' + ICON_BIG + '</button>' +
    '<button type="button" class="tg-icon tg-close" aria-label="닫기">' + ICON_X + '</button></header>' +
    '<div class="tg-ctx" aria-live="polite"></div>' +
    '<div class="tg-log" role="log" aria-live="polite"></div>' +
    '<form class="tg-form"><label class="tg-sr" for="tg-q">질문</label>' +
    '<textarea id="tg-q" class="tg-input" rows="1" maxlength="' + MAX_Q + '" placeholder="궁금한 걸 적어 주세요"></textarea>' +
    '<button type="submit" class="tg-send" aria-label="보내기" disabled>' + ICON_SEND + '</button></form>' +
    '<p class="tg-foot">AI 답이라 틀릴 수 있어요. 장표와 해설로 한 번 더 확인해 주세요.</p>';
  wrap.appendChild(hint); wrap.appendChild(launch); wrap.appendChild(panel);
  document.body.appendChild(wrap);

  var log = panel.querySelector('.tg-log'), ctxBar = panel.querySelector('.tg-ctx');
  var form = panel.querySelector('.tg-form'), input = panel.querySelector('.tg-input'), send = panel.querySelector('.tg-send');

  /* ---------- context bar ---------- */
  function updateCtx() {
    if (VIEW) { var v = view(); ctxBar.textContent = v ? v.label + ' 읽는 중이에요' : '읽고 있는 부분을 보고 답해요'; return; }
    if (!LEC) { ctxBar.textContent = '강과 쪽을 적어 주면 그 장표를 보고 답해요'; return; }
    var p = currentPage();
    ctxBar.textContent = lecLabel(LEC) + (p ? ' ' + p + '쪽' : '') + ' 보는 중이에요';
  }
  var ctxTimer = null;
  window.addEventListener('scroll', function () {
    if (panel.hidden || ctxTimer) return;
    ctxTimer = setTimeout(function () { ctxTimer = null; updateCtx(); }, 250);
  }, { passive: true });

  /* ---------- markdown + math ---------- */
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function inline(s) {
    return s.replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  }
  function md(src) {
    var math = [];
    var s = src.replace(/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]/g, function (m) { math.push(m); return '\u0000M' + (math.length - 1) + '\u0000'; })
      .replace(/\$[^$\n]+?\$|\\\([^\n]+?\\\)/g, function (m) { math.push(m); return '\u0000M' + (math.length - 1) + '\u0000'; });
    s = esc(s);
    var out = [], list = null, para = [];
    function flushPara() { if (para.length) { out.push('<p>' + inline(para.join('<br>')) + '</p>'); para = []; } }
    function flushList() { if (list) { out.push('<' + list.tag + '>' + list.items.map(function (i) { return '<li>' + inline(i) + '</li>'; }).join('') + '</' + list.tag + '>'); list = null; } }
    s.split('\n').forEach(function (line) {
      var t = line.trim(), m;
      if (!t) { flushPara(); flushList(); return; }
      if ((m = t.match(/^#{1,4}\s+(.*)$/))) { flushPara(); flushList(); out.push('<h4>' + inline(m[1]) + '</h4>'); return; }
      if ((m = t.match(/^[-*]\s+(.*)$/)) || (m = t.match(/^\d+[.)]\s+(.*)$/))) {
        var tag = /^\d/.test(t) ? 'ol' : 'ul';
        flushPara();
        if (list && list.tag !== tag) flushList();
        if (!list) list = { tag: tag, items: [] };
        list.items.push(m[1]); return;
      }
      if (list && /^\s{2,}/.test(line)) { list.items[list.items.length - 1] += '<br>' + t; return; }
      flushList(); para.push(t);
    });
    flushPara(); flushList();
    return out.join('').replace(/\u0000M(\d+)\u0000/g, function (_, i) { var m = math[Number(i)]; return m == null ? '' : esc(m); });
  }
  function loadKatex() {
    if (katexReady) return katexReady;
    katexReady = new Promise(function (resolve) {
      var a = document.createElement('script');
      a.src = root + 'assets/katex/katex.min.js';
      a.onload = function () {
        var b = document.createElement('script');
        b.src = root + 'assets/katex/auto-render.min.js';
        b.onload = function () { resolve(true); };
        b.onerror = function () { resolve(false); };
        document.head.appendChild(b);
      };
      a.onerror = function () { resolve(false); };
      document.head.appendChild(a);
    });
    if (!document.querySelector('link[href*="katex.min.css"]')) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = root + 'assets/katex/katex.min.css'; document.head.appendChild(l);
    }
    return katexReady;
  }
  function renderMath(node) {
    if (!window.renderMathInElement) return;
    try {
      window.renderMathInElement(node, {
        delimiters: [{ left: '$$', right: '$$', display: true }, { left: '\\[', right: '\\]', display: true },
          { left: '$', right: '$', display: false }, { left: '\\(', right: '\\)', display: false }],
        throwOnError: false
      });
    } catch (e) { /* leave raw text */ }
  }

  /* ---------- messages ---------- */
  function atBottom() { return log.scrollHeight - log.scrollTop - log.clientHeight < 80; }
  function scrollDown(force) { if (force || atBottom()) log.scrollTop = log.scrollHeight; }
  function botRow() {
    var row = el('div', 'tg-row');
    row.appendChild(el('span', 'tg-mini', TIGER));
    var bub = el('div', 'tg-bub');
    row.appendChild(bub);
    log.appendChild(row);
    return bub;
  }
  function meRow(text) {
    var row = el('div', 'tg-row me');
    var bub = el('div', 'tg-bub');
    bub.textContent = text;
    row.appendChild(bub);
    log.appendChild(row);
  }
  function chips() {
    var box = el('div', 'tg-chips');
    var list = VIEW ? ['이 부분 쉽게 설명해 주세요', '이 문제 어떻게 풀어요?', '시험에 어떻게 나올까요?']
      : LEC ? ['이 장표 쉽게 설명해 주세요', '이 수식 한 줄씩 풀어 주세요', '시험에 어떻게 나올까요?']
      : ['6강 5쪽 쉽게 설명해 주세요', '기말 범위에서 빠진 게 뭐예요?', '7강에서 꼭 알아야 할 것은?'];
    list.forEach(function (q) {
      var b = el('button', 'tg-chip'); b.type = 'button'; b.textContent = q;
      b.addEventListener('click', function () { ask(q); });
      box.appendChild(b);
    });
    log.appendChild(box);
  }
  function welcome() {
    log.innerHTML = '';
    botRow().innerHTML = md(VIEW
      ? '안녕하세요, 호랑이 선배예요. 지금 읽고 있는 부분을 보고 답할게요. 장표가 궁금하면 **7강 15쪽**처럼 적어 주세요.'
      : LEC
      ? '안녕하세요, 호랑이 선배예요. 지금 보고 있는 장표에서 헷갈리는 걸 물어보세요. 다른 장표가 궁금하면 **7강 15쪽**처럼 적어 주면 그 장표를 보고 답할게요.'
      : '안녕하세요, 호랑이 선배예요. 통계적학습개론에서 궁금한 걸 물어보세요. **6강 5쪽**처럼 강과 쪽을 적어 주면 그 장표를 보고 답할게요.');
    chips();
  }

  function ask(q) {
    q = (q || '').trim();
    if (!q || busy) return;
    if (q.length > MAX_Q) q = q.slice(0, MAX_Q);
    var c = log.querySelector('.tg-chips'); if (c) c.remove();
    meRow(q);
    input.value = ''; autosize(); syncSend();
    var bub = botRow();
    bub.innerHTML = '<span class="tg-dots" aria-label="답을 쓰는 중"><i></i><i></i><i></i></span>';
    scrollDown(true);
    busy = true; syncSend();
    loadKatex();
    var v = view();
    var body = { question: q, history: history.slice(-MAX_HIST), lec: LEC, page: LEC ? currentPage() : null, section: v ? v.section : null };
    var text = '', refTag = '', note = '', pending = null;
    function paint(final) {
      pending = null;
      var follow = atBottom();
      try { bub.innerHTML = refTag + md(text) + note; } catch (e) { bub.textContent = text; }
      if (final || window.renderMathInElement) renderMath(bub);
      if (follow) scrollDown(true);
    }
    fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (res) {
        var ref = res.headers.get('x-tiger-ref');
        if (ref) {
          var m = ref.match(/^(0\d(?:-\d)?)(?::(\d+))?$/);
          if (m) refTag = '<span class="tg-ref">' + lecLabel(m[1]) + (m[2] ? ' ' + m[2] + '쪽' : '') + ' 기준</span>';
        }
        if (res.headers.get('x-tiger-model') === 'grok') note = '<p class="tg-note">KU LLM이 답하지 못해 Grok이 대신 답했어요.</p>';
        if (!res.ok) return res.json().catch(function () { return {}; }).then(function (j) { throw new Error(j.error || '지금은 답을 못 받았어요. 잠시 뒤 다시 물어봐 주세요.'); });
        var reader = res.body.getReader(), dec = new TextDecoder();
        function pump() {
          return reader.read().then(function (r) {
            if (r.done) return;
            text += dec.decode(r.value, { stream: true });
            if (!pending) pending = setTimeout(function () { paint(false); }, 120);
            return pump();
          });
        }
        return pump();
      })
      .then(function () {
        if (pending) clearTimeout(pending);
        return loadKatex().then(function () { paint(true); });
      })
      .then(function () {
        if (!text || text.indexOf(CUT) >= 0) return; // cut-off answers stay out of the history
        history.push({ role: 'user', content: q });
        history.push({ role: 'assistant', content: text.slice(0, 4000) });
        history = history.slice(-MAX_HIST);
      })
      .catch(function (err) {
        if (pending) clearTimeout(pending);
        var msg = (err && err.message && !/fetch|network|Load failed/i.test(err.message)) ? err.message : '연결이 끊겼어요. 인터넷 연결을 확인하고 다시 물어봐 주세요.';
        try { bub.innerHTML = (text ? md(text) : '') + '<p class="tg-err">' + esc(msg) + '</p>'; renderMath(bub); }
        catch (e) { bub.textContent = msg; }
      })
      .then(function () {
        busy = false; syncSend(); scrollDown(false);
        if (panel.contains(document.activeElement) && !isMobile()) input.focus({ preventScroll: true });
      });
  }

  /* ---------- open / close ---------- */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function isMobile() { return window.matchMedia && window.matchMedia('(max-width: 560px)').matches; }
  // Phone: full-screen modal. Background is inert and the panel follows the visual viewport so the
  // iOS keyboard does not cover the input.
  var inerted = [];
  function fitViewport() {
    var vv = window.visualViewport;
    if (!vv || !isMobile() || panel.hidden) { panel.style.height = ''; panel.style.top = ''; return; }
    panel.style.top = vv.offsetTop + 'px';
    panel.style.height = vv.height + 'px';
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', fitViewport);
    window.visualViewport.addEventListener('scroll', fitViewport);
  }
  function setModal(on) {
    if (on) {
      panel.setAttribute('aria-modal', 'true');
      Array.prototype.forEach.call(document.body.children, function (n) {
        if (n !== wrap && !n.inert && n.tagName !== 'SCRIPT') { n.inert = true; inerted.push(n); }
      });
    } else {
      panel.removeAttribute('aria-modal');
      inerted.forEach(function (n) { n.inert = false; });
      inerted = [];
    }
  }
  function openPanel() {
    hideHint();
    updateCtx();
    if (!log.childNodes.length) welcome();
    panel.hidden = false;
    launch.hidden = true;
    launch.setAttribute('aria-expanded', 'true');
    if (isMobile()) { document.documentElement.classList.add('tg-lock'); setModal(true); fitViewport(); }
    input.focus({ preventScroll: true }); // synchronous, inside the click, so iOS opens the keyboard
    requestAnimationFrame(function () { requestAnimationFrame(function () { panel.classList.remove('tg-shut'); }); });
    loadKatex();
  }
  function closePanel() {
    if (panel.hidden) return;
    panel.classList.add('tg-shut');
    document.documentElement.classList.remove('tg-lock');
    setModal(false);
    setTimeout(function () {
      panel.hidden = true;
      panel.style.height = ''; panel.style.top = '';
      launch.hidden = false;
      launch.setAttribute('aria-expanded', 'false');
      launch.focus({ preventScroll: true });
    }, reduce ? 0 : 200);
  }
  launch.addEventListener('click', openPanel);
  hint.addEventListener('click', openPanel);
  panel.querySelector('.tg-close').addEventListener('click', closePanel);
  /* ---------- big mode: cover the explanation column ---------- */
  var bigBtn = panel.querySelector('.tg-big-btn');
  function setBig(on) {
    panel.classList.toggle('tg-big', on);
    bigBtn.innerHTML = on ? ICON_SMALL : ICON_BIG;
    bigBtn.setAttribute('aria-label', on ? '작게 보기' : '크게 보기');
    bigBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    try { sessionStorage.setItem('tg-big', on ? '1' : ''); } catch (e) { /* storage blocked */ }
  }
  try { if (sessionStorage.getItem('tg-big') === '1') setBig(true); } catch (e) { /* storage blocked */ }
  bigBtn.addEventListener('click', function () { setBig(!panel.classList.contains('tg-big')); input.focus({ preventScroll: true }); });
  panel.querySelector('.tg-new').addEventListener('click', function () { if (busy) return; history = []; welcome(); input.focus(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || panel.hidden || e.isComposing || e.keyCode === 229) return;
    if (document.querySelector('dialog[open]')) return; // the slide lightbox handles its own Escape
    e.preventDefault(); closePanel();
  });

  /* ---------- input ---------- */
  function autosize() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight + 2, 136) + 'px'; }
  function syncSend() { send.disabled = busy || !input.value.trim(); }
  input.addEventListener('input', function () { autosize(); syncSend(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); ask(input.value); }
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });

  /* ---------- first-visit hint ---------- */
  var hintTimer = null;
  function hideHint() { clearTimeout(hintTimer); hint.classList.remove('on'); setTimeout(function () { hint.hidden = true; }, 260); }
  try {
    if (!sessionStorage.getItem('tg-hint')) {
      sessionStorage.setItem('tg-hint', '1');
      setTimeout(function () {
        if (!panel.hidden) return;
        hint.hidden = false;
        requestAnimationFrame(function () { hint.classList.add('on'); });
        hintTimer = setTimeout(hideHint, 6000);
      }, 1500);
    }
  } catch (e) { /* storage blocked: skip the hint */ }
})();
