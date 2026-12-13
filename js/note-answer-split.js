/* 소문항이 있는 문제의 모범 답안을 소문항마다 나눠 보여 준다.
   문제 본문에서 (1), (2)… 또는 (가), (나)…로 시작하는 문단과, 모범 답안 안에서 같은 표시로 시작하는 문단을
   순서대로 짝지어, 소문항 바로 아래에 "(N) 모범 답안 보기" 상자를 단다. 원래 상자에는 채점 기준만 남긴다.
   문제 본문에 따로 떨어진 표시가 없으면 나눈 상자를 원래 답안 자리에 차례로 놓는다. 일부만 짝이 맞거나
   답안의 표시가 겹치면 그 문제는 건드리지 않는다. 페이지 HTML은 고치지 않는다.
   note-study.js보다 먼저 실행해야 나눈 상자도 "답안 모두 펼치기"와 열림 상태 기억에 들어간다. 쓰는 곳: sl/final. */
(function () {
  'use strict';
  var main = document.getElementById('main-content') || document.body;
  // 표시 바로 뒤가 띄어쓰기이거나 문단 끝일 때만 소문항 시작으로 본다. "(1)의 생존함수"는 참조라서 아니다.
  var MARK = /^\s*\((\d{1,2}|[가-하])\)(?=\s|$)/;
  var TAIL = /^\s*채점 기준/;

  function markOf(node) {
    if (!node || node.tagName !== 'P') return null;
    var m = node.textContent.match(MARK);
    return m ? m[1] : null;
  }

  function split(h3) {
    var details = null, qCands = [];
    for (var n = h3.nextElementSibling; n && !/^H[123]$/.test(n.tagName); n = n.nextElementSibling) {
      if (n.matches('details.answer')) { details = n; break; }
      var k = markOf(n);
      if (k) qCands.push({ key: k, el: n });
    }
    if (!details) return;
    var body = details.querySelector(':scope > .answer-body');
    if (!body) return;

    // 모범 답안을 소문항 단위로 자른다. 같은 표시가 이어지면("(4) (가)", "(4) (나)") 한 소문항이다.
    var pre = [], parts = [], tail = [], cur = null, inTail = false;
    Array.prototype.forEach.call(body.children, function (c) {
      if (!inTail && c.tagName === 'P' && TAIL.test(c.textContent)) inTail = true;
      if (inTail) { tail.push(c); return; }
      var k = markOf(c);
      if (k && !(cur && cur.key === k)) { cur = { key: k, nodes: [c] }; parts.push(cur); return; }
      if (cur) cur.nodes.push(c); else pre.push(c);
    });
    if (parts.length < 2) return;
    var seen = {};
    for (var i = 0; i < parts.length; i++) { if (seen[parts[i].key]) return; seen[parts[i].key] = 1; }

    // 문제 본문에서 답안의 표시 순서와 맞는 문단만 짝으로 쓴다(풀이 단계 이름 (가)~(라) 같은 것은 건너뛴다).
    var anchors = [], j = 0;
    qCands.forEach(function (q) { if (j < parts.length && q.key === parts[j].key) { anchors.push(q.el); j++; } });
    var paired = anchors.length === parts.length;
    if (!paired && anchors.length) return; // 일부만 맞으면 엉뚱하게 붙이지 않는다

    parts.forEach(function (part, i) {
      var d = document.createElement('details');
      d.className = 'answer answer-part';
      d.dataset.answerKey = h3.id + ':' + part.key;
      var sum = document.createElement('summary');
      var span = document.createElement('span');
      span.className = 'answer-label';
      span.textContent = '(' + part.key + ') 모범 답안 보기';
      sum.appendChild(span);
      var box = document.createElement('div');
      box.className = 'answer-body';
      (i === 0 ? pre.concat(part.nodes) : part.nodes).forEach(function (x) { box.appendChild(x); });
      d.appendChild(sum); d.appendChild(box);
      // 짝이 있으면 소문항 끝(다음 소문항 문단 바로 앞)에, 없으면 원래 답안 자리에 차례로 놓는다.
      var before = paired && i + 1 < anchors.length ? anchors[i + 1] : details;
      before.parentNode.insertBefore(d, before);
    });

    if (tail.length) {
      var lab = details.querySelector('summary .answer-label');
      if (lab) lab.textContent = '채점 기준 보기';
      details.classList.add('answer-rubric');
    } else {
      details.parentNode.removeChild(details);
    }
  }

  Array.prototype.forEach.call(main.querySelectorAll('h3[id]'), split);
})();
