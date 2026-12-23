// 논문 수치와 설명용 예시 값을 한곳에 모은 데이터 모듈
// 주의: 본문과 코드 어디에도 금지 기호를 쓰지 않는다.

export const COLORS = {
  bg: "#FAF7F1",
  panel: "#FFFFFF",
  ink: "#1E232B",
  muted: "#667085",
  q: "#E07A2E", // 질문(Q) 주황
  k: "#2E6FD8", // 이름표(K) 파랑
  v: "#2E9E5B", // 해 줄 말(V) 초록
  neutral: "#8E9BAE",
  highlight: "#FFB347",
  mask: "#2C3038",
  heads: [
    "#E07A2E",
    "#2E6FD8",
    "#2E9E5B",
    "#C94A6A",
    "#8C52CC",
    "#D9A426",
    "#239B9B",
    "#5A6B82"
  ]
};

// 논문 원본 수치 ("Attention Is All You Need", 2017)
export const PAPER_DATA = {
  year: 2017,
  d_model: 512,
  h: 8,
  d_k: 64,
  d_v: 64,
  sqrt_dk: 8,
  d_ff: 2048,
  N: 6,
  dropout: 0.1,
  label_smoothing: 0.1,
  warmup_steps: 4000,
  vocab_ende: 37000,
  vocab_enfr: 32000,
  ende_pairs_man: 450,
  gpus_p100: 8,
  base_train_hours: 12,
  big_train_days: 3.5,
  bleu_ende_base: 27.3,
  bleu_ende_big: 28.4,
  bleu_ende_prev_best: 26.36,
  bleu_enfr_base: 38.1,
  bleu_enfr_big: 41.8,
  base_params_m: 65,
  big_params_m: 213
};

// 0절: 순환 신경망 대 트랜스포머 거리 비교
export const SEC0_DATA = {
  totalWords: 50,
  rnnSteps: 49,
  attnSteps: 1,
  sampleWords: ["배를", "타고", "멀리", "푸른", "바다로", "나아가", "항해를", "마치고", "항구로", "갔다"]
};

// 1절: 단어 표 E 예시 값 (번호 자체는 이웃이어도 뜻이 무관함)
export const SEC1_VOCAB_EXAMPLE = {
  isExample: true,
  rows: [
    { id: 4519, token: "밥", preview: [0.3, -0.1, 0.7, 0.2, -0.4, 0.5, 0.1, -0.3] },
    { id: 4520, token: "배가", preview: [0.1, 0.4, -0.2, 0.6, 0.1, -0.5, 0.3, 0.2] },
    { id: 4521, token: "배", preview: [0.5, 0.5, 0.2, -0.3, 0.7, 0.4, -0.2, 0.6], highlight: true },
    { id: 4522, token: "백", preview: [-0.4, 0.2, 0.1, -0.6, 0.3, 0.2, -0.1, -0.5] },
    { id: 4523, token: "뱀", preview: [0.0, -0.6, 0.3, 0.4, -0.2, -0.4, 0.5, -0.1] }
  ]
};

// 2절: 위치 인코딩 관찰용 칸 번호
export const SEC2_PE_DIMS = [
  { dim: 0, i: 0, kind: "sin", color: "#E07A2E", label: "칸 0 (초침)" },
  { dim: 100, i: 50, kind: "sin", color: "#2E6FD8", label: "칸 100 (분침)" },
  { dim: 200, i: 100, kind: "sin", color: "#2E9E5B", label: "칸 200 (시침)" }
];

// 3절: 교실 비유 문장
export const SEC3_CLASSROOM = {
  sentence: ["배를", "타고", "바다로", "갔다"],
  roles: [
    { word: "배를", q: "내 뜻을 정하려면 동사 단서가 필요해", k: "명사, 여러 뜻 후보", v: "배(탈것, 과일, 몸 평균)" },
    { word: "타고", q: "무엇을 탔는지 목적어를 찾자", k: "탈것과 어울리는 동사 단서", v: "탑승, 항해, 이동 정보" },
    { word: "바다로", q: "어디로 가는지 동사를 찾자", k: "장소, 물, 항해 단서", v: "해양, 수면, 방향 정보" },
    { word: "갔다", q: "주어와 목적지 단서를 찾자", k: "이동 종결 동사 단서", v: "출발과 도착 동작 정보" }
  ]
};

