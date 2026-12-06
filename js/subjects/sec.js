// subjects/sec.js — 인공지능 보안기술 (2~14강 통합 노트)
export const META = {
  id: "sec",
  leaderboard: true,     // 랭킹(Firestore)에 점수를 올린다. firestore.rules 의 과목 목록과 같아야 한다.
  title: "인공지능 보안기술",
  subtitle: "중간 2~7강 · 기말 9~14강 통합 노트",
  emoji: "🔒",
  color: "#8B4C1A",
  available: true,
  hasExam: true,
  examType: null,
  sets: [],
  weekCount: 0,
  noteIndex: [],
  hubButtons: {
    left: { label: "📖 통합 노트", href: "sec/" },
    right: { label: "🗂️ 범위별 보기", href: "subject.html?s=sec" },
  },
  scopeHeading: "범위별 통합 노트",
  scopeDesc: "주차별 본문, 시각화 도식, 비교표와 핵심 예상 문제 12선으로 바로 이동합니다.",
  scopeGroups: {
    mid: "🟦 중간 범위 (2–7강)",
    fin: "🟥 기말 범위 (9–14강)",
  },
  scopes: [
    {
      exam: "midterm",
      label: "전체",
      title: "통합 노트 개요",
      desc: "전체 커리큘럼 지도, 주차별 요약표, 추천 학습 순서",
      href: "sec/",
      meta: "2–14강",
    },
    {
      exam: "midterm",
      label: "2–3강",
      title: "적대적 공격·위협",
      desc: "Threat Model, FGSM·PGD·C&W, Transferability, Trojan·Jailbreak",
      href: "sec/#w02",
      meta: "공격·위협",
    },
    {
      exam: "midterm",
      label: "4강",
      title: "사고 모델·복잡계",
      desc: "Heinrich·FMEA·Swiss Cheese·Bow-Tie와 STAMP(STPA·CAST)",
      href: "sec/#w04",
      meta: "STAMP",
    },
    {
      exam: "midterm",
      label: "5–7강",
      title: "방어·인증·블랙스완",
      desc: "Gradient Obfuscation, AT·AutoAttack, Randomized Smoothing, 분포 변화",
      href: "sec/#w05",
      meta: "방어·인증",
    },
    {
      exam: "final",
      label: "9강",
      title: "불확실성·신규성",
      desc: "Aleatoric/Epistemic, Calibration·ECE, Temperature Scaling, AUROC·AUPR",
      href: "sec/#w09",
      meta: "ECE·OOD",
    },
    {
      exam: "final",
      label: "10–11강",
      title: "이상 탐지·OOD",
      desc: "MSP·Mahalanobis·ViM·VOS, RotNet·CSI, PatchCore·CLIP Zero-shot",
      href: "sec/#w10",
      meta: "점수·탐지",
    },
    {
      exam: "final",
      label: "12강",
      title: "생성형 AI·저작권",
      desc: "GAN·Diffusion 저작권 침해와 적대적 섭동 기반 콘텐츠 보호",
      href: "sec/#w12",
      meta: "저작권·보호",
    },
    {
      exam: "final",
      label: "13–14강",
      title: "정렬·DPO·예상문제",
      desc: "SFT·RLHF(PPO)·DPO·GRPO 비교와 핵심 예상 문제 12선",
      href: "sec/#w13",
      meta: "정렬·12선",
    },
  ],
};

export function getSetQuestions(_setId) { return []; }
export function getAllQuestions()        { return []; }
