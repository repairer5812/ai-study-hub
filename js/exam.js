// exam.js — 시험 풀이 로직 (정기고사 + 주차별 확인문제, subject-aware)

import { getSubjectModule, getSubjectMeta } from "./subjects/index.js?v=7515b59784";
import { grade, scoreSet, collectWrongIds } from "./scoring.js?v=7515b59784";
import {
  saveProgress, loadProgress, clearProgress,
  getWrongList, addWrong, removeWrong,
  saveWeeklyProgress, loadWeeklyProgress, clearWeeklyProgress,
  getWeeklyWrongList, addWeeklyWrong, removeWeeklyWrong
} from "./storage.js?v=7515b59784";
import { recordAttempt, fetchQuestionStats } from "./leaderboard.js?v=7515b59784";
import { GRADER_BASE } from "./config.js?v=7515b59784";

// ── 설정 ────────────────────────────────────────────────
const params = new URLSearchParams(location.search);
const subjectId = params.get("s") || "ml";
const kind = params.get("kind") || "regular"; // "regular" | "weekly"
const isWeekly = kind === "weekly";
const weeklyWeek = isWeekly ? parseInt(params.get("w") || "0", 10) : 0;
const setId = isWeekly ? `w${weeklyWeek}` : parseInt(params.get("set") || "1", 10);
const rawMode = params.get("mode") || "batch";
const reviewMode = params.get("review") === "1" || params.get("mode") === "wrong";
const mode = reviewMode ? "instant" : rawMode;
const allSets = params.get("all") === "1";
const weekFilter = parseInt(params.get("week") || "0", 10);

// ── 저장소 어댑터: 정기고사/주차별을 분리해 호출 ────────
// setId가 정기고사면 정수, 주차별이면 "w<N>" 문자열 — storage 키는 자동 격리됨.
// 단 정기고사는 전용 *Progress/*Wrong 변형, 주차별은 *Weekly* 변형으로 분기.
const _saveProgress = isWeekly
  ? (sid, state, sub) => saveWeeklyProgress(weeklyWeek, state, sub)
  : saveProgress;
const _loadProgress = isWeekly
  ? (sid, sub) => loadWeeklyProgress(weeklyWeek, sub)
  : loadProgress;
const _clearProgress = isWeekly
  ? (sid, sub) => clearWeeklyProgress(weeklyWeek, sub)
  : clearProgress;
const _getWrongList = isWeekly ? getWeeklyWrongList : getWrongList;
const _addWrong = isWeekly ? addWeeklyWrong : addWrong;
const _removeWrong = isWeekly ? removeWeeklyWrong : removeWrong;

// ── 과목 유효성 검증 ──────────────────────────────────
let subject, subjectMeta;
try {
  subject = getSubjectModule(subjectId);
  subjectMeta = getSubjectMeta(subjectId);
} catch (_) {
  alert("알 수 없는 과목입니다. 홈으로 이동합니다.");
  location.href = "index.html";
  throw new Error("Unknown subject");
}

// 주차별 모드: 메타에서 weekly 항목 찾기
let weeklyMeta = null;
if (isWeekly) {
  weeklyMeta = (subjectMeta.weeklyExams || []).find(w => w.week === weeklyWeek);
  if (!weeklyMeta) {
    alert(`Week ${weeklyWeek} 확인문제가 없습니다. 홈으로 돌아갑니다.`);
    location.href = `subject.html?s=${subjectId}`;
    throw new Error("Weekly quiz not found");
  }
} else if (!subjectMeta.hasExam && !reviewMode) {
  alert("이 과목의 모의고사는 아직 준비 중입니다.");
  location.href = `subject.html?s=${subjectId}`;
  throw new Error("Exam not ready");
}

// ── 탭 제목 · 메타 동적 갱신 ─────────────────────────
document.title = isWeekly
  ? `${subjectMeta.title} W${weeklyWeek} 확인문제 · AI Study Hub`
  : `${subjectMeta.title} 시험 · AI Study Hub`;

