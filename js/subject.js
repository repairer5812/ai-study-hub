// subject.js — 과목 랜딩 페이지 (복습/시험 분기 + 세트 그리드 + 주차별 확인문제)
import { getSubjectMeta } from "./subjects/index.js?v=a9cd11c394";
import { getBest, getWeeklyBest } from "./storage.js?v=a9cd11c394";

const params = new URLSearchParams(location.search);
const subjectId = params.get("s") || "ml";

let meta;
try {
  meta = getSubjectMeta(subjectId);
} catch (_) {
  location.href = "index.html";
  throw new Error("Unknown subject");
}

// ── 헤더 채우기 ───────────────────────────────────────
document.getElementById("crumb").textContent = `← 홈 / ${meta.title}`;
document.getElementById("hero-badge").textContent = meta.emoji.includes("<")
  ? meta.title
  : `${meta.emoji} ${meta.title.toUpperCase()}`;
document.getElementById("hero-title").textContent = meta.title;
document.getElementById("hero-sub").textContent = meta.subtitle;
document.title = `${meta.title} · AI Study Hub`;

document.getElementById("link-review").href = `review.html?s=${subjectId}`;

function scopeCard(s) {
  return `
    <a class="set-card is-scope" href="${s.href}" aria-label="${s.title} 열기">
      <div class="set-num">${s.label}</div>
      <div class="set-title">${s.title}</div>
      <div class="muted small">${s.desc || ""}</div>
      <div class="set-meta"><span class="set-best unplayed">${s.meta || "열기"}</span></div>
    </a>`;
}

// 텍스트마이닝·AI 보안기술처럼 범위별 통합 노트를 고르는 과목. 기계학습 정기고사와 같은 4열 카드 묶음이다.
if (Array.isArray(meta.scopes) && meta.scopes.length) {
  const section = document.getElementById("exam-section");
  section.style.display = "";
  const mode = document.getElementById("mode-selector");
  if (mode) mode.style.display = "none";
  section.querySelector("h2").textContent = meta.scopeHeading || "중간고사 / 기말고사";
  section.querySelector(".muted").textContent = meta.scopeDesc || "중간고사와 기말고사 노트를 범위별로 엽니다.";
  const mid = meta.scopes.filter((s) => s.exam !== "final");
  const fin = meta.scopes.filter((s) => s.exam === "final");
  const grp = (label, list) =>
    `<div class="exam-group" style="grid-column:1/-1; flex-basis:100%; width:100%; margin:10px 0 2px; font-weight:800; font-size:15px;">${label}</div>`
    + list.map(scopeCard).join("");
  const grid = document.getElementById("set-grid");
  grid.innerHTML = (mid.length && fin.length)
    ? grp(meta.scopeGroups?.mid || "🟦 중간고사", mid) + grp(meta.scopeGroups?.fin || "🟥 기말고사", fin)
    : meta.scopes.map(scopeCard).join("");
  const reviewWrap = document.getElementById("link-review").parentElement;
  if (reviewWrap) reviewWrap.style.display = "none";
  const rankWrap = document.getElementById("link-ranking").parentElement;
  if (rankWrap) rankWrap.style.display = "none";
}

