/* 쪽 이동 목록과 장표 크게 보기 창(tools/sl_notes/figkit.py 의 창을 고친 것) */
(function () {
  var sel = document.getElementById('jump');
  if (sel) {
    sel.addEventListener('change', function () { var t = document.getElementById(sel.value); if (t) t.scrollIntoView(); });
    var secs = Array.prototype.slice.call(document.querySelectorAll('.pg'));
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) sel.value = e.target.id; }); }, { rootMargin: '-30% 0px -60% 0px' });
      secs.forEach(function (s) { io.observe(s); });
    }
  }
  var opens = Array.prototype.slice.call(document.querySelectorAll('.slide-open'));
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
    img.src = b.getAttribute('data-full') || t.src; img.alt = t.alt;
    cap.textContent = b.getAttribute('data-cap') || '';
    count.textContent = (idx + 1) + ' / ' + opens.length;
  }
  function open(i) {
    last = opens[i]; show(i);
    if (!dlg.open) { dlg.showModal(); try { history.pushState({ figLightbox: true }, ''); pushed = true; } catch (e) { pushed = false; } }
  }
  dlg.addEventListener('close', function () { if (pushed) { pushed = false; history.back(); } if (last) last.focus({ preventScroll: true }); });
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
    if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
  }, { passive: true });
  opens.forEach(function (b, i) { b.addEventListener('click', function () { open(i); }); });
})();