// 4절: 어텐션 한 줄 계산 ("배" 예시, BRIEF 지정 숫자)
export const SEC4_ATTENTION_CASES = {
  ship: {
    title: "배를 타고 바다로 갔다 (예시 값)",
    targetWord: "배",
    axes: ["탈것 관련 (첫째 칸)", "음식 관련 (둘째 칸)"],
    q: [1, 1],
    words: ["타고", "바다로", "갔다"],
    k: [
      [3, 0],
      [1, 0],
      [0, 0]
    ],
    v: [
      [1, 0],
      [0.5, 0],
      [0, 0]
    ],
    expectedScores: [3, 1, 0],
    expectedExpApprox: [20.1, 2.7, 1.0],
    expectedExpSumApprox: 23.8,
    expectedPctRounded: [84, 11, 4],
    expectedOutputRounded: [0.9, 0.0],
    conclusion: "받은 정보 (0.9, 0)을 더해 탈것인 배 쪽으로 기운다."
  },
  fruit: {
    title: "배를 깎아 먹었다 (대칭 예시 값)",
    targetWord: "배",
    axes: ["탈것 관련 (첫째 칸)", "음식 관련 (둘째 칸)"],
    q: [1, 1],
    words: ["깎아", "먹었다", "어제"],
    k: [
      [0, 3],
      [0, 1],
      [0, 0]
    ],
    v: [
      [0, 1],
      [0, 0.5],
      [0, 0]
    ],
    expectedScores: [3, 1, 0],
    expectedExpApprox: [20.1, 2.7, 1.0],
    expectedExpSumApprox: 23.8,
    expectedPctRounded: [84, 11, 4],
    expectedOutputRounded: [0.0, 0.9],
    conclusion: "받은 정보 (0, 0.9)를 더해 과일인 배 쪽으로 기운다."
  }
};

// 5절: sqrt(d_k) = 8 로 나누기 예시 값
export const SEC5_SCALING = {
  isExample: true,
  d_k: 64,
  sqrt_dk: 8,
  words: ["타고", "바다로", "갔다"],
  rawScores: [16, 8, 0],
  scaledScores: [2, 1, 0]
};

// 7절: 멀티 헤드 8관점 예시 값
export const SEC7_HEADS = [
  { id: 1, name: "헤드 1: 어떤 동작과 연결되나", color: "#E07A2E", weights: [0.08, 0.78, 0.10, 0.04] },
  { id: 2, name: "헤드 2: 어디로 향하나(장소)", color: "#2E6FD8", weights: [0.07, 0.12, 0.72, 0.09] },
  { id: 3, name: "헤드 3: 문장 끝 서술어는 무엇인가", color: "#2E9E5B", weights: [0.06, 0.14, 0.12, 0.68] },
  { id: 4, name: "헤드 4: 자기 자신과 이웃 단어 확인", color: "#C94A6A", weights: [0.62, 0.28, 0.06, 0.04] },
  { id: 5, name: "헤드 5: 이동 수단과 경로 묶기", color: "#8C52CC", weights: [0.15, 0.45, 0.35, 0.05] },
  { id: 6, name: "헤드 6: 동작의 순서 파악", color: "#D9A426", weights: [0.10, 0.48, 0.12, 0.30] },
  { id: 7, name: "헤드 7: 목적어와 동사 호응", color: "#239B9B", weights: [0.22, 0.64, 0.08, 0.06] },
  { id: 8, name: "헤드 8: 문장 전체 문맥 고르게 보기", color: "#5A6B82", weights: [0.26, 0.28, 0.25, 0.21] }
];

// 8절: 6층을 오르며 질문과 뜻이 구체화되는 단계 (탈것 농도는 설명용 예시 값)
export const SEC8_LAYERS = [
  { layer: 1, shipRatio: 0.35, note: "[예시 값: 탈것 농도 35%] 1층: 주변 동사(타고)를 보고 탈것 뜻으로 기울기 시작" },
  { layer: 2, shipRatio: 0.55, note: "[예시 값: 탈것 농도 55%] 2층: 이미 탈것 정보를 가진 채 어디로 가는 배인지 질문" },
  { layer: 3, shipRatio: 0.70, note: "[예시 값: 탈것 농도 70%] 3층: 바다로와 결합해 바다를 달리는 선박으로 구체화" },
  { layer: 4, shipRatio: 0.82, note: "[예시 값: 탈것 농도 82%] 4층: 갔다와 결합해 과거 항해 사건의 이동 수단으로 정리" },
  { layer: 5, shipRatio: 0.91, note: "[예시 값: 탈것 농도 91%] 5층: 문장 전체 역할(목적어, 탑승 대상) 확정" },
  { layer: 6, shipRatio: 0.98, note: "[예시 값: 탈것 농도 98%] 6층: 디코더가 ship으로 번역하기 좋은 최종 문맥 벡터 완성" }
];

