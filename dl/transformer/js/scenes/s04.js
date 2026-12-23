// 4절: 어텐션 한 줄 계산 ("배" 예시: 정면 직교 카메라, 단계별 필수 요소만 표시, 수동 이름표 배치, 350줄 이하)
import * as THREE from "three";
import { COLORS, SEC4_ATTENTION_CASES } from "../data.js";
import { computeSingleQueryAttention, projectOnto } from "../math.js";
import {
  createSceneContext,
  makeTextSprite,
  makeBox,
  makeSphere,
  makeArrow3D,
  makeCylinderLink,
  clearGroup
} from "./common.js";

const STEP_DESCRIPTIONS = [
  "1단계 (Q와 K 화살표 놓기): 가로축은 탈것 칸, 세로축은 음식 칸(예시 값). 정면 직교 화면에서 배의 질문 Q=(1, 1)은 정확히 45도 방향을 가리킨다.",
  "2단계 (투영 점수 계산): 같은 칸끼리 곱해 더하면 점수 3, 1, 0이 나온다. 그림의 점은 각 K를 Q 방향으로 내린 그림자이고, 그림자가 길수록 점수가 크다(점수 = 그림자 길이 × Q 길이).",
  "3단계 (소프트맥스 비율 막대): 점수 3, 1, 0을 소프트맥스(e^3=20.1, e^1=2.7, e^0=1.0, 합 23.8)에 넣어 오른쪽 비율 막대 84%, 11%, 4%를 만든다.",
  "4단계 (V 화살표 비율 합산과 이동): 해 줄 말 V 화살표를 비율(84%, 11%, 4%)만큼 줄여 이어 붙이고 배 점이 0.9만큼 해당 축으로 이동한다."
];