// ── 문제 로드 ───────────────────────────────────────────
// 주차별: notes/<subId>/<slug>.json 비동기 fetch
// 정기고사: subject 모듈에서 동기 로드
let questions;
if (isWeekly) {
  const url = `notes/${subjectId}/${weeklyMeta.slug}.json`;
  let data;
  try {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    data = await resp.json();
  } catch (e) {
    alert(`확인문제 로드 실패: ${e.message}\n경로: ${url}`);
    location.href = `subject.html?s=${subjectId}`;
    throw e;
  }
  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    alert("확인문제 데이터가 비어 있습니다.");
    location.href = `subject.html?s=${subjectId}`;
    throw new Error("Empty weekly quiz");
  }
  questions = data.questions;
} else {
  questions = allSets ? subject.getAllQuestions() : subject.getSetQuestions(setId);
}

// 주차별 필터 모드 (정기고사 전용)
if (!isWeekly && weekFilter >= 2 && weekFilter <= 7) {
  questions = questions.filter(q => q.week === weekFilter);
  if (!questions.length) {
    alert(`Week ${weekFilter} 문제가 없습니다. 홈으로 돌아갑니다.`);
    location.href = "index.html";
  }
}

// 오답 리뷰 모드: 저장된 오답 ID 목록에서 해당 범위의 문제만 필터
if (reviewMode) {
  const wrongIds = new Set(_getWrongList(subjectId));
  questions = questions.filter(q => wrongIds.has(q.id));
  if (!questions.length) {
    alert("오답노트가 비어 있습니다. 홈으로 돌아갑니다.");
    location.href = "index.html";
  }
}

// ── 상태 ────────────────────────────────────────────────
let currentIdx = 0;
const answers = {};            // { [qid]: {choice} | {text} }  — choice는 원본 정답 기준
const bookmarks = new Set();   // Set<qid>
const lockedInstant = new Set(); // instant 모드에서 답 확정된 qid
const shuffleMaps = {};        // { [qid]: [displayIdx → originalIdx] }  셔플 순서 유지
let startTime = Date.now();    // 현재 세션 시작 시각 (세션 복구 시 재설정)
let priorElapsedMs = 0;        // 이전 세션들에서 누적된 경과 시간
let endTime = null;
let sessionFinalized = false;
let timerIntervalId = null;

function getTotalDurationSec() {
  return Math.round((priorElapsedMs + (Date.now() - startTime)) / 1000);
}

function syncTimer() {
  window.__examTimer?.set?.(getTotalDurationSec());
}

function startTimer() {
  syncTimer();
  if (timerIntervalId !== null) clearInterval(timerIntervalId);
  timerIntervalId = window.setInterval(syncTimer, 1000);
}

function stopTimer() {
  if (timerIntervalId !== null) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
}

// 문항별 정답률 캐시 + 중복 기록 방지
const statsCache = {};             // { [qid]: {attempts, correct} }
const recordedThisSession = new Set(); // 이번 세션에 이미 기록한 qid

async function loadStatsForQuestions() {
  const qids = questions.map(q => q.id);
  const stats = await fetchQuestionStats(qids);
  Object.assign(statsCache, stats);
  // 이미 해설이 열려 있는 문제가 있으면 통계 표시 갱신
  refreshStatsInExplain();
}

function tryRecordAttempt(qid, isCorrect) {
  if (recordedThisSession.has(qid)) return;
  recordedThisSession.add(qid);
  // 로컬 캐시 선반영 (네트워크 성공 여부와 무관하게 화면 갱신용)
  if (!statsCache[qid]) statsCache[qid] = { attempts: 0, correct: 0 };
  statsCache[qid].attempts += 1;
  if (isCorrect) statsCache[qid].correct += 1;
  // Firestore 비동기 기록 (실패해도 UX 영향 없음)
  recordAttempt(qid, !!isCorrect);
}

function refreshStatsInExplain() {
  const line = document.querySelector(".explain-stats");
  if (!line) return;
  const qid = line.dataset.qid;
  const s = statsCache[qid];
  if (!s || s.attempts === 0) {
    line.textContent = "아직 집계된 응답이 없습니다.";
  } else {
    const pct = Math.round((s.correct / s.attempts) * 100);
    line.textContent = `전체 응답자 ${s.attempts}명 · 정답률 ${pct}%`;
  }
}

// 셔플 매핑 생성: 최초 1회, 세션 동안 유지
function getShuffleMap(q) {
  if (shuffleMaps[q.id]) return shuffleMaps[q.id];
  const indices = q.choices.map((_, i) => i);
  // Fisher-Yates
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  shuffleMaps[q.id] = indices;
  return indices;
}

