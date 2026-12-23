// I/O 없는 순수 수학 및 어텐션/학습 계산 모듈
// 주의: 금지 기호를 주석에도 쓰지 않는다.

/**
 * 두 벡터의 내적(같은 칸끼리 곱해 더하기)을 계산한다.
 * @param {number[]} a
 * @param {number[]} b
 * @returns {number}
 */
export function dot(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

/**
 * 수치 안정성을 갖춘 소프트맥스 함수.
 * null 또는 -Infinity 칸은 가림(mask) 처리되어 0이 된다.
 * @param {(number|null)[]} scores
 * @returns {number[]}
 */
export function softmax(scores) {
  const valid = scores.filter((s) => s !== null && Number.isFinite(s));
  if (valid.length === 0) {
    return scores.map(() => 0);
  }
  const maxVal = Math.max(...valid);
  const exps = scores.map((s) => {
    if (s === null || !Number.isFinite(s)) return 0;
    return Math.exp(s - maxVal);
  });
  const sumExp = exps.reduce((acc, v) => acc + v, 0);
  if (sumExp === 0) return scores.map(() => 0);
  return exps.map((e) => e / sumExp);
}

/**
 * 비율(weights)과 값 벡터 목록(values)의 가중평균을 구한다.
 * @param {number[]} weights 길이 n
 * @param {number[][]} values n x d_v
 * @returns {number[]} 길이 d_v
 */
export function weightedSum(weights, values) {
  if (values.length === 0) return [];
  const dim = values[0].length;
  const out = new Array(dim).fill(0);
  for (let i = 0; i < values.length; i++) {
    const w = weights[i] || 0;
    for (let d = 0; d < dim; d++) {
      out[d] += w * values[i][d];
    }
  }
  return out;
}

/**
 * 4절의 한 줄 어텐션 계산을 수행한다.
 * BRIEF 4절에서 설명용으로 반올림한 비율(84%, 11%, 4%)로 섞은 값과
 * 정밀 소프트맥스로 섞은 값을 모두 반환한다.
 * @param {number[]} q 질문 벡터
 * @param {number[][]} kList 이름표 벡터 목록
 * @param {number[][]} vList 해 줄 말 벡터 목록
 * @param {number} [scale=1] 나눌 값 (4절은 1, 5절은 sqrt(64)=8)
 */
export function computeSingleQueryAttention(q, kList, vList, scale = 1) {
  const rawScores = kList.map((k) => dot(q, k));
  const scaledScores = rawScores.map((s) => s / scale);
  const exps = scaledScores.map((s) => Math.exp(s));
  const expSum = exps.reduce((a, b) => a + b, 0);
  const weights = softmax(scaledScores);
  const percentagesRounded = weights.map((w) => Math.round(w * 100));
  const roundedWeights = percentagesRounded.map((p) => p / 100);
  const outputExact = weightedSum(weights, vList);
  const outputFromRoundedWeights = weightedSum(roundedWeights, vList);
  const outputRounded1 = outputExact.map((v) => Math.round(v * 10) / 10);

  return {
    rawScores,
    scaledScores,
    exps,
    expSum,
    weights,
    percentagesRounded,
    outputExact,
    outputFromRoundedWeights,
    outputRounded1
  };
}

/**
 * 벡터 b를 벡터 a 방향으로 정사영(투영)한 스칼라 길이와 투영 벡터를 계산한다.
 * @param {number[]} a 기준 방향 벡터 (예: Q)
 * @param {number[]} b 투영할 벡터 (예: K)
 */
export function projectOnto(a, b) {
  const normSq = dot(a, a);
  if (normSq === 0) {
    return { scalar: 0, projected: a.map(() => 0) };
  }
  const d = dot(a, b);
  const factor = d / normSq;
  const normA = Math.sqrt(normSq);
  return {
    dotProduct: d,
    scalarLength: d / normA,
    projected: a.map((v) => v * factor)
  };
}

/**
 * 2절: 논문 공식 그대로 위치 인코딩 값을 계산한다.
 * PE(pos, 2i) = sin(pos / 10000^(2i/d_model))
 * PE(pos, 2i+1) = cos(pos / 10000^(2i/d_model))
 * @param {number} pos 단어 자리 (0 이상)
 * @param {number} dimIndex 칸 번호 (0 ~ d_model-1)
 * @param {number} [dModel=512]
 * @returns {number}
 */
export function positionalEncoding(pos, dimIndex, dModel = 512) {
  const i = Math.floor(dimIndex / 2);
  const angle = pos / Math.pow(10000, (2 * i) / dModel);
  return dimIndex % 2 === 0 ? Math.sin(angle) : Math.cos(angle);
}

/**
 * 2차원 벡터(길이 2)에 2x2 행렬을 곱한다: y = x * W
 * @param {number[]} x [x0, x1]
 * @param {number[][]} W [[w00, w01], [w10, w11]]
 * @returns {number[]} [y0, y1]
 */
export function matVecMul2D(x, W) {
  return [
    x[0] * W[0][0] + x[1] * W[1][0],
    x[0] * W[0][1] + x[1] * W[1][1]
  ];
}

/**
 * 10절: 2칸짜리 W_Q, W_K에 대한 어텐션 순전파 및 손실(-log(p[targetIndex]))과
 * 해석적 기울기(gradient)를 계산해 경사하강 한 걸음을 수행하는 순수 함수.
 * @param {{
 *   xQuery: number[],
 *   xKeys: number[][],
 *   WQ: number[][],
 *   WK: number[][],
 *   targetIndex: number,
 *   lr?: number
 * }} state
 */
export function stepMiniAttentionTraining(state) {
  const { xQuery, xKeys, WQ, WK, targetIndex, lr = 0.25 } = state;
  const q = matVecMul2D(xQuery, WQ);
  const keys = xKeys.map((xk) => matVecMul2D(xk, WK));
  const scores = keys.map((k) => dot(q, k));
  const probs = softmax(scores);
  const targetProb = Math.max(probs[targetIndex], 1e-12);
  const loss = -Math.log(targetProb);

  // dLoss / dScore_j = probs[j] - (j === targetIndex ? 1 : 0)
  const dScores = probs.map((p, j) => p - (j === targetIndex ? 1 : 0));

  // dLoss / dQ_d = sum_j dScores[j] * K_{j, d}
  const dQ = [0, 0];
  for (let j = 0; j < keys.length; j++) {
    dQ[0] += dScores[j] * keys[j][0];
    dQ[1] += dScores[j] * keys[j][1];
  }

  // dLoss / dK_{j, d} = dScores[j] * Q_d
  const dKeys = dScores.map((ds) => [ds * q[0], ds * q[1]]);

  // W_Q 기울기: q = xQuery * W_Q 이므로 dWQ[r][c] = xQuery[r] * dQ[c]
  const nextWQ = [
    [WQ[0][0] - lr * xQuery[0] * dQ[0], WQ[0][1] - lr * xQuery[0] * dQ[1]],
    [WQ[1][0] - lr * xQuery[1] * dQ[0], WQ[1][1] - lr * xQuery[1] * dQ[1]]
  ];

  // W_K 기울기: k_j = xKeys[j] * W_K 이므로 dWK[r][c] = sum_j xKeys[j][r] * dKeys[j][c]
  const dWK = [
    [0, 0],
    [0, 0]
  ];
  for (let j = 0; j < xKeys.length; j++) {
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        dWK[r][c] += xKeys[j][r] * dKeys[j][c];
      }
    }
  }
  const nextWK = [
    [WK[0][0] - lr * dWK[0][0], WK[0][1] - lr * dWK[0][1]],
    [WK[1][0] - lr * dWK[1][0], WK[1][1] - lr * dWK[1][1]]
  ];

  // 갱신 뒤 상태도 미리 계산
  const nextQ = matVecMul2D(xQuery, nextWQ);
  const nextKeys = xKeys.map((xk) => matVecMul2D(xk, nextWK));
  const nextScores = nextKeys.map((k) => dot(nextQ, k));
  const nextProbs = softmax(nextScores);
  const nextLoss = -Math.log(Math.max(nextProbs[targetIndex], 1e-12));

  return {
    q,
    keys,
    scores,
    probs,
    loss,
    nextWQ,
    nextWK,
    nextQ,
    nextKeys,
    nextScores,
    nextProbs,
    nextLoss
  };
}
