/* Study-note state persistence, per-question completion toggles, and coordinator. */
(function (root) {
  'use strict';

  function getMod(globalName, cjsPath) {
    if (root[globalName]) return root[globalName];
    if (typeof require === 'function') return require(cjsPath);
    throw new Error(globalName + ' is required');
  }

  function assignAnswerKeys(allDetails) {
    allDetails.forEach((det, idx) => {
      if (det.dataset.answerKey) return; // 이미 붙은 열쇠(예: note-answer-split.js의 소문항 상자)는 그대로 둔다
      let key = '';
      for (let c = det.previousElementSibling; c; c = c.previousElementSibling) {
        if ((c.tagName === 'H3' || c.tagName === 'H2') && c.id) { key = c.id; break; }
      }
      det.dataset.answerKey = key || ('ans-' + idx);
    });
  }

  function setDoneVisual(h3, btn, done) {
    btn.setAttribute('aria-pressed', String(done));
    btn.textContent = done ? '✓ 완료' : '완료 체크';
    if (h3) h3.classList.toggle('is-done', done);
  }

  async function copyShareUrl(url, onOk) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        onOk();
        return;
      }
    } catch (_err) {}
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); onOk(); } finally { document.body.removeChild(ta); }
  }

  function initNoteStudy(opts) {
    const core = getMod('NoteStudyCore', './note-study-core.js');
    const nav = getMod('NoteStudyNav', './note-study-nav.js').createNavController(Object.assign({
      storageKey: 'note-study-state:v1', tabKey: 'note-study-tab', examBankId: 'exam-all-body', examBankHash: 'exam-all', defaultMobileTitle: '학습 노트',
    }, opts || {}), core);
    const cfg = Object.assign({
      storageKey: 'note-study-state:v1', tabKey: 'note-study-tab', examBankId: 'exam-all-body', examBankHash: 'exam-all',
    }, opts || {});

    const $ = (id) => document.getElementById(id);
    const examBankBody = $(cfg.examBankId), toggleAnswersBtn = $('toggleAnswersBtn'), toggleExamBankBtn = $('toggleExamBankAnswersBtn');
    const filterBtn = $('filterEmphasisBtn'), printBtn = $('printBtn'), copyExamBtn = $('copyExamBankLinkBtn');
    const copyExamStatus = $('copyExamBankStatus'), progressEl = $('examBankProgress'), resumeExamBtn = $('resumeExamBankBtn'), resetChecksBtn = $('resetExamChecksBtn');

    function loadState() {
      try { return core.parseStoredState(localStorage.getItem(cfg.storageKey)); } catch (_err) { return null; }
    }
    const navEntries = performance.getEntriesByType ? performance.getEntriesByType('navigation') : [];
    const navType = (navEntries && navEntries[0] && navEntries[0].type) || 'navigate';
    let wasTabActive = false;
    try { wasTabActive = sessionStorage.getItem(cfg.tabKey) === '1'; sessionStorage.setItem(cfg.tabKey, '1'); } catch (_err) {}
    const isSameTabReturn = wasTabActive || navType === 'reload' || navType === 'back_forward';
    const initialSaved = loadState();

    const allDetails = Array.from(document.querySelectorAll('details.answer'));
    assignAnswerKeys(allDetails);
    const bankDetails = examBankBody ? Array.from(examBankBody.querySelectorAll('details.answer')) : [];
    const qButtons = new Map();
    const checkedSet = new Set(initialSaved ? initialSaved.checkedQuestions : []);
    let canPersist = false, saveTimer = null, copyTimer = null;

    function saveStateNow() {
      if (!canPersist) return;
      const anchor = nav.pickActiveTarget(nav.anchorTargets);
      if (!anchor || !anchor.id) return;
      const state = {
        anchorId: anchor.id, offsetTop: Math.round(anchor.getBoundingClientRect().top), scrollY: Math.round(window.scrollY),
        label: nav.getSectionContext(anchor).label, openAnswers: allDetails.filter((d) => d.open).map((d) => d.dataset.answerKey),
        checkedQuestions: Array.from(checkedSet), updatedAt: Date.now(),
      };
      try { localStorage.setItem(cfg.storageKey, JSON.stringify(state)); } catch (_err) {}
    }
    const saveStateDebounced = () => { clearTimeout(saveTimer); saveTimer = setTimeout(saveStateNow, 180); };
    const showStatus = (msg) => {
      if (!copyExamStatus) return;
      copyExamStatus.textContent = msg;
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { copyExamStatus.textContent = ''; }, 2500);
    };
    const syncProgressUi = () => {
      if (progressEl) progressEl.textContent = '풀이 체크 ' + checkedSet.size + ' / ' + qButtons.size;
      if (resetChecksBtn) resetChecksBtn.hidden = checkedSet.size === 0;
    };
    const syncExamBankToggleUi = () => {
      if (!toggleExamBankBtn || !bankDetails.length) return;
      const allOpen = bankDetails.every((d) => d.open);
      toggleExamBankBtn.setAttribute('aria-pressed', String(allOpen));
      toggleExamBankBtn.textContent = allOpen ? '모아보기 답안 모두 접기' : '모아보기 답안 모두 펼치기';
    };

    if (examBankBody) {
      Array.from(examBankBody.querySelectorAll('h3[id]')).forEach((h3) => {
        nav.readRawHeading(h3);
        h3.classList.add('q-heading');
        const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'q-done-btn'; btn.dataset.qId = h3.id;
        setDoneVisual(h3, btn, checkedSet.has(h3.id));
        btn.addEventListener('click', () => {
          const next = !checkedSet.has(h3.id);
          if (next) checkedSet.add(h3.id); else checkedSet.delete(h3.id);
          setDoneVisual(h3, btn, next); syncProgressUi(); canPersist = true; saveStateNow();
        });
        h3.appendChild(btn);
        qButtons.set(h3.id, btn);
      });
    }
    if (initialSaved && initialSaved.openAnswers.length) {
      const openSet = new Set(initialSaved.openAnswers);
      allDetails.forEach((d) => { if (openSet.has(d.dataset.answerKey)) d.open = true; });
    }
    syncProgressUi();
    syncExamBankToggleUi();

    let scrollRaf = 0, lastHiddenAt = 0;
    window.addEventListener('scroll', () => {
      nav.updateProgress();
      if (!scrollRaf) scrollRaf = requestAnimationFrame(() => { scrollRaf = 0; nav.syncActiveLocation(); });
      saveStateDebounced();
    }, { passive: true });
    window.addEventListener('resize', () => nav.syncActiveLocation(), { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') { lastHiddenAt = Date.now(); saveStateNow(); return; }
      if (lastHiddenAt && Date.now() - lastHiddenAt >= 1500) nav.pulseElement(nav.pickActiveTarget(nav.anchorTargets));
      nav.syncActiveLocation();
    });
    window.addEventListener('pagehide', saveStateNow);
    window.addEventListener('beforeunload', saveStateNow);
    window.addEventListener('hashchange', () => { canPersist = true; requestAnimationFrame(() => { nav.syncActiveLocation(); saveStateNow(); }); });

    allDetails.forEach((d) => d.addEventListener('toggle', () => { canPersist = true; syncExamBankToggleUi(); saveStateDebounced(); }));
    if (toggleAnswersBtn) {
      toggleAnswersBtn.addEventListener('click', () => {
        const openNow = toggleAnswersBtn.getAttribute('aria-pressed') !== 'true';
        allDetails.forEach((d) => { d.open = openNow; });
        toggleAnswersBtn.setAttribute('aria-pressed', String(openNow));
        toggleAnswersBtn.textContent = openNow ? '모든 답안 접기' : '모든 답안 펼치기';
        syncExamBankToggleUi(); canPersist = true; saveStateNow();
      });
    }
    if (toggleExamBankBtn) {
      toggleExamBankBtn.addEventListener('click', () => {
        const openNow = toggleExamBankBtn.getAttribute('aria-pressed') !== 'true';
        bankDetails.forEach((d) => { d.open = openNow; });
        syncExamBankToggleUi(); canPersist = true; saveStateNow();
      });
    }
    if (resetChecksBtn) {
      resetChecksBtn.addEventListener('click', () => {
        checkedSet.clear();
        qButtons.forEach((btn, qid) => setDoneVisual($(qid), btn, false));
        syncProgressUi(); canPersist = true; saveStateNow(); showStatus('풀이 체크를 초기화했습니다');
      });
    }
    if (resumeExamBtn && initialSaved && initialSaved.anchorId.indexOf('exam-all-') === 0) {
      resumeExamBtn.hidden = false;
      resumeExamBtn.textContent = '마지막 보던 문제로 이동 (' + initialSaved.label.replace(/^예상\s*문제\s*/, '') + ')';
      resumeExamBtn.addEventListener('click', () => {
        const t = $(initialSaved.anchorId);
        if (t) { t.scrollIntoView({ behavior: 'instant', block: 'start' }); nav.pulseElement(t); canPersist = true; nav.syncActiveLocation(); saveStateNow(); }
      });
    }
    if (filterBtn) {
      filterBtn.addEventListener('click', () => {
        const active = document.body.classList.toggle('filter-emphasis');
        filterBtn.setAttribute('aria-pressed', String(active));
        filterBtn.textContent = active ? '전체 본문 다시 보기' : '강조·Q&A만 모아보기';
      });
    }
    if (printBtn) {
      window.addEventListener('beforeprint', () => allDetails.forEach((d) => { if (!d.open) { d.dataset.wasClosed = '1'; d.open = true; } }));
      window.addEventListener('afterprint', () => allDetails.forEach((d) => { if (d.dataset.wasClosed === '1') { d.open = false; delete d.dataset.wasClosed; } }));
      printBtn.addEventListener('click', () => window.print());
    }
    if (copyExamBtn) {
      copyExamBtn.addEventListener('click', () => {
        const base = (window.location.origin && window.location.origin !== 'null') ? (window.location.origin + window.location.pathname) : window.location.href.split('#')[0];
        copyShareUrl(base + '#' + cfg.examBankHash, () => showStatus('링크가 복사되었습니다'));
      });
    }

    root.__userScrolled = false;
    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((evt) => {
      window.addEventListener(evt, () => { root.__userScrolled = true; canPersist = true; }, { once: true, passive: true });
    });
    const jumpAndSave = (fn) => () => { fn(); canPersist = true; nav.syncActiveLocation(); saveStateNow(); };
    root.__realignInitialHash = function (source) {
      if (root.__userScrolled) { canPersist = true; return; }
      const rawHash = location.hash ? decodeURIComponent(location.hash.slice(1)) : '';
      const plan = core.decideInitialRestore(rawHash, initialSaved, isSameTabReturn);
      requestAnimationFrame(() => {
        if (root.__userScrolled) { canPersist = true; return; }
        if (plan.mode === 'restore') {
          if (nav.scrollToAnchorOffset(plan.targetId, plan.offsetTop)) nav.pulseElement($(plan.targetId));
          if (plan.toastAction === 'top') nav.showToast('마지막 보던 위치로 복원 · ' + initialSaved.label, '맨 위로', jumpAndSave(() => window.scrollTo({ top: 0, behavior: 'instant' })));
          else if (plan.toastAction === 'hash') nav.showToast('마지막 보던 위치로 복원 · ' + initialSaved.label, '처음 위치로', jumpAndSave(() => { const h = $(rawHash); if (h) h.scrollIntoView({ behavior: 'instant', block: 'start' }); }));
        } else if (plan.mode === 'hash' || plan.mode === 'hash-with-resume') {
          const head = $(plan.targetId);
          if (head) head.scrollIntoView({ behavior: 'instant', block: 'start' });
          if (plan.mode === 'hash-with-resume') nav.showToast('마지막 보던 곳: ' + initialSaved.label, '이어보기', jumpAndSave(() => { if (nav.scrollToAnchorOffset(plan.resumeId, plan.offsetTop)) nav.pulseElement($(plan.resumeId)); }));
        }
        nav.updateProgress(); nav.syncActiveLocation();
        if (source === 'mermaid' || !document.querySelector('pre.mermaid')) canPersist = true;
      });
    };

    setTimeout(() => { canPersist = true; }, 1500);
    nav.updateProgress(); nav.syncActiveLocation();
  }

  const api = { initNoteStudy: initNoteStudy };
  if (typeof window !== 'undefined') window.NoteStudy = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
