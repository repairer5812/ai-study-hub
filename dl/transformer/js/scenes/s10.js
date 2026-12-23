// 10절: 학습 (지도학습: 브라우저 안에서 2칸짜리 W_Q, W_K를 실제 경사하강하여 "타고"로 비율이 옮겨 가는 모습)
import * as THREE from "three";
import { COLORS, SEC10_TRAIN_INIT } from "../data.js";
import { stepMiniAttentionTraining } from "../math.js";
import {
  createSceneContext,
  makeTextSprite,
  makeBox,
  clearGroup
} from "./common.js";

export function initScene10(canvas, ui) {
  const ctx = createSceneContext(canvas, {
    cameraPos: [0, 4.1, 11.4],
    target: [0, 0.5, 0],
    gridY: -1.8,
    minWorldWidth: 13.8
  });

  const group = new THREE.Group();
  ctx.scene.add(group);

  let stepCount = 0;
  let WQ = SEC10_TRAIN_INIT.initWQ.map((r) => [...r]);
  let WK = SEC10_TRAIN_INIT.initWK.map((r) => [...r]);
  let autoPlay = false;
  let accumTime = 0;

  function evaluateCurrent() {
    return stepMiniAttentionTraining({
      xQuery: SEC10_TRAIN_INIT.xQuery,
      xKeys: SEC10_TRAIN_INIT.xKeys,
      WQ,
      WK,
      targetIndex: SEC10_TRAIN_INIT.targetIndex,
      lr: 0.25
    });
  }

  function rebuild() {
    clearGroup(group);
    const cur = evaluateCurrent();
    const probs = cur.probs;
    const isLearned = probs[0] > 0.65;

    const topBanner = makeTextSprite(
      `걸음 ${stepCount}회 | 손실 ${cur.loss.toFixed(2)} (${isLearned ? "ship 정답" : "pear 오역"})`,
      {
        bgColor: isLearned ? COLORS.v : COLORS.q,
        color: "#FFFFFF",
        scale: 0.58
      }
    );
    topBanner.position.set(0, 3.1, 0);
    group.add(topBanner);

    // 세 단어("타고", "바다로", "갔다")의 현재 어텐션 비율 막대
    SEC10_TRAIN_INIT.words.forEach((w, i) => {
      const x = -3.3 + i * 3.3;
      const p = probs[i];
      const h = Math.max(0.12, p * 3.0);
      const isTarget = i === SEC10_TRAIN_INIT.targetIndex;
      const bar = makeBox(1.15, h, 0.85, isTarget ? COLORS.v : COLORS.k);
      bar.position.set(x, -1.25 + h / 2, 0);
      group.add(bar);

      const pctLbl = makeTextSprite(`${(p * 100).toFixed(1)}%`, {
        borderColor: isTarget ? COLORS.v : COLORS.k,
        scale: 0.54
      });
      pctLbl.position.set(x, -1.25 + h + 0.5, 0.1);
      group.add(pctLbl);

      const wordLbl = makeTextSprite(isTarget ? `${w} (정답)` : w, {
        bgColor: isTarget ? COLORS.v : "#FFFFFF",
        color: isTarget ? "#FFFFFF" : "#1E232B",
        scale: 0.52
      });
      wordLbl.position.set(x, -1.82, 0.1);
      group.add(wordLbl);
    });

    if (ui && ui.readoutEl) {
      const stateMsg = isLearned
        ? '규칙표 수정 완료: "배"가 "타고"를 가장 크게 들어 ship으로 번역!'
        : '초기 임의 규칙표: "배"가 엉뚱하게 "갔다"를 크게 들어 pear로 오역';
      ui.readoutEl.textContent =
        `[걸음 ${stepCount}회 | 손실 -log(p[타고]) = ${cur.loss.toFixed(4)}] ${stateMsg} | ` +
        `비율: 타고 ${(probs[0] * 100).toFixed(1)}%, 바다로 ${(probs[1] * 100).toFixed(1)}%, 갔다 ${(probs[2] * 100).toFixed(1)}% | ` +
        `W_Q = [[${WQ[0][0].toFixed(2)}, ${WQ[0][1].toFixed(2)}], [${WQ[1][0].toFixed(2)}, ${WQ[1][1].toFixed(2)}]], ` +
        `W_K = [[${WK[0][0].toFixed(2)}, ${WK[0][1].toFixed(2)}], [${WK[1][0].toFixed(2)}, ${WK[1][1].toFixed(2)}]]`;
    }
    ctx.requestRender();
  }

  function doOneStep() {
    const res = evaluateCurrent();
    WQ = res.nextWQ;
    WK = res.nextWK;
    stepCount += 1;
    rebuild();
  }

  function resetTraining() {
    stepCount = 0;
    WQ = SEC10_TRAIN_INIT.initWQ.map((r) => [...r]);
    WK = SEC10_TRAIN_INIT.initWK.map((r) => [...r]);
    autoPlay = false;
    if (ui && ui.autoBtn) ui.autoBtn.textContent = "자동 재생";
    rebuild();
  }

  if (ui && ui.stepBtn) {
    ui.stepBtn.addEventListener("click", doOneStep);
  }
  if (ui && ui.autoBtn) {
    ui.autoBtn.addEventListener("click", () => {
      autoPlay = !autoPlay;
      ui.autoBtn.textContent = autoPlay ? "자동 재생 정지" : "자동 재생";
    });
  }
  if (ui && ui.resetBtn) {
    ui.resetBtn.addEventListener("click", resetTraining);
  }

  ctx.onTick = (_now, dt) => {
    if (!autoPlay) return false;
    accumTime += dt;
    if (accumTime >= 0.25) {
      accumTime = 0;
      if (stepCount < 40) {
        doOneStep();
      } else {
        autoPlay = false;
        if (ui && ui.autoBtn) ui.autoBtn.textContent = "자동 재생";
      }
      return true;
    }
    return false;
  };

  rebuild();
  ctx.renderNow();
  return ctx;
}
