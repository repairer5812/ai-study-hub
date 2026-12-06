/* Pure helpers for study-note navigation, breadcrumb formatting, and restore decisions. */
(function (root) {
  'use strict';

  function isSameScope(savedAnchorId, hashId) {
    if (typeof savedAnchorId !== 'string' || typeof hashId !== 'string') return false;
    if (!savedAnchorId || !hashId) return false;
    if (savedAnchorId === hashId) return true;
    if (hashId === 'exam-all' && savedAnchorId.indexOf('exam-all-') === 0) return true;
    return /^exam-all-\d{2}$/.test(hashId) && savedAnchorId.indexOf(hashId + '-') === 0;
  }

  function clampOffset(top) {
    if (typeof top !== 'number' || !Number.isFinite(top)) return 120;
    return Math.max(-900, Math.min(260, Math.round(top)));
  }

  function parseStoredState(raw) {
    if (typeof raw !== 'string' || !raw) return null;
    try {
      const obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object') return null;
      if (typeof obj.anchorId !== 'string' || !obj.anchorId) return null;
      if (typeof obj.offsetTop !== 'number' || !Number.isFinite(obj.offsetTop)) return null;
      if (typeof obj.scrollY !== 'number' || !Number.isFinite(obj.scrollY)) return null;
      if (typeof obj.label !== 'string') return null;
      if (!Array.isArray(obj.openAnswers) || !Array.isArray(obj.checkedQuestions)) return null;
      return {
        anchorId: obj.anchorId,
        offsetTop: obj.offsetTop,
        scrollY: obj.scrollY,
        label: obj.label,
        openAnswers: obj.openAnswers.filter((v) => typeof v === 'string'),
        checkedQuestions: obj.checkedQuestions.filter((v) => typeof v === 'string'),
        updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : 0,
      };
    } catch (_err) {
      return null;
    }
  }

  function cleanLabelText(text) {
    return String(text || '')
      .replace(/본문\s*↗/g, '')
      .replace(/완료\s*체크|✓\s*완료/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function shortenLecture(text) {
    const clean = cleanLabelText(text);
    const m = clean.match(/^(\d{2}강)\b/);
    return m ? m[1] : clean.split(/[—·(]/)[0].trim();
  }

  function shortenHeading(text) {
    const clean = cleanLabelText(text);
    const prob = clean.match(/^((?:문제|기출\s*유형)\s*\d+)/);
    return prob ? prob[1].replace(/\s+/g, ' ') : clean.replace(/\s*\([^)]*\)\s*$/, '').trim();
  }

  function formatBreadcrumb(sectionText, headingText, isExamBank) {
    const sec = shortenLecture(sectionText);
    const head = shortenHeading(headingText);
    let out = isExamBank ? '예상 문제' : '';
    if (sec) out = out ? out + ' ' + sec : sec;
    if (head && head !== cleanLabelText(sectionText) && head !== sec) {
      if (head.indexOf('예상 문제 모아보기') !== -1 && !sec) out = '예상 문제 모아보기';
      else out = out ? out + ' · ' + head : head;
    }
    if (!out) out = cleanLabelText(headingText) || cleanLabelText(sectionText) || '전체 흐름';
    return out.length <= 40 ? out : out.slice(0, 39) + '…';
  }

  function decideInitialRestore(initialHash, saved, isSameTabReturn) {
    if (!saved) {
      return initialHash ? { mode: 'hash', targetId: initialHash } : { mode: 'none' };
    }
    if (!initialHash) {
      if (saved.scrollY > 120 || saved.anchorId !== '전체-흐름-한눈에-보기') {
        return { mode: 'restore', targetId: saved.anchorId, offsetTop: clampOffset(saved.offsetTop), toastAction: 'top' };
      }
      return { mode: 'none' };
    }
    if (isSameScope(saved.anchorId, initialHash) || isSameTabReturn) {
      return {
        mode: 'restore',
        targetId: saved.anchorId,
        offsetTop: clampOffset(saved.offsetTop),
        toastAction: saved.anchorId !== initialHash ? 'hash' : null,
      };
    }
    return {
      mode: 'hash-with-resume',
      targetId: initialHash,
      resumeId: saved.anchorId,
      offsetTop: clampOffset(saved.offsetTop),
    };
  }

  const api = {
    isSameScope: isSameScope,
    clampOffset: clampOffset,
    parseStoredState: parseStoredState,
    cleanLabelText: cleanLabelText,
    shortenLecture: shortenLecture,
    shortenHeading: shortenHeading,
    formatBreadcrumb: formatBreadcrumb,
    decideInitialRestore: decideInitialRestore,
  };
  if (typeof window !== 'undefined') window.NoteStudyCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