// ── 세션 복구 ──────────────────────────────────────────
(function restoreSession() {
  const saved = _loadProgress(setId, subjectId);
  if (!saved || reviewMode) return;
  if (saved.mode !== mode) return; // 모드 다르면 복구 안 함
  if (confirm("이전 풀이 내용이 있습니다. 이어서 풀까요?")) {
    Object.assign(answers, saved.answers || {});
    (saved.bookmarks || []).forEach(id => bookmarks.add(id));
    (saved.lockedInstant || []).forEach(id => lockedInstant.add(id));
    currentIdx = Math.min(saved.currentIdx || 0, questions.length - 1);
    priorElapsedMs = Number(saved.priorElapsedMs) || 0;
    startTime = Date.now(); // 새 세션 시작
  } else {
    _clearProgress(setId, subjectId);
  }
})();

function persistProgress() {
  if (reviewMode || sessionFinalized) return; // 리뷰/종료 세션은 저장 안 함
  _saveProgress(setId, {
    mode,
    currentIdx,
    answers,
    bookmarks: [...bookmarks],
    lockedInstant: [...lockedInstant],
    priorElapsedMs: priorElapsedMs + (Date.now() - startTime),
    updatedAt: Date.now(),
  }, subjectId);
}

function persistProgressOnPageHide() {
  persistProgress();
}

window.addEventListener("pagehide", persistProgressOnPageHide);
window.addEventListener("beforeunload", persistProgressOnPageHide);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") persistProgress();
});

// ── DOM ─────────────────────────────────────────────────
const el = {
  setInfo:    document.getElementById("set-info"),
  qno:        document.getElementById("qno"),
  progress:   document.getElementById("progress-fill"),
  tagWeek:    document.getElementById("tag-week"),
  tagTopic:   document.getElementById("tag-topic"),
  tagDiff:    document.getElementById("tag-difficulty"),
  bookmark:   document.getElementById("bookmark-btn"),
  qNum:       document.getElementById("q-num"),
  qText:      document.getElementById("q-text"),
  qImage:     document.getElementById("q-image"),
  answerArea: document.getElementById("answer-area"),
  explainArea:document.getElementById("explain-area"),
  prevBtn:    document.getElementById("prev-btn"),
  nextBtn:    document.getElementById("next-btn"),
  navStatus:  document.getElementById("nav-status"),
};

// ── 렌더링 ──────────────────────────────────────────────
function render() {
  if (!questions.length) {
    el.qText.textContent = `SET ${setId}의 문제가 없습니다.`;
    return;
  }

  const q = questions[currentIdx];

  // 상단 바
  const weekTag = weekFilter >= 2 && weekFilter <= 7 ? ` · Week ${weekFilter}` : "";
  if (isWeekly) {
    el.setInfo.textContent = reviewMode
      ? `Week ${weeklyWeek} 확인문제 · 오답 리뷰`
      : `Week ${weeklyWeek} 확인문제 · ${mode === "instant" ? "즉시 채점" : "일괄 채점"}`;
  } else {
    el.setInfo.textContent = reviewMode
      ? (allSets ? `전 세트 오답 리뷰${weekTag}` : `SET ${setId} · 오답 리뷰${weekTag}`)
      : `SET ${setId}${weekTag} · ${mode === "instant" ? "즉시 채점" : "일괄 채점"}`;
  }
  el.qno.textContent = `문제 ${currentIdx + 1} / ${questions.length}`;
  el.progress.style.width = `${((currentIdx + 1) / questions.length) * 100}%`;

  // 메타 태그 — 주제(topic)는 정답 힌트가 될 수 있어 해설 이후에만 노출
  el.tagWeek.textContent = `Week ${q.week}`;
  el.tagTopic.textContent = q.topic || "";
  const isLocked = mode === "instant" && lockedInstant.has(q.id);
  el.tagTopic.style.display = isLocked ? "" : "none";
  el.tagDiff.textContent = {
    easy: "쉬움", medium: "보통", hard: "어려움"
  }[q.difficulty] || q.difficulty;
  el.tagDiff.className = `tag tag-difficulty-${q.difficulty}`;

  // 북마크 토글 표시
  el.bookmark.classList.toggle("active", bookmarks.has(q.id));

  // 문제 본문
  el.qNum.textContent = `Q ${currentIdx + 1}`;
  el.qText.textContent = q.question;

  // 이미지
  if (q.image) {
    el.qImage.src = q.image;
    el.qImage.alt = q.topic || "";
    el.qImage.style.display = "block";
  } else {
    el.qImage.style.display = "none";
  }

  // 선택지 / 입력 영역
  el.answerArea.replaceChildren();
  if (q.type === "multiple_choice") {
    renderChoices(q);
  } else if (q.type === "short_answer") {
    renderShortAnswer(q);
  } else if (q.type === "essay") {
    renderEssay(q);
  }

  // 이전/다음 버튼
  el.prevBtn.disabled = currentIdx === 0;
  el.nextBtn.textContent = currentIdx === questions.length - 1 ? "제출" : "다음 →";

  // 해설 영역: instant 모드에서 이미 확정된 문제면 해설 노출
  el.explainArea.replaceChildren();
  if (mode === "instant" && lockedInstant.has(q.id)) {
    showExplain(q);
  }

  // 네비 상태 문구 (답한 개수)
  const answeredCount = Object.keys(answers).length;
  el.navStatus.textContent = `답함 ${answeredCount} / ${questions.length}${bookmarks.size ? ` · 🔖 ${bookmarks.size}` : ""}`;

  // KaTeX
  if (typeof window.renderMath === "function") window.renderMath();
}

