/* Sidebar accordion, deterministic scroll-spy, progress bar, and resume toast UI. */
(function (root) {
  'use strict';

  function createNavController(cfg, core) {
    const progressBar = document.getElementById('progressBar');
    const sidebar = document.getElementById('sidebar');
    const menuBtn = document.getElementById('menuBtn');
    const backdrop = document.getElementById('drawerBackdrop');
    const sidebarLocLink = document.getElementById('sidebarLocLink');
    const sidebarLocText = document.getElementById('sidebarLocText');
    const mobileTitleEl = document.querySelector('.mobile-bar-title');
    const examBankBody = document.getElementById(cfg.examBankId);
    const resumeToast = document.getElementById('resumeToast');

    const sectionTargets = Array.from(document.querySelectorAll('.chapter-opener h1[id], .study-body h2[id]'));
    const anchorTargets = Array.from(document.querySelectorAll('.chapter-opener h1[id], .study-body h2[id], .study-body h3[id]'));
    const tocGroups = Array.from(document.querySelectorAll('.toc-group'));
    const linkById = new Map();
    document.querySelectorAll('.toc-chap, .toc-sub').forEach((a) => {
      const href = a.getAttribute('href') || '';
      if (href.charAt(0) === '#') linkById.set(decodeURIComponent(href.slice(1)), a);
    });

    function readRawHeading(el) {
      if (!el) return '';
      if (el.dataset && el.dataset.origTitle) return el.dataset.origTitle;
      const clone = el.cloneNode(true);
      clone.querySelectorAll('.q-done-btn, .exam-back-link').forEach((n) => n.remove());
      const txt = core.cleanLabelText(clone.textContent);
      if (el.dataset) el.dataset.origTitle = txt;
      return txt;
    }

    function pickActiveTarget(list) {
      if (!list.length) return null;
      const threshold = window.innerWidth <= 1024 ? 200 : 150;
      let current = list[0];
      for (let i = 0; i < list.length; i++) {
        if (list[i].getBoundingClientRect().top <= threshold) current = list[i];
        else break;
      }
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        current = list[list.length - 1];
      }
      return current;
    }

    function getSectionContext(anchorEl) {
      const sec = pickActiveTarget(sectionTargets);
      const inBank = !!(examBankBody && anchorEl && (examBankBody.contains(anchorEl) || anchorEl.id === cfg.examBankHash));
      let secText = sec ? readRawHeading(sec) : '';
      if (inBank && anchorEl && /^exam-all-\d{2}/.test(anchorEl.id)) {
        const h2 = document.getElementById(anchorEl.id.slice(0, 11));
        if (h2) secText = readRawHeading(h2);
      } else if (inBank && sec && sec.id === cfg.examBankHash) {
        secText = '';
      }
      const headText = anchorEl ? readRawHeading(anchorEl) : '';
      return { sec: sec, inBank: inBank, label: core.formatBreadcrumb(secText, headText, inBank) };
    }

    function ensureSidebarVisible(activeLink, activeGroup) {
      if (!sidebar) return;
      const sRect = sidebar.getBoundingClientRect();
      if (sRect.height <= 0) return;
      const padTop = 16;
      const padBottom = 24;
      const target = (activeGroup && activeGroup.getBoundingClientRect().height <= sRect.height - padTop - padBottom)
        ? activeGroup
        : activeLink;
      if (!target) return;
      const tRect = target.getBoundingClientRect();
      if (tRect.bottom > sRect.bottom - padBottom) {
        sidebar.scrollTop += tRect.bottom - (sRect.bottom - padBottom);
      } else if (tRect.top < sRect.top + padTop) {
        sidebar.scrollTop -= (sRect.top + padTop) - tRect.top;
      }
    }

    let activeLink = null;
    function setGroupExpanded(grp, expanded) {
      if (!grp) return;
      grp.setAttribute('data-expanded', String(expanded));
      const toggle = grp.querySelector('.toc-toggle');
      if (toggle) toggle.setAttribute('aria-expanded', String(expanded));
    }

    function syncActiveLocation() {
      const activeSec = pickActiveTarget(sectionTargets);
      const activeAnchor = pickActiveTarget(anchorTargets);
      if (activeSec) {
        const link = linkById.get(activeSec.id);
        if (link) {
          const activeGrp = link.closest('.toc-group');
          tocGroups.forEach((g) => {
            if (g !== activeGrp && g.querySelector('.toc-toggle')) setGroupExpanded(g, false);
          });
          if (activeGrp && activeGrp.querySelector('.toc-toggle')) setGroupExpanded(activeGrp, true);
          if (link !== activeLink) {
            if (activeLink) activeLink.classList.remove('is-active');
            link.classList.add('is-active');
            activeLink = link;
            ensureSidebarVisible(activeLink, activeGrp);
          }
        }
      }
      if (activeAnchor) {
        const ctx = getSectionContext(activeAnchor);
        if (sidebarLocText) sidebarLocText.textContent = ctx.label;
        if (sidebarLocLink) sidebarLocLink.setAttribute('href', '#' + activeAnchor.id);
        if (mobileTitleEl) mobileTitleEl.textContent = ctx.label || cfg.defaultMobileTitle;
      }
    }

    function updateProgress() {
      if (!progressBar) return;
      const docEl = document.documentElement;
      const max = docEl.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      progressBar.style.width = pct.toFixed(2) + '%';
    }

    function setDrawer(open) {
      if (!sidebar || !backdrop || !menuBtn) return;
      sidebar.classList.toggle('is-open', open);
      backdrop.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      if (open) {
        requestAnimationFrame(() => ensureSidebarVisible(activeLink, activeLink && activeLink.closest('.toc-group')));
      }
    }

    if (menuBtn) menuBtn.addEventListener('click', () => setDrawer(!sidebar.classList.contains('is-open')));
    if (backdrop) backdrop.addEventListener('click', () => setDrawer(false));
    if (sidebar) {
      sidebar.addEventListener('click', (e) => {
        if (e.target.closest('a') && window.innerWidth <= 1024) setDrawer(false);
      });
    }
    document.querySelectorAll('.toc-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const grp = btn.closest('.toc-group');
        const next = grp.getAttribute('data-expanded') !== 'true';
        setGroupExpanded(grp, next);
        if (next) ensureSidebarVisible(null, grp);
      });
    });

    function pulseElement(el) {
      if (!el) return;
      el.classList.remove('q-focus-flash');
      void el.offsetWidth;
      el.classList.add('q-focus-flash');
      setTimeout(() => el.classList.remove('q-focus-flash'), 1800);
    }

    function scrollToAnchorOffset(id, offsetTop) {
      const el = document.getElementById(id);
      if (!el) return false;
      const docTop = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: Math.max(0, Math.round(docTop - core.clampOffset(offsetTop))), behavior: 'instant' });
      return true;
    }

    let toastTimer = null;
    function hideToast() {
      clearTimeout(toastTimer);
      if (resumeToast) resumeToast.hidden = true;
    }

    function showToast(text, actionLabel, onAction) {
      if (!resumeToast) return;
      resumeToast.innerHTML = '';
      const span = document.createElement('span');
      span.className = 'resume-toast-text';
      span.textContent = text;
      resumeToast.appendChild(span);
      if (actionLabel && onAction) {
        const actBtn = document.createElement('button');
        actBtn.type = 'button';
        actBtn.className = 'resume-toast-btn';
        actBtn.textContent = actionLabel;
        actBtn.addEventListener('click', () => { onAction(); hideToast(); });
        resumeToast.appendChild(actBtn);
      }
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'resume-toast-close';
      closeBtn.setAttribute('aria-label', '안내 닫기');
      closeBtn.textContent = '×';
      closeBtn.addEventListener('click', hideToast);
      resumeToast.appendChild(closeBtn);
      resumeToast.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(hideToast, 9000);
    }

    return {
      anchorTargets: anchorTargets,
      readRawHeading: readRawHeading,
      pickActiveTarget: pickActiveTarget,
      getSectionContext: getSectionContext,
      syncActiveLocation: syncActiveLocation,
      updateProgress: updateProgress,
      pulseElement: pulseElement,
      scrollToAnchorOffset: scrollToAnchorOffset,
      showToast: showToast,
    };
  }

  const api = { createNavController: createNavController };
  if (typeof window !== 'undefined') window.NoteStudyNav = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