export function initScene04(canvas, ui) {
  const ctx = createSceneContext(canvas, {
    cameraType: "orthographic",
    orthoWidth: 13.0,
    orthoHeight: 6.4,
    cameraPos: [0, 1.4, 10],
    target: [0, 1.4, 0],
    grid: false
  });

  const stageGroup = new THREE.Group();
  ctx.scene.add(stageGroup);

  let mode = "ship"; // 'ship' | 'fruit'
  let stepIndex = 0; // 1단계(index 0)부터 시작하며 단계별로 필요한 요소만 표시

  function addLabel(text, pos, opts = {}) {
    const sp = makeTextSprite(text, opts);
    sp.position.set(...pos);
    stageGroup.add(sp);
    return sp;
  }

  function drawPlaneGrid(ox, oy, unitLen, maxUnits) {
    for (let u = 1; u <= maxUnits; u++) {
      const d = u * unitLen;
      stageGroup.add(makeCylinderLink([ox + d, oy, -0.06], [ox + d, oy + maxUnits * unitLen, -0.06], 0.014, "#DFD7C8", 0.85));
      stageGroup.add(makeCylinderLink([ox, oy + d, -0.06], [ox + maxUnits * unitLen, oy + d, -0.06], 0.014, "#DFD7C8", 0.85));
    }
    const axisLen = maxUnits * unitLen + 0.55;
    stageGroup.add(makeArrow3D([ox, oy, -0.02], [ox + axisLen, oy, -0.02], "#5A6475", 0.04));
    stageGroup.add(makeArrow3D([ox, oy, -0.02], [ox, oy + axisLen, -0.02], "#5A6475", 0.04));
    addLabel("가로: 탈것 칸", [ox + axisLen - 0.1, oy - 0.56, 0], { scale: 0.48 });
    addLabel("세로: 음식 칸", [ox + 0.25, oy + axisLen + 0.42, 0], { scale: 0.48 });
  }

  function drawRatioBars(data, calc, oy) {
    const barBaseX = 1.95;
    const barSpacing = 1.65;
    addLabel("비율 막대 (84%, 11%, 4%)", [barBaseX + barSpacing, oy + 3.95, 0], {
      bgColor: "#1E232B",
      color: "#FFFFFF",
      scale: 0.52
    });
    stageGroup.add(makeCylinderLink([barBaseX - 0.65, oy, 0], [barBaseX + barSpacing * 2 + 0.65, oy, 0], 0.025, "#8E9BAE", 1));

    data.words.forEach((w, i) => {
      const pct = calc.percentagesRounded[i];
      const bh = Math.max(0.14, (pct / 100) * 2.8);
      const bx = barBaseX + i * barSpacing;
      const bar = makeBox(0.72, bh, 0.45, COLORS.k);
      bar.position.set(bx, oy + bh / 2, 0);
      stageGroup.add(bar);

      addLabel(`${pct}%`, [bx, oy + bh + 0.42, 0.1], {
        bgColor: i === 0 ? COLORS.k : "#FFFFFF",
        color: i === 0 ? "#FFFFFF" : COLORS.k,
        borderColor: COLORS.k,
        scale: 0.5
      });
      addLabel(w, [bx, oy - 0.52, 0.1], { scale: 0.48 });
    });
  }

  function rebuild() {
    clearGroup(stageGroup);
    const data = SEC4_ATTENTION_CASES[mode];
    const calc = computeSingleQueryAttention(data.q, data.k, data.v, 1);
    const isShip = mode === "ship";
    // 1~2단계는 평면만 보이므로 가운데 쪽에 넓게 배치, 3~4단계는 오른쪽 막대와 분리해 왼쪽에 배치
    const ox = stepIndex <= 1 ? -2.25 : -4.35;
    const oy = -0.35;
    const scaleXY = 1.15;

    if (stepIndex === 0) {
      // 1단계: Q 화살표와 K 화살표 3개만 표시
      drawPlaneGrid(ox, oy, scaleXY, 3);
      const qEnd = [ox + data.q[0] * scaleXY, oy + data.q[1] * scaleXY, 0.08];
      stageGroup.add(makeArrow3D([ox, oy, 0.08], qEnd, COLORS.q, 0.075));
      addLabel("배 Q(1, 1)", isShip ? [qEnd[0] + 0.45, qEnd[1] + 0.55, 0.15] : [qEnd[0] + 1.25, qEnd[1] + 0.08, 0.15], {
        bgColor: COLORS.q,
        color: "#FFFFFF",
        scale: 0.52
      });

      // 높낮이(Y)와 좌우(X)를 모두 서로 다르게 정해 모바일 390px에서도 절대 겹치지 않게 함
      const kLabelPos = isShip
        ? [
            [ox + 3 * scaleXY + 0.45, oy + 0.55, 0.12], // 타고 K(3,0): 화살표 끝 위
            [ox + 1 * scaleXY - 0.15, oy - 0.56, 0.12], // 바다로 K(1,0): 화살표 끝 아래
            [ox - 1.35, oy + 0.42, 0.12] // 갔다 K(0,0): 원점 왼쪽 위
          ]
        : [
            [ox + 1.35, oy + 3 * scaleXY - 0.05, 0.12], // 깎아 K(0,3): 화살표 끝 오른쪽
            [ox - 1.45, oy + 1 * scaleXY + 0.15, 0.12], // 먹었다 K(0,1): 화살표 끝 왼쪽
            [ox - 1.25, oy - 0.56, 0.12] // 어제 K(0,0): 원점 왼쪽 아래
          ];

      data.words.forEach((w, i) => {
        const kv = data.k[i];
        const yOff = isShip && i === 1 ? 0.09 : 0;
        const xOff = !isShip && i === 1 ? 0.09 : 0;
        const kEnd = [ox + kv[0] * scaleXY + xOff, oy + kv[1] * scaleXY + yOff, 0.04];
        if (kv[0] !== 0 || kv[1] !== 0) {
          stageGroup.add(makeArrow3D([ox + xOff, oy + yOff, 0.04], kEnd, COLORS.k, 0.065));
        } else {
          const zeroDot = makeSphere(0.15, COLORS.k);
          zeroDot.position.set(ox, oy, 0.06);
          stageGroup.add(zeroDot);
        }
        addLabel(`${w} K(${kv[0]},${kv[1]})`, kLabelPos[i], { color: COLORS.k, borderColor: COLORS.k, scale: 0.48 });
      });
    } else if (stepIndex === 1) {
      // 2단계: 투영 길이와 점수(3, 1, 0) 표시
      drawPlaneGrid(ox, oy, scaleXY, 3);
      stageGroup.add(makeCylinderLink([ox, oy, 0.02], [ox + 1.85 * scaleXY, oy + 1.85 * scaleXY, 0.02], 0.022, COLORS.q, 0.45));
      const qEnd = [ox + data.q[0] * scaleXY, oy + data.q[1] * scaleXY, 0.08];
      stageGroup.add(makeArrow3D([ox, oy, 0.08], qEnd, COLORS.q, 0.07));
      addLabel("Q(1, 1)", [isShip ? qEnd[0] + 1.05 : qEnd[0] - 0.95, isShip ? qEnd[1] - 0.08 : qEnd[1] + 0.6, 0.15], {
        bgColor: COLORS.q,
        color: "#FFFFFF",
        scale: 0.48
      });

      const scorePos = isShip
        ? [
            [ox + 0.85, oy + 2.45, 0.15],
            [ox - 0.75, oy + 1.38, 0.15],
            [ox - 1.35, oy + 0.42, 0.15]
          ]
        : [
            [ox + 2.65, oy + 2.05, 0.15],
            [ox + 1.85, oy + 0.65, 0.15],
            [ox - 1.25, oy - 0.56, 0.15]
          ];

      data.words.forEach((w, i) => {
        const kv = data.k[i];
        const kEnd = [ox + kv[0] * scaleXY, oy + kv[1] * scaleXY, 0.04];
        if (kv[0] !== 0 || kv[1] !== 0) stageGroup.add(makeArrow3D([ox, oy, 0.04], kEnd, COLORS.k, 0.055));
        const proj = projectOnto(data.q, kv);
        const pEnd = [ox + proj.projected[0] * scaleXY, oy + proj.projected[1] * scaleXY, 0.08];
        if (kv[0] !== 0 || kv[1] !== 0) stageGroup.add(makeCylinderLink(kEnd, pEnd, 0.025, COLORS.q, 0.8));
        const pDot = makeSphere(0.12, COLORS.q);
        pDot.position.set(...pEnd);
        stageGroup.add(pDot);
        stageGroup.add(makeCylinderLink(pEnd, scorePos[i], 0.015, COLORS.q, 0.45));
        addLabel(`${w} 점수 ${calc.rawScores[i]}`, scorePos[i], {
          bgColor: "#FFF4E2",
          color: COLORS.q,
          borderColor: COLORS.q,
          scale: 0.48
        });
      });
    } else if (stepIndex === 2) {
      // 3단계: 왼쪽 평면에는 투영 점수(3, 1, 0), 오른쪽 독립 공간에는 소프트맥스 비율 막대(84%, 11%, 4%)
      drawPlaneGrid(ox, oy, scaleXY, 3);
      stageGroup.add(makeCylinderLink([ox, oy, 0.02], [ox + 1.8 * scaleXY, oy + 1.8 * scaleXY, 0.02], 0.02, COLORS.q, 0.4));
      stageGroup.add(makeArrow3D([ox, oy, 0.08], [ox + data.q[0] * scaleXY, oy + data.q[1] * scaleXY, 0.08], COLORS.q, 0.07));
      const pts = [1.5, 0.5, 0];
      const lblOffsets = [
        [ox + 2.05, oy + 2.35, 0.15],
        [ox + 1.85, oy + 1.05, 0.15],
        [ox - 0.95, oy + 0.42, 0.15]
      ];
      data.words.forEach((w, i) => {
        const p = [ox + pts[i] * scaleXY, oy + pts[i] * scaleXY, 0.09];
        const dot = makeSphere(0.12, COLORS.q);
        dot.position.set(...p);
        stageGroup.add(dot);
        addLabel(`${w} 점수 ${calc.rawScores[i]}`, lblOffsets[i], {
          bgColor: "#FFF4E2",
          color: COLORS.q,
          borderColor: COLORS.q,
          scale: 0.48
        });
      });
      drawRatioBars(data, calc, oy);
    } else if (stepIndex === 3) {
      // 4단계: V 화살표를 비율만큼 줄여 이어 붙이고 "배" 점이 (0.9, 0) 또는 (0, 0.9)로 이동
      const unitV = 3.1;
      drawPlaneGrid(ox, oy, unitV, 1);
      const startDot = makeSphere(0.14, "#667085");
      startDot.position.set(ox, oy, 0.08);
      stageGroup.add(startDot);
      addLabel("출발(0,0)", [ox - 0.95, isShip ? oy + 0.45 : oy - 0.56, 0.12], { scale: 0.46 });

      const p1 = isShip ? [ox + 0.84 * unitV, oy, 0.1] : [ox, oy + 0.84 * unitV, 0.1];
      const p2 = isShip ? [ox + 0.98 * unitV, oy, 0.1] : [ox, oy + 0.98 * unitV, 0.1];
      stageGroup.add(makeArrow3D([ox, oy, 0.1], p1, COLORS.v, 0.08));
      stageGroup.add(makeArrow3D(p1, p2, "#197A40", 0.07));

      const baeSphere = makeSphere(0.24, COLORS.v, { emissive: COLORS.v, emissiveIntensity: 0.35 });
      baeSphere.position.set(p2[0], p2[1], 0.14);
      stageGroup.add(baeSphere);

      if (isShip) {
        addLabel("타고 V×84% (0.84, 0)", [ox + 1.35, oy + 0.72, 0.15], { color: COLORS.v, borderColor: COLORS.v, scale: 0.48 });
        addLabel("바다로 V×11% (+0.06, 0)", [ox + 2.15, oy + 1.62, 0.15], { color: "#197A40", borderColor: "#197A40", scale: 0.48 });
        stageGroup.add(makeCylinderLink([(p1[0] + p2[0]) * 0.5, oy, 0.1], [ox + 2.15, oy + 1.35, 0.1], 0.016, "#197A40", 0.6));
        addLabel("배 이동 (0.9, 0)", [ox + 1.25, oy - 0.56, 0.15], { bgColor: COLORS.v, color: "#FFFFFF", scale: 0.5 });
      } else {
        addLabel("깎아 V×84% (0, 0.84)", [ox + 1.75, oy + 1.15, 0.15], { color: COLORS.v, borderColor: COLORS.v, scale: 0.48 });
        addLabel("먹었다 V×11% (0, +0.06)", [ox + 1.85, oy + 2.15, 0.15], { color: "#197A40", borderColor: "#197A40", scale: 0.48 });
        addLabel("배 이동 (0, 0.9)", [ox + 1.65, oy + 3.1, 0.15], { bgColor: COLORS.v, color: "#FFFFFF", scale: 0.5 });
      }
      drawRatioBars(data, calc, oy);
    }

    if (ui && ui.stepButtons) ui.stepButtons.forEach((btn, idx) => btn.classList.toggle("active", idx === stepIndex));
    if (ui && ui.stepTextEl) ui.stepTextEl.textContent = `[${data.title}] ${STEP_DESCRIPTIONS[stepIndex]}${stepIndex === STEP_DESCRIPTIONS.length - 1 ? ' ' + data.conclusion : ''}`;
    ctx.requestRender();
  }

  if (ui && ui.stepButtons) {
    ui.stepButtons.forEach((btn, idx) =>
      btn.addEventListener("click", () => {
        stepIndex = idx;
        rebuild();
      })
    );
  }
  if (ui && ui.nextStepBtn) {
    ui.nextStepBtn.addEventListener("click", () => {
      stepIndex = (stepIndex + 1) % 4;
      rebuild();
    });
  }
  if (ui && ui.resetCamBtn) ui.resetCamBtn.addEventListener("click", () => ctx.resetCamera());
  if (ui && ui.toggleCaseBtn) {
    ui.toggleCaseBtn.addEventListener("click", () => {
      mode = mode === "ship" ? "fruit" : "ship";
      ui.toggleCaseBtn.textContent =
        mode === "ship" ? '문장 바꾸기: "배를 깎아 먹었다"로 전환' : '문장 바꾸기: "배를 타고 바다로 갔다"로 전환';
      rebuild();
    });
  }

  rebuild();
  ctx.renderNow();
  return ctx;
}
