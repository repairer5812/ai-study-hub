// subjects/tm.js — 텍스트마이닝. 정기고사 엔진을 쓰지 않고, 중간(1~8강)과 기말(9~13강) 노트를 고른다.
const ICON = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M5 2.5h9l4.5 4.5v4M14 2.5V7h4.5M5 2.5v19h7"/><path d="M8 11h6M8 15h3"/><circle cx="16.5" cy="16.5" r="3.5"/><path d="m19 19 2.5 2.5"/></svg>`;

export const META = {
  id: "tm",
  title: "텍스트마이닝",
  subtitle: "중간 1~8강 · 기말 9~13강",
  emoji: ICON,
  color: "#8b1538",
  available: true,
  hasExam: true,
  examType: null,
  sets: [],
  weekCount: 0,
  noteIndex: [],
  scopes: [
    {
      exam: "midterm",
      label: "중간",
      title: "중간고사",
      desc: "1~8강 핵심 정리, 연습문제, 최종 모의고사 40문항, 서술형 10문항",
      href: "tm/midterm/",
    },
    {
      exam: "final",
      label: "기말",
      title: "기말고사",
      desc: "9~13강 통합 노트. 11강 LLM Enhanced IR은 범위 밖입니다.",
      href: "tm/final/index.html#전체-흐름-한눈에-보기",
    },
  ],
};

export function getSetQuestions(_setId) { return []; }
export function getAllQuestions() { return []; }