function renderChoices(q) {
  const container = document.createElement("div");
  container.className = "choices";

  const saved = getAnswer(q.id);
  const selectedOrigIdx = saved?.choice;  // 원본 정답 기준 저장값
  const locked = mode === "instant" && lockedInstant.has(q.id);

  const shuffle = getShuffleMap(q);  // displayIdx → originalIdx

  shuffle.forEach((origIdx, displayIdx) => {
    // 원본 선택지에 하드코딩된 ①②③④ 기호 제거 (셔플된 순서와 안 맞으니까)
    const text = q.choices[origIdx].replace(/^[①②③④⑤⑥⑦⑧⑨⑩]\s*/, "");
    const btn = document.createElement("button");
    btn.className = "choice";
    btn.dataset.origIdx = origIdx;
    btn.innerHTML = `
      <span class="choice-index">${displayIdx + 1}</span>
      <span class="choice-text">${escapeHtml(text)}</span>
    `;

    if (locked) {
      btn.classList.add("locked");
      btn.disabled = true;
      if (origIdx === q.answer) btn.classList.add("correct");
      else if (origIdx === selectedOrigIdx) btn.classList.add("incorrect");
    } else if (selectedOrigIdx === origIdx) {
      btn.classList.add("selected");
    }

    btn.addEventListener("click", () => handleChoiceClick(q, origIdx, container));
    container.appendChild(btn);
  });

  el.answerArea.appendChild(container);
}

function handleChoiceClick(q, origIdx, container) {
  if (mode === "instant" && lockedInstant.has(q.id)) return;

  setMultiChoice(q.id, origIdx);  // 원본 정답 기준으로 저장 (채점 정확성 유지)

  if (mode === "instant") {
    lockedInstant.add(q.id);
    container.querySelectorAll(".choice").forEach((btn) => {
      const bOrig = parseInt(btn.dataset.origIdx, 10);
      btn.disabled = true;
      btn.classList.add("locked");
      btn.classList.remove("selected");
      if (bOrig === q.answer) btn.classList.add("correct");
      else if (bOrig === origIdx) btn.classList.add("incorrect");
    });
    const isCorrect = origIdx === q.answer;
    if (!isCorrect) _addWrong(q.id, subjectId); else _removeWrong(q.id, subjectId);
    tryRecordAttempt(q.id, isCorrect);
    showExplain(q);
  } else {
    container.querySelectorAll(".choice").forEach((btn) => {
      const bOrig = parseInt(btn.dataset.origIdx, 10);
      btn.classList.toggle("selected", bOrig === origIdx);
    });
  }

  persistProgress();
  updateNavStatus();
}