// 시험 준비 화면(개념 지도, 화면에서 푸는 모의시험, 주제별 문제)이 있는 과목.
// 목록 대신 기계학습 정기고사와 같은 카드를 쓴다.
// prep.hideList 가 있으면 이 목록 대신 위 scopes 카드로 연다(통계적학습개론).
if (meta.prep && !meta.prep.hideList) {
  const rows = [];
  if (meta.prep.map) rows.push({
    href: `map.html?s=${subjectId}`, label: "지도", name: "개념 지도",
    desc: "슬라이드 순서가 아니라 한 줄기에서 가지 치는 순서로 개념을 다시 세웁니다. 개념마다 확인 질문이 있습니다.",
    meta: "복습",
  });
  (meta.prep.exams || []).forEach((e) => rows.push({
    href: `paper.html?s=${subjectId}&set=${e.set}`, label: "시험", name: e.title,
    desc: e.desc || "T/F, 객관식, 빈칸은 화면에서 선택하고 종료하면 자동 채점합니다. 계산과 서술은 별도로 풀고 채점합니다.",
    meta: `${e.minutes}분, ${e.points}점`,
  }));
  if (meta.prep.practice) rows.push({
    href: `practice.html?s=${subjectId}`, label: "연습", name: "주제별 문제",
    desc: "약한 가지만 골라 풉니다. 형식별로 걸러 볼 수 있습니다.",
    meta: "연습",
  });
  (meta.prep.links || []).forEach((l) => rows.push({
    href: l.url, label: "노트", name: l.name, desc: l.desc, meta: l.meta || "노트",
  }));
  document.getElementById("prep-list").innerHTML = rows.map((r) => scopeCard({
    href: r.href, label: r.label, title: r.name, desc: r.desc, meta: r.meta,
  })).join("");
  document.getElementById("prep-section").style.display = "";
  const review = document.getElementById("link-review");
  if (!meta.noteIndex.length) {
    const wrap = review.parentElement;
    if (wrap) wrap.style.display = "none";
  }
}
document.getElementById("link-wrong").href = `exam.html?s=${subjectId}&mode=wrong&all=1&review=1`;
document.getElementById("link-ranking").href = `result.html?s=${subjectId}&view=ranking`;

// 작업형, 서술형 예상문제(LLM 첨삭): META.work 가 있는 과목만
if (meta.work) {
  const ws = document.getElementById("work-section");
  if (ws) ws.style.display = "";
}

// 심화 자료: 주차 노트에 이어 보는 따로 만든 페이지(META.extras)
if (Array.isArray(meta.extras) && meta.extras.length) {
  document.getElementById("extras-grid").innerHTML = meta.extras.map(scopeCard).join("");
  document.getElementById("extras-section").style.display = "";
}

// ── 정기고사 섹션 표시 여부 ────────────────────────────
const hasRegularExam = meta.hasExam && meta.sets && meta.sets.length;
const hasWeeklyExam = Array.isArray(meta.weeklyExams) && meta.weeklyExams.length > 0;

if (!hasRegularExam && !hasWeeklyExam) {
  // 시험 준비 화면이나 중간/기말 노트가 있는 과목에는 "준비 중" 안내를 띄우지 않는다.
  if (!meta.prep && !(Array.isArray(meta.scopes) && meta.scopes.length)) {
    document.getElementById("no-exam-section").style.display = "block";
  }
} else {
  if (hasRegularExam) {
    document.getElementById("exam-section").style.display = "";
    // 서술형(essay)은 한 세트당 1문제이므로 mode selector 숨김
    if (meta.examType === "essay") {
      const ms = document.getElementById("mode-selector");
      if (ms) ms.style.display = "none";
    }
    renderExamSection();
  }
  if (hasWeeklyExam) {
    document.getElementById("weekly-section").style.display = "";
    renderWeeklySection();
  }
}