// 9절: 인코더와 디코더 어텐션 세 가지 (BRIEF 지정 교차 어텐션 비율 포함)
export const SEC9_ATTENTIONS = {
  isExample: true,
  src: ["배를", "타고", "바다로", "갔다"],
  tgt: ["We", "took", "a", "ship", "to", "the", "sea"],
  // 교차 어텐션 예시 값: ship->배를 90%, sea->바다로 92%, took->타고 74%, We->갔다 79%
  crossWeights: [
    [0.05, 0.12, 0.04, 0.79], // We -> 갔다 79%
    [0.08, 0.74, 0.04, 0.14], // took -> 타고 74%
    [0.62, 0.24, 0.08, 0.06], // a -> 배를 62%
    [0.90, 0.06, 0.02, 0.02], // ship -> 배를 90%
    [0.04, 0.08, 0.72, 0.16], // to -> 바다로 72%
    [0.04, 0.04, 0.84, 0.08], // the -> 바다로 84%
    [0.02, 0.03, 0.92, 0.03]  // sea -> 바다로 92%
  ],
  encSelfWeights: [
    [0.14, 0.68, 0.11, 0.07],
    [0.52, 0.18, 0.12, 0.18],
    [0.08, 0.21, 0.16, 0.55],
    [0.21, 0.15, 0.49, 0.15]
  ],
  decMaskedWeights: [
    [1.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00],
    [0.68, 0.32, 0.00, 0.00, 0.00, 0.00, 0.00],
    [0.20, 0.52, 0.28, 0.00, 0.00, 0.00, 0.00],
    [0.12, 0.48, 0.24, 0.16, 0.00, 0.00, 0.00],
    [0.10, 0.35, 0.05, 0.38, 0.12, 0.00, 0.00],
    [0.06, 0.14, 0.04, 0.22, 0.38, 0.16, 0.00],
    [0.05, 0.12, 0.03, 0.20, 0.28, 0.18, 0.14]
  ]
};

// 10절: 작은 지도학습 시뮬레이션 초기값 (예시 값)
export const SEC10_TRAIN_INIT = {
  isExample: true,
  words: ["타고", "바다로", "갔다"],
  targetIndex: 0, // 정답: "타고"에 가장 높은 주목 비율을 주어야 ship으로 올바르게 번역
  xQuery: [1.0, 0.8], // "배"의 입력 벡터 (2칸 예시)
  xKeys: [
    [1.2, -0.4], // 타고
    [0.3, 0.5],  // 바다로
    [-0.8, 1.1]  // 갔다
  ],
  // 처음에는 임의 값이라 "갔다"(2번 인덱스)를 가장 크게 듣는 상태
  initWQ: [
    [-0.5, 0.4],
    [0.3, 0.8]
  ],
  initWK: [
    [0.6, -0.4],
    [-0.5, 0.9]
  ]
};

// 11절: 결과(논문 표 2 BLEU 값)와 약점(n^2 점수 칸 수)
export const SEC11_DATA = {
  bleuComparison: [
    {
      model: "GNMT+RL (단일 모델)",
      ende: 24.6,
      enfr: 39.92,
      kind: "prev"
    },
    {
      model: "ConvS2S 앙상블",
      ende: 26.36,
      enfr: 41.29,
      kind: "prev"
    },
    {
      model: "Transformer 기본",
      ende: 27.3,
      enfr: 38.1,
      kind: "ours_base"
    },
    {
      model: "Transformer 큰 모델",
      ende: 28.4,
      enfr: 41.8,
      kind: "ours_big"
    }
  ],
  nSquaredPoints: [
    { n: 10, cells: 100, label: "10단어: 100칸" },
    { n: 100, cells: 10000, label: "100단어: 1만 칸" },
    { n: 1000, cells: 1000000, label: "1,000단어: 100만 칸" },
    { n: 10000, cells: 100000000, label: "10,000단어: 1억 칸" }
  ]
};

// 12절: 이후 흐름 연표
export const SEC12_TIMELINE = [
  { year: "2014", name: "Bahdanau 어텐션", shortTag: "보조 어텐션", arch: "rnn_attn", desc: "순환 신경망을 돕는 보조 장치로 어텐션 첫 등장" },
  { year: "2017-06", name: "Transformer", shortTag: "인코더+디코더", arch: "enc_dec", desc: "순환 신경망 없이 어텐션만으로 인코더 6층, 디코더 6층 구성" },
  { year: "2018-06", name: "GPT-1", shortTag: "디코더만", arch: "dec_only", desc: "디코더만 사용, 가림 셀프 어텐션으로 다음 단어 맞히기(자기지도학습)" },
  { year: "2018-10", name: "BERT", shortTag: "인코더만", arch: "enc_only", desc: "인코더만 사용, 양방향 셀프 어텐션으로 가린 단어 맞히기(자기지도학습)" }
];