function renderShortAnswer(q) {
  const wrap = document.createElement("div");

  const input = document.createElement("input");
  input.className = "short-input";
  input.id = "short-input";
  input.autocomplete = "off";
  input.spellcheck = false;

  if (q.answer_type === "number") {
    input.type = "text";
    input.inputMode = "decimal";
    input.placeholder = q.tolerance
      ? `숫자 입력 (허용 오차 ±${q.tolerance})`
      : "숫자 입력";
  } else {
    input.type = "text";
    input.placeholder = q.keywords?.length
      ? `한 문장 서술 (핵심 키워드: ${q.keywords.join(", ")})`
      : "한 문장 서술";
  }

  const saved = getAnswer(q.id);
  if (saved?.text !== undefined) input.value = saved.text;

  const locked = mode === "instant" && lockedInstant.has(q.id);
  if (locked) input.disabled = true;

  input.addEventListener("input", () => {
    setShortAnswer(q.id, input.value);
    persistProgress();
    updateNavStatus();
  });

  // Enter로 즉시 채점 확정 (instant 모드)
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && mode === "instant" && !locked) {
      e.preventDefault();
      // 한글 등 IME 조합을 확정하는 Enter는 채점하지 않는다 (229: Safari 순서 문제 대비)
      if (e.isComposing || e.keyCode === 229) return;
      confirmShortAnswer(q);
    }
  });

  wrap.appendChild(input);

  if (q.answer_type === "text" && q.keywords?.length && !locked) {
    const hint = document.createElement("div");
    hint.className = "muted small";
    hint.style.marginTop = "10px";
    hint.textContent = `채점 기준: 답안에 아래 키워드가 모두 포함되어야 정답 — ${q.keywords.map(k => `"${k}"`).join(" · ")}`;
    wrap.appendChild(hint);
  }

  // instant 모드: 확정 버튼
  if (mode === "instant" && !locked) {
    const confirmBtn = document.createElement("button");
    confirmBtn.className = "btn btn-primary btn-sm";
    confirmBtn.style.marginTop = "12px";
    confirmBtn.textContent = "답안 확정 (Enter)";
    confirmBtn.addEventListener("click", () => confirmShortAnswer(q));
    wrap.appendChild(confirmBtn);
  }

  el.answerArea.appendChild(wrap);
}

function confirmShortAnswer(q) {
  lockedInstant.add(q.id);
  const userText = getAnswer(q.id)?.text ?? "";
  const g = grade(q, userText);
  if (!g.correct) _addWrong(q.id, subjectId); else _removeWrong(q.id, subjectId);
  tryRecordAttempt(q.id, g.correct);
  persistProgress();
  render(); // 잠금 상태로 다시 렌더
}

// ═══════════════════════════════════════════════════════════════
// 서술형 (essay) — Cloudflare Worker /grade-text 채점
// ═══════════════════════════════════════════════════════════════
const ESSAY_GRADER_URL = `${GRADER_BASE}/grade-text`;

function renderEssay(q) {
  const wrap = document.createElement("div");
  wrap.className = "short-answer-wrap";
  wrap.style.cssText = "display:flex; flex-direction:column; gap:8px;";

  const textarea = document.createElement("textarea");
  textarea.rows = 12;
  textarea.style.cssText =
    "width:100%; min-height:220px; padding:12px 14px; font-family:inherit; " +
    "font-size:14px; line-height:1.7; border:1px solid var(--c-border-soft); " +
    "border-radius:10px; background:var(--c-surface); color:var(--c-text); resize:vertical;";
  textarea.placeholder =
    "답안을 작성하세요. 오픈북 시험이므로 강의자료를 참고하되 직접 논리적으로 서술해야 합니다.";

  const saved = getAnswer(q.id);
  if (saved?.text) textarea.value = saved.text;

  const locked = lockedInstant.has(q.id);
  if (locked) textarea.disabled = true;

  const counter = document.createElement("div");
  counter.className = "muted small";
  counter.style.cssText = "text-align:right;";
  const updateCounter = () => { counter.textContent = `${textarea.value.length}자`; };
  updateCounter();

  textarea.addEventListener("input", () => {
    setShortAnswer(q.id, textarea.value);
    persistProgress();
    updateCounter();
  });

  wrap.appendChild(textarea);
  wrap.appendChild(counter);

  // 키워드·채점기준 힌트 (접힘)
  if (q.keywords?.length || q.rubric) {
    const hint = document.createElement("details");
    hint.style.cssText =
      "margin-top:8px; padding:10px 14px; background:var(--c-border-soft); " +
      "border-radius:8px; font-size:13px;";
    const kwHtml = q.keywords?.length
      ? `<div style="margin-top:8px;"><strong>참고 키워드:</strong> ${
          q.keywords.map(k => `<code style="padding:2px 6px; background:var(--c-surface); border-radius:4px;">${escapeHtml(k)}</code>`).join(" ")
        }</div>`
      : "";
    const rubricHtml = q.rubric
      ? `<div style="margin-top:8px;"><strong>배점 기준:</strong> ${escapeHtml(q.rubric)}</div>`
      : "";
    hint.innerHTML = `<summary style="cursor:pointer; font-weight:600;">🔑 채점 힌트 펼치기 (선택)</summary>${kwHtml}${rubricHtml}`;
    wrap.appendChild(hint);
  }

  // 제출 버튼 (instant 모드 + 미잠금일 때만)
  if (!locked) {
    const btn = document.createElement("button");
    btn.className = "btn btn-primary";
    btn.style.cssText = "margin-top:8px; align-self:flex-start;";
    btn.textContent = "🤖 LLM 채점받기";
    btn.addEventListener("click", () => submitEssay(q, btn));
    wrap.appendChild(btn);

    const note = document.createElement("div");
    note.className = "muted small";
    note.style.cssText = "margin-top:4px;";
    note.textContent = "채점 후에는 수정할 수 없으며 모범답안이 공개됩니다.";
    wrap.appendChild(note);
  }

  el.answerArea.appendChild(wrap);
}

