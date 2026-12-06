// subjects/tm.js — 텍스트마이닝. 정기고사 엔진을 쓰지 않고, 중간(1~8강)과 기말(9~13강) 통합 노트를 범위별로 연다.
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
  hubButtons: {
    left: { label: "중간고사", href: "tm/midterm/" },
    right: { label: "기말고사", href: "tm/final/" },
  },
  scopeHeading: "중간고사 / 기말고사",
  scopeDesc: "중간(1~8강)과 기말(9~13강) 통합 노트를 범위별로 엽니다.",
  scopeGroups: {
    mid: "🟦 중간고사 (1~8강)",
    fin: "🟥 기말고사 (9~13강)",
  },
  scopes: [
    {
      exam: "midterm",
      label: "1~8강",
      title: "핵심 통합 노트",
      desc: "1~8강 개념 연결, 수치 예제, 단원별 즉시 채점 연습문제",
      href: "tm/midterm/",
      meta: "1~8강",
    },
    {
      exam: "midterm",
      label: "모의고사",
      title: "최종 모의고사 40",
      desc: "객관식 32 + OX 8 즉시 채점, 오답 필터, 점수 집계",
      href: "tm/midterm/#final-exam",
      meta: "40문항",
    },
    {
      exam: "midterm",
      label: "서술형",
      title: "서술형 연습 10",
      desc: "기출 제보 포함 핵심 개념 비교·수식 서술형 모범 답안",
      href: "tm/midterm/#essay-practice",
      meta: "10문항",
    },
    {
      exam: "midterm",
      label: "보강",
      title: "취약 보강 문제",
      desc: "정의와 경계 조건을 점검하는 보강 객관식 16문항",
      href: "tm/midterm/#targeted-practice",
      meta: "16문항",
    },
    {
      exam: "final",
      label: "9~13강",
      title: "기말 통합 노트",
      desc: "9~13강 단권화 본문, 비교표·용어집, 예상 문제 포함",
      href: "tm/final/",
      meta: "9~13강",
    },
    {
      exam: "final",
      label: "검색·LTR",
      title: "9~11강 검색·랭킹",
      desc: "BM25, 밀집 검색, Plackett–Luce Top-K 기출 3유형, 다단계 랭킹",
      href: "tm/final/#09강--검색-1-어휘-기반-검색과-평가",
      meta: "9~11강",
    },
    {
      exam: "final",
      label: "그래프·부록",
      title: "12~13강 GNN·부록",
      desc: "엔티티 관계, GCN·GAT·Over-smoothing, 통합 비교표·핵심 용어",
      href: "tm/final/#12강--관계-활용-1-엔티티-관계와-그래프-모델링",
      meta: "12~13강",
    },
    {
      exam: "final",
      label: "예상문제",
      title: "예상 문제 모아보기",
      desc: "9~13강 단원별 예상 문제 39문항 + Plackett–Luce 기출 3유형 한눈에 보기",
      href: "tm/final/#exam-all",
      meta: "42문항",
    },
  ],
};

export function getSetQuestions(_setId) { return []; }
export function getAllQuestions() { return []; }
