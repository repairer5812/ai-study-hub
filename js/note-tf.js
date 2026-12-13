/* 예상 문제 모아보기의 [참·거짓] 문항: 문장마다 참, 거짓 단추를 붙이고, 고르면 그 문장의 답과 해설을 보여 준다.
   페이지 HTML은 고치지 않는다. 문항은 h3(제목에 [참·거짓]) 뒤의 첫 <ol>(문장)과 details.answer 안의 <ol>(같은 순서의 답,
   각 항목이 <strong>참.</strong> 또는 <strong>거짓.</strong>으로 시작)이다. 쓰는 곳: sl/final (exam-all-body, 모의고사 mock-문제-N). */
(function () {
  'use strict';
  var heads = document.querySelectorAll('#exam-all-body h3, h3[id^="mock-문제-"]');
  if (!heads.length) return;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function verdictOf(li) {
    var s = li.querySelector('strong');
    var m = s && s.textContent.trim().match(/^(참|거짓)/);
    return m ? m[1] : null;
  }

  function setup(h3) {
    var ol = null, details = null;
    for (var n = h3.nextElementSibling; n && !/^H[123]$/.test(n.tagName); n = n.nextElementSibling) {
      if (!ol && n.tagName === 'OL') ol = n;
      if (!details && n.matches('details.answer')) details = n;
    }
    var answers = details && details.querySelector('.answer-body > ol');
    if (!ol || !answers) return;
    var items = ol.children, keys = answers.children;
    if (items.length !== keys.length) return;
    for (var i = 0; i < keys.length; i++) if (!verdictOf(keys[i])) return;

    var done = 0, right = 0;
    var bar = el('div', 'tf-bar'); bar.hidden = true;
    var score = el('span', 'tf-score');
    score.setAttribute('aria-live', 'polite');
    var reset = el('button', 'tf-reset', '다시 풀기'); reset.type = 'button';
    bar.appendChild(score); bar.appendChild(reset);
    ol.parentNode.insertBefore(bar, ol.nextSibling);
    ol.classList.add('tf-list');

    function paintScore() {
      bar.hidden = done === 0;
      score.textContent = items.length + '문장 중 ' + done + '개 고름, ' + right + '개 맞음';
    }

    Array.prototype.forEach.call(items, function (li, i) {
      var answer = verdictOf(keys[i]);
      var pick = el('div', 'tf-pick');
      pick.setAttribute('role', 'group');
      pick.setAttribute('aria-label', (i + 1) + '번 문장 참, 거짓 고르기');
      var out = el('div', 'tf-out'); out.hidden = true;
      ['참', '거짓'].forEach(function (v) {
        var b = el('button', 'tf-btn', v); b.type = 'button'; b.dataset.v = v;
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          if (pick.dataset.chosen) return;
          var ok = v === answer;
          pick.dataset.chosen = v;
          done++; if (ok) right++;
          Array.prototype.forEach.call(pick.children, function (x) {
            x.disabled = true;
            if (x === b) x.setAttribute('aria-pressed', 'true');
            if (x.dataset.v === answer) x.classList.add('tf-right');
            else if (x === b) x.classList.add('tf-wrong');
          });
          out.className = 'tf-out ' + (ok ? 'is-ok' : 'is-no');
          out.innerHTML = '';
          out.appendChild(el('p', 'tf-verdict', (ok ? '맞았어요. ' : '틀렸어요. ') + '답은 ' + answer + '이에요.'));
          var body = el('div', 'tf-why');
          body.innerHTML = keys[i].innerHTML;
          out.appendChild(body);
          out.hidden = false;
          paintScore();
        });
        pick.appendChild(b);
      });
      li.appendChild(pick);
      li.appendChild(out);
    });

    reset.addEventListener('click', function () {
      done = 0; right = 0;
      Array.prototype.forEach.call(ol.querySelectorAll('.tf-pick'), function (p) {
        delete p.dataset.chosen;
        Array.prototype.forEach.call(p.children, function (x) {
          x.disabled = false; x.classList.remove('tf-right', 'tf-wrong'); x.setAttribute('aria-pressed', 'false');
        });
      });
      Array.prototype.forEach.call(ol.querySelectorAll('.tf-out'), function (o) { o.hidden = true; o.innerHTML = ''; });
      paintScore();
      var first = ol.querySelector('.tf-btn'); if (first) first.focus();
    });
  }

  Array.prototype.forEach.call(heads, function (h3) {
    if (h3.textContent.indexOf('[참·거짓]') >= 0) setup(h3);
  });
})();