async function submitEssay(q, btn) {
  const userText = (getAnswer(q.id)?.text ?? "").trim();
  if (userText.length < 30) {
    alert("답안이 너무 짧습니다. 최소 30자 이상 작성해주세요.");
    return;
  }

  btn.disabled = true;
  const originalText = btn.textContent;
  btn.textContent = "⏳ 채점 중… (5~15초)";

  try {
    const resp = await fetch(ESSAY_GRADER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: q.question,
        correctAnswer: q.modelAnswer || "",
        userAnswer: userText,
        criteria: q.rubric || "",
      }),
    });

    if (!resp.ok) {
      const raw = await resp.text();
      let detail = raw.slice(0, 200);
      try {
        const data = JSON.parse(raw);
        if (data && typeof data.error === "string" && data.error) detail = data.error;
      } catch { /* JSON이 아니면 본문 앞부분을 그대로 보여 준다 */ }
      throw new Error(`서버 오류 ${resp.status}: ${detail}`);
    }
    const result = await resp.json();

    // answer에 결과 통합 저장
    answers[q.id] = {
      text: userText,
      graded: true,
      correct: Boolean(result.correct),
      confidence: Number(result.confidence || 0),
      feedback: String(result.feedback || ""),
    };
    lockedInstant.add(q.id);
    if (!result.correct) _addWrong(q.id, subjectId); else _removeWrong(q.id, subjectId);
    persistProgress();
    render(); // 잠금 + 해설 공개
  } catch (e) {
    console.error("Essay grade error:", e);
    alert("채점 실패: " + (e?.message || e) + "\n(Worker가 배포·가동 중인지 확인하세요)");
    btn.disabled = false;
    btn.textContent = originalText;
  }
}

// ── 해설 패널 ──────────────────────────────────────────
function showExplain(q) {
  // 해설 단계에서 주제 태그 노출 (풀이 중엔 정답 힌트가 되어 숨겨둔 상태)
  if (el.tagTopic) el.tagTopic.style.display = "";

  const saved = getAnswer(q.id);

  // ── 서술형(essay) 전용 해설 ──
  if (q.type === "essay") {
    renderEssayExplain(q, saved);
    return;
  }

  const userAns = q.type === "multiple_choice" ? saved?.choice : (saved?.text ?? "");
  const g = grade(q, userAns);
  const correctMark = g.correct ? "✅ 정답" : "❌ 오답";

  const s = statsCache[q.id];
  let statsText;
  if (!s || s.attempts === 0) {
    statsText = "집계 중…";
  } else {
    const pct = Math.round((s.correct / s.attempts) * 100);
    statsText = `전체 응답자 ${s.attempts}명 · 정답률 ${pct}%`;
  }

  const html = `
    <div class="explain">
      <div class="explain-title">${correctMark} · 해설</div>
      <div class="explain-brief">${formatExplain(q.brief)}</div>
      ${q.detailed ? `
        <details class="explain-toggle">
          <summary>자세한 해설 보기</summary>
          <div class="explain-detailed">${formatExplain(q.detailed)}</div>
        </details>
      ` : ""}
      <div class="explain-stats muted small" data-qid="${escapeHtml(q.id)}" style="margin-top:10px">📊 ${statsText}</div>
      ${q.source ? `<span class="explain-source">출처 · ${escapeHtml(q.source)}</span>` : ""}
    </div>
  `;
  el.explainArea.innerHTML = html;
  if (typeof window.renderMath === "function") window.renderMath();
}

