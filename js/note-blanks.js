/* [유도 빈칸] 문항: 문제 수식 속 빈칸을 누르면 그 자리에 답이 나오고, 다시 누르면 가려진다.
   답은 js/sl-final-blanks.js(window.SL_BLANKS, tools/sl_notes/blanks.py가 원고에서 만든 KaTeX HTML)에서 온다.
   빈칸은 KaTeX가 그린 \boxed{a}(.fbox가 든 상자)이거나 \text{(a)}다. 같은 이름의 빈칸은 함께 열고 닫는다.
   예상 문제 모아보기(exam-all-NN-문제-K)는 강의 안 문항(lNN-문제-K)의 답을 쓴다. 쓰는 곳: sl/final. */
(function () {
  'use strict';
  var DATA = window.SL_BLANKS;
  if (!DATA) return;

  function dataKey(id) {
    var m = id.match(/^exam-all-(\d+)-(문제-\d+)$/);
    return m ? 'l' + m[1] + '-' + m[2] : id;
  }

  // 문제 본문(제목 다음부터 첫 모범 답안 상자 앞까지)의 수식에서 빈칸 원소와 이름을 찾는다.
  function findBlanks(h3) {
    var out = [];
    for (var n = h3.nextElementSibling; n && !/^H[123]$/.test(n.tagName); n = n.nextElementSibling) {
      if (n.matches('details.answer')) break;
      Array.prototype.forEach.call(n.querySelectorAll('.katex .fbox'), function (box) {
        var vt = box.closest('.vlist-t');
        var atom = vt && vt.parentElement;
        var pad = atom && atom.querySelector('.boxpad');
        var key = pad && pad.textContent.replace(/\s+/g, '');
        if (key && /^[A-Za-z]$/.test(key)) out.push({ el: atom, key: key });
      });
      Array.prototype.forEach.call(n.querySelectorAll('.katex .mord.text'), function (t) {
        var m = t.textContent.trim().match(/^\(([a-z])\)$/);
        if (m) out.push({ el: t, key: m[1] });
      });
    }
    return out;
  }

  function setup(h3) {
    var answers = DATA[dataKey(h3.id)];
    if (!answers) return;
    var blanks = findBlanks(h3).filter(function (b) { return answers[b.key]; });
    if (!blanks.length) return;
    var groups = {};

    blanks.forEach(function (b) {
      var wrap = document.createElement('span');
      wrap.className = 'bk-tog';
      wrap.setAttribute('role', 'button');
      wrap.tabIndex = 0;
      wrap.setAttribute('aria-pressed', 'false');
      wrap.setAttribute('aria-label', '빈칸 ' + b.key + ' 답 보기');
      b.el.parentNode.insertBefore(wrap, b.el);
      var hole = document.createElement('span');
      hole.className = 'bk-hole';
      hole.appendChild(b.el);
      var ans = document.createElement('span');
      ans.className = 'bk-ans';
      ans.hidden = true;
      ans.innerHTML = answers[b.key];
      wrap.appendChild(hole); wrap.appendChild(ans);
      (groups[b.key] = groups[b.key] || []).push({ wrap: wrap, hole: hole, ans: ans });

      function toggle() {
        var open = wrap.getAttribute('aria-pressed') !== 'true';
        groups[b.key].forEach(function (g) {
          g.wrap.setAttribute('aria-pressed', String(open));
          g.wrap.setAttribute('aria-label', '빈칸 ' + b.key + (open ? ' 답 가리기' : ' 답 보기'));
          g.wrap.classList.toggle('is-open', open);
          g.hole.hidden = open;
          g.ans.hidden = !open;
        });
      }
      wrap.addEventListener('click', toggle);
      wrap.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      });
    });

    var first = blanks[0].el.closest('.math-display, .katex-display, p') || blanks[0].el;
    var anchor = first.closest('.math-display') || first;
    var hint = document.createElement('p');
    hint.className = 'bk-hint';
    hint.textContent = '빈칸을 누르면 답이 보이고, 다시 누르면 가려져요.';
    anchor.parentNode.insertBefore(hint, anchor);
  }

  Array.prototype.forEach.call(document.querySelectorAll('h3[id]'), function (h3) {
    if (h3.textContent.indexOf('빈칸') >= 0) setup(h3);
  });
})();