function formatTime(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function showTbaToast() {
  let t = document.getElementById("subj-toast");
  if (!t) { t = document.createElement("div"); t.id = "subj-toast"; t.className = "toast"; document.body.appendChild(t); }
  t.textContent = "기말고사 모의고사는 추후 공개 예정입니다 (TBA)";
  t.classList.add("show");
  clearTimeout(showTbaToast._t);
  showTbaToast._t = setTimeout(() => t.classList.remove("show"), 2400);
}

function renderExamSection() {
  const modeKey = `ai-study:${subjectId}:mode`;
  let mode = localStorage.getItem(modeKey) || "instant";
  const modeBtns = document.querySelectorAll("#mode-selector .mode-btn");
  modeBtns.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode;
      localStorage.setItem(modeKey, mode);
      modeBtns.forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
      renderSets();
    });
  });
  renderSets();

  function renderSets() {
    const grid = document.getElementById("set-grid");
    const card = (s) => {
      const isJong = (s.label || "").includes("종합");
      // 준비 중(placeholder): 회색 · 비클릭
      if (s.placeholder) {
        return `
        <div class="set-card is-placeholder tba-card" role="button" tabindex="0" title="준비 중 — 추후 업데이트">
          <span class="placeholder-badge">🔒 TBA</span>
          ${isJong ? '<span class="jonghap-badge" style="left:12px; right:auto;">🏆 종합</span>' : ""}
          <div class="set-num">${s.label.toUpperCase()}</div>
          <div class="set-title">${s.title}</div>
          <div class="muted small">${s.desc}</div>
          <div class="set-meta"><span class="muted small">업데이트 예정</span></div>
        </div>`;
      }
      const best = getBest(s.id, subjectId);
      const bestHtml = best
        ? `<span class="set-best">${best.score}점</span><span class="muted small">${formatTime(best.durationSec)}</span>`
        : `<span class="set-best unplayed">미응시</span>`;
      return `
        <a class="${isJong ? 'set-card is-jonghap' : 'set-card'}" href="exam.html?s=${subjectId}&set=${s.id}&mode=${mode}" aria-label="${s.title} 시작">
          ${isJong ? '<span class="jonghap-badge">🏆 종합</span>' : ''}
          <div class="set-num">${s.label.toUpperCase()}</div>
          <div class="set-title">${s.title}</div>
          <div class="muted small">${s.desc}</div>
          <div class="set-meta">${bestHtml}</div>
        </a>`;
    };
    const mid = meta.sets.filter(s => (s.exam || "midterm") !== "final");
    const fin = meta.sets.filter(s => s.exam === "final");
    if (mid.length && fin.length) {
      const grp = (label, list) =>
        `<div class="exam-group" style="grid-column:1/-1; flex-basis:100%; width:100%; margin:10px 0 2px; font-weight:800; font-size:15px;">${label}</div>`
        + list.map(card).join("");
      grid.innerHTML = grp("🟦 중간고사", mid) + grp("🟥 기말고사", fin);
    } else {
      grid.innerHTML = meta.sets.map(card).join("");
    }
    grid.querySelectorAll(".tba-card").forEach(el => {
      el.addEventListener("click", showTbaToast);
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showTbaToast(); } });
    });
  }
}

// ═══════════════════════════════════════════════════════════
// 주차별 확인문제 섹션 (정기고사와 독립)
// ═══════════════════════════════════════════════════════════
function renderWeeklySection() {
  const grid = document.getElementById("weekly-grid");
  if (!grid) return;

  // 주차별 풀이 모드: 정기고사와 별도 키로 격리, 기본값 instant(1문제씩 즉시 채점)
  const modeKey = `ai-study:${subjectId}:weekly-mode`;
  let mode = localStorage.getItem(modeKey) || "instant";
  const modeBtns = document.querySelectorAll("#weekly-mode-selector .mode-btn");
  modeBtns.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode;
      localStorage.setItem(modeKey, mode);
      modeBtns.forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
      renderWeeklyCards();
    });
  });
  renderWeeklyCards();

  function renderWeeklyCards() {
    grid.innerHTML = meta.weeklyExams.map(w => {
      const best = getWeeklyBest(w.week, subjectId);
      const bestHtml = best
        ? `<span class="set-best">${best.score}점</span><span class="muted small">${formatTime(best.durationSec)}</span>`
        : `<span class="set-best unplayed">미응시</span>`;
      return `
        <a class="set-card" href="exam.html?s=${subjectId}&kind=weekly&w=${w.week}&mode=${mode}" aria-label="${w.title} 시작">
          <div class="set-num">WEEK ${w.week}</div>
          <div class="set-title">${w.title}</div>
          <div class="muted small">객관식 ${w.count || 20}문제</div>
          <div class="set-meta">${bestHtml}</div>
        </a>`;
    }).join("");
  }
}