// 서술형 해설: LLM 채점 결과 + 모범답안 + 채점 기준
function renderEssayExplain(q, saved) {
  const graded = saved?.graded;
  const correct = Boolean(saved?.correct);
  const conf = Number(saved?.confidence || 0);
  const feedback = String(saved?.feedback || "");

  const mark = !graded ? "⏳ 미채점" : (correct ? "✅ 통과" : "❌ 보완 필요");
  const confPct = graded ? Math.round(conf * 100) : 0;

  const html = `
    <div class="explain">
      <div class="explain-title">${mark} · LLM 채점 결과</div>
      ${graded ? `
        <div class="explain-brief">
          <strong>신뢰도:</strong> ${confPct}%
          <div style="margin-top:6px;"><strong>LLM 피드백:</strong> ${escapeHtml(feedback)}</div>
          <div class="muted small" style="margin-top:8px;">※ LLM 채점은 참고용입니다. 실제 교수님 채점과는 차이가 있을 수 있어요.</div>
        </div>
      ` : `<div class="muted">아직 채점 요청을 하지 않았습니다.</div>`}

      <details class="explain-toggle" open>
        <summary>📘 모범답안 보기</summary>
        <div class="explain-detailed" style="white-space:pre-wrap;">${formatExplain(q.modelAnswer || "")}</div>
      </details>

      ${q.rubric ? `
        <details class="explain-toggle">
          <summary>🎯 배점·채점 기준</summary>
          <div class="explain-detailed">${formatExplain(q.rubric)}</div>
        </details>
      ` : ""}

      ${q.source ? `<span class="explain-source">출처 · ${escapeHtml(q.source)}</span>` : ""}
    </div>
  `;
  el.explainArea.innerHTML = html;
  if (typeof window.renderMath === "function") window.renderMath();
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// 해설용 경량 마크다운: **bold**, 자동 문단 분할, 줄바꿈
function formatExplain(s) {
  let t = escapeHtml(s);
  // **bold** → <strong>bold</strong>
  t = t.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  // 자동 문단 분할: 원본에 개행이 거의 없는 긴 문장을 읽기 좋게 쪼갬
  // ". " 뒤에 영문 대문자/한글/⑴⑵⑶/①②③ 같은 새 문장 시작이 오면 문단 나눔
  t = t.replace(/(\.)(\s+)(?=(?:[A-Z가-힣]|⑴|⑵|⑶|⑷|⑸|①|②|③|④|⑤|\*\*|\d+\.|\())/g, "$1\n\n");
  // 두 줄 이상 연속 개행 → 문단 구분
  t = t.replace(/\n{2,}/g, "</p><p>");
  // 단일 개행 → <br>
  t = t.replace(/\n/g, "<br>");
  return `<p>${t}</p>`;
}

// ── 답안 헬퍼 ──────────────────────────────────────────
function getAnswer(qid) { return answers[qid]; }
function setMultiChoice(qid, idx) { answers[qid] = { choice: idx }; }
function setShortAnswer(qid, text) { answers[qid] = { text }; }

// ── 네비게이션 ────────────────────────────────────────
function go(delta) {
  const next = currentIdx + delta;
  if (next < 0 || next >= questions.length) return;
  currentIdx = next;
  persistProgress();
  render();
}

function updateNavStatus() {
  const answeredCount = Object.keys(answers).length;
  el.navStatus.textContent = `답함 ${answeredCount} / ${questions.length}${bookmarks.size ? ` · 🔖 ${bookmarks.size}` : ""}`;
}

el.prevBtn?.addEventListener("click", () => go(-1));
el.nextBtn?.addEventListener("click", () => {
  if (currentIdx === questions.length - 1) handleSubmit();
  else go(1);
});

// ── 북마크 ──────────────────────────────────────────────
el.bookmark?.addEventListener("click", () => {
  const q = questions[currentIdx];
  if (bookmarks.has(q.id)) bookmarks.delete(q.id);
  else bookmarks.add(q.id);
  el.bookmark.classList.toggle("active", bookmarks.has(q.id));
  persistProgress();
  updateNavStatus();
});

// ── 키보드 단축키 ──────────────────────────────────────
document.addEventListener("keydown", (e) => {
  // 입력 필드 포커스 중엔 숫자 키 단축키 비활성
  const target = e.target;
  const isInput = target.tagName === "INPUT" || target.tagName === "TEXTAREA";

  if (e.key === "ArrowLeft" && !isInput) { e.preventDefault(); go(-1); }
  else if (e.key === "ArrowRight" && !isInput) { e.preventDefault(); go(1); }
  else if (e.key === "Enter" && !isInput) {
    e.preventDefault();
    if (currentIdx === questions.length - 1) handleSubmit();
    else go(1);
  }
  else if (e.key.toLowerCase() === "b" && !isInput) {
    e.preventDefault();
    el.bookmark?.click();
  }
  else if (!isInput && /^[1-4]$/.test(e.key)) {
    const q = questions[currentIdx];
    if (q.type === "multiple_choice") {
      const displayIdx = parseInt(e.key, 10) - 1;
      const shuffle = getShuffleMap(q);
      const origIdx = shuffle[displayIdx];
      if (origIdx !== undefined) {
        const container = el.answerArea.querySelector(".choices");
        if (container) handleChoiceClick(q, origIdx, container);
      }
    }
  }
});

// ── 제출 ────────────────────────────────────────────────
function handleSubmit() {
  // 미응답 체크
  const unanswered = questions.filter(q => !answers[q.id]).length;
  if (unanswered > 0) {
    if (!confirm(`미응답 문제가 ${unanswered}개 있습니다. 그래도 제출할까요?`)) return;
  }

  endTime = Date.now();
  const durationSec = getTotalDurationSec();

  // 채점
  const result = scoreSet(questions, answers);
  const wrongQids = collectWrongIds(result);

  // 오답노트 업데이트 (이미 instant 모드에서 진행 중이지만 batch 모드 대응)
  wrongQids.forEach(id => _addWrong(id, subjectId));
  result.perQuestion.filter(p => p.correct).forEach(p => _removeWrong(p.qid, subjectId));

  // 익명 통계 기록: 답한 문항만 (미응답은 제외)
  result.perQuestion.forEach(p => {
    if (answers[p.qid]) tryRecordAttempt(p.qid, p.correct);
  });

  // sessionStorage에 결과 저장
  const payload = {
    setId,
    total: result.total,
    correct: result.correct,
    wrong: result.wrong,
    score100: result.score100,
    durationSec,
    byWeek: result.byWeek,
    wrongQids,
    isReview: reviewMode,
    kind: isWeekly ? "weekly" : "regular",
    week: isWeekly ? weeklyWeek : null,
    weeklyTitle: isWeekly && weeklyMeta ? weeklyMeta.title : null,
  };
  try {
    sessionStorage.setItem("ml-exam:lastResult", JSON.stringify(payload));
  } catch (e) {
    console.error("결과 저장 실패:", e);
  }

  // 세션 클리어
  sessionFinalized = true;
  stopTimer();
  _clearProgress(setId, subjectId);

  // 결과 페이지로 (subject + kind/week 파라미터 보존)
  if (isWeekly) {
    location.href = `result.html?s=${subjectId}&kind=weekly&w=${weeklyWeek}`;
  } else {
    location.href = `result.html?s=${subjectId}&set=${setId}`;
  }
}

// ── 나가기 확인 오버라이드 ────────────────────────────
window.__exam = {
  confirmExit: () => {
    const answered = Object.keys(answers).length;
    const msg = answered > 0
      ? `시험을 중단하고 홈으로 돌아가시겠습니까? (답한 ${answered}문제는 이어 풀기로 저장됩니다)`
      : "시험을 중단하고 홈으로 돌아가시겠습니까?";
    if (confirm(msg)) {
      persistProgress();
      location.href = "index.html";
    }
  }
};

// ── 초기 렌더링 ────────────────────────────────────────
startTimer();
render();

// 정답률 통계 백그라운드 로드 (네트워크 실패해도 UX 영향 없음)
loadStatsForQuestions();

// 디버깅용
window.__examState = { setId, mode, questions, answers, bookmarks, get currentIdx() { return currentIdx; } };
