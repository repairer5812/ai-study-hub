// subjects/sl.js — 통계적학습개론 (2026-2학기)
//
// 텍스트마이닝(tm.js)처럼 중간(00~04강)과 기말(05~08강) 통합 노트를 범위별로 연다.
// 허브 카드의 두 버튼은 hubButtons, 과목 화면의 카드는 scopes 가 정한다.
//
// 장표와 쪽별 해설(sl/slides/)은 중간(01~04강)과 기말(05~08강) 묶음에 한 장씩 둔다. 만드는 법은 tools/sl_slides/README.md.
//
// 중간고사 때 만든 시험 준비 화면 세 가지는 중간고사 묶음의 카드로 남긴다.
//   map.html       개념 지도 (00~04강 개념만 있다)
//   paper.html     화면에서 선택하는 모의시험 (자동 채점, 계산과 서술은 자기 채점)
//   practice.html  주제별 문제
// 세 화면의 내용은 notes/sl/_prep/ 의 마크다운이 원본이고, `node tools/build-prep.mjs sl` 이 notes/sl/prep.json 으로 묶는다.
// prep.version 은 손으로 고치지 않는다. 묶을 때 tools/build-prep.mjs 가 내용 해시로 채운다(모든 화면의 ?v= 와 같은 값).
// prep.hideList 가 true 면 과목 화면에 시험 준비 목록을 따로 그리지 않는다(위 scopes 카드로 연다).

export const META = {
  id: "sl",
  title: "통계적학습개론",
  subtitle: "중간 00~04강, 기말 05~08강",
  emoji: "📈",
  color: "#8b1538",
  available: true,
  hasExam: true,
  examType: null,
  sets: [],          // 정기고사 엔진용 세트 없음
  weekCount: 0,
  noteIndex: [],
  hubButtons: {
    left: { label: "중간고사", href: "sl/midterm/" },
    right: { label: "기말고사", href: "sl/final/" },
  },
  scopeHeading: "중간고사 / 기말고사",
  scopeDesc: "중간(00~04강)과 기말(05~08강) 통합 노트를 범위별로 엽니다.",
  scopeGroups: {
    mid: "🟦 중간고사 (00~04강)",
    fin: "🟥 기말고사 (05~08강)",
  },
  scopes: [
    {
      exam: "midterm",
      label: "00~04강",
      title: "중간 통합 노트",
      desc: "강의 장표와 녹음 전사를 강의 순서대로 엮은 노트, 강의별 핵심 암기",
      href: "sl/midterm/",
      meta: "00~04강",
    },
    {
      exam: "midterm",
      label: "예상문제",
      title: "예상 문제 모아보기",
      desc: "01~04강 강의별 예상 문제를 한곳에 모았습니다",
      href: "sl/midterm/#exam-all",
      meta: "35문항",
    },
    {
      exam: "midterm",
      label: "유도",
      title: "유도 뼈대 모아보기",
      desc: "경험적 리스크, MLE와 MAP, 정규방정식, 로지스틱 그래디언트 유도",
      href: "sl/midterm/#ap-유도-뼈대-모아보기",
      meta: "유도",
    },
    {
      exam: "midterm",
      label: "장표",
      title: "장표와 쪽별 해설",
      desc: "01~04강 장표를 왼쪽에, 쪽별 해설을 오른쪽에 두고 읽는 페이지",
      href: "sl/slides/#mid",
      meta: "01~04강",
    },
    {
      exam: "midterm",
      label: "지도",
      title: "개념 지도",
      desc: "00~04강 개념을 한 줄기에서 가지 치는 순서로 다시 세웁니다. 개념마다 확인 질문이 있습니다",
      href: "map.html?s=sl",
      meta: "56개념",
    },
    {
      exam: "midterm",
      label: "시험",
      title: "모의시험: 필수 핵심",
      desc: "과제 1, 2와 출제 예고, 강조 내용을 모은 14문항. 선택형은 자동 채점",
      href: "paper.html?s=sl&set=midterm-1",
      meta: "90분, 100점",
    },
    {
      exam: "midterm",
      label: "연습",
      title: "주제별 문제",
      desc: "약한 가지만 골라 풉니다. 형식별로 걸러 볼 수 있습니다",
      href: "practice.html?s=sl",
      meta: "연습",
    },
    {
      exam: "midterm",
      label: "기초",
      title: "Preliminaries 복습노트",
      desc: "Topic 1의 확률, 선형대수, projection, 미분을 복습 순서대로 묶은 노트",
      href: "https://repairer5812.github.io/공부/stat-learning/preliminaries/",
      meta: "노트",
    },
    {
      exam: "final",
      label: "05~08강",
      title: "기말 통합 노트",
      desc: "분류 성능 평가, 편향과 분산, 생존 분석, 생성 모델",
      href: "sl/final/",
      meta: "05~08강",
    },
    {
      exam: "final",
      label: "모의고사",
      title: "기말 모의고사",
      desc: "05~07강 범위 5문항, 풀이와 채점 기준 포함",
      href: "sl/final/#mock-top",
      meta: "60분, 100점",
    },
    {
      exam: "final",
      label: "예상문제",
      title: "예상 문제 모아보기",
      desc: "05~08강 강의별 예상 문제를 한곳에 모았습니다",
      href: "sl/final/#exam-all",
      meta: "22문항",
    },
    {
      exam: "final",
      label: "유도",
      title: "유도 뼈대 모아보기",
      desc: "AUROC 순위 해석, 편향과 분산 분해, 검열 자료의 우도, 지수 회귀",
      href: "sl/final/#ap-유도-뼈대-모아보기",
      meta: "유도",
    },
    {
      exam: "final",
      label: "장표",
      title: "장표와 쪽별 해설",
      desc: "05~08강 장표를 왼쪽에, 쪽별 해설을 오른쪽에 두고 읽는 페이지",
      href: "sl/slides/#fin",
      meta: "05~08강",
    },
    {
      exam: "final",
      label: "과제",
      title: "과제4 복습",
      desc: "로지스틱 회귀 (a)~(h)를 문제, 풀이, 설명 순서로. 기울기 유도, GD와 NAGD, 다항 특성, L1과 L2 규제",
      href: "sl/hw4/",
      meta: "8문항",
    },
  ],
  prep: {
    version: "898ec29e67",
    map: true,
    practice: true,
    hideList: true,
    // 없앤 회차의 옛 링크는 남은 회차로 넘긴다.
    retiredSets: { "midterm-2": "midterm-1", "midterm-3": "midterm-1" },
    exams: [
      { set: "midterm-1", title: "모의시험: 필수 핵심", minutes: 90, points: 100, desc: "시험에 포함되는 과제 1·2와 출제 예고·강조 내용을 모은 14문항입니다. 90분·100점입니다." },
    ],
  },
};

export function getSetQuestions(_setId) { return []; }
export function getAllQuestions()        { return []; }
