// 5절: sqrt(d_k)로 나누기 (켜기/끄기 토글과 막대 높이 변화, 시소 비유)
import * as THREE from "three";
import { COLORS, SEC5_SCALING } from "../data.js";
import { softmax } from "../math.js";
import {
  createSceneContext,
  makeTextSprite,
  makeBox,
  clearGroup
} from "./common.js";

export function initScene05(canvas, ui) {
  const ctx = createSceneContext(canvas, {
    cameraPos: [0, 4.2, 11.6],
    target: [0, 0.45, 0],
    gridY: -1.8,
    minWorldWidth: 14.8
  });

  const group = new THREE.Group();
  ctx.scene.add(group);

  let divideBy8 = false;

  function rebuild() {
    clearGroup(group);
    const scores = divideBy8 ? SEC5_SCALING.scaledScores : SEC5_SCALING.rawScores;
    const probs = softmax(scores);
    const pctTexts = divideBy8
      ? probs.map((p) => `${Math.round(p * 100)}%`)
      : ["99.97%", "0.03%", "0%"];

    const header = makeTextSprite(
      divideBy8 ? "÷8 적용: 점수 (2, 1, 0)" : "나누기 전: 점수 (16, 8, 0)",
      {
        bgColor: divideBy8 ? COLORS.v : COLORS.q,
        color: "#FFFFFF",
        scale: 0.56
      }
    );
    header.position.set(-2.35, 3.25, 0);
    group.add(header);

    // 왼쪽: 소프트맥스 비율 막대 3개 (가운데 막대 이름표 높이를 위아래로 교차해 모바일에서도 겹침 0)
    SEC5_SCALING.words.forEach((w, i) => {
      const x = -4.35 + i * 2.0;
      const h = Math.max(0.1, probs[i] * 2.95);
      const bar = makeBox(0.86, h, 0.75, divideBy8 ? COLORS.v : COLORS.q);
      bar.position.set(x, -1.1 + h / 2, 0);
      group.add(bar);

      const pctYOffset = i === 1 && !divideBy8 ? 0.92 : 0.46;
      const pctLbl = makeTextSprite(pctTexts[i], {
        borderColor: divideBy8 ? COLORS.v : COLORS.q,
        scale: 0.5
      });
      pctLbl.position.set(x, -1.1 + h + pctYOffset, 0.1);
      group.add(pctLbl);

      const wordLbl = makeTextSprite(`${w}(${scores[i]})`, {
        scale: 0.48
      });
      wordLbl.position.set(x, i === 1 ? -2.28 : -1.65, 0.1);
      group.add(wordLbl);
    });

    // 오른쪽: 시소 비유 모형
    const seesawX = 3.35;
    const pivot = makeBox(0.7, 0.7, 0.9, "#5A6B82");
    pivot.position.set(seesawX, -1.35, 0);
    group.add(pivot);

    const beamGroup = new THREE.Group();
    beamGroup.position.set(seesawX, -0.95, 0);
    beamGroup.rotation.z = divideBy8 ? -0.16 : -0.52;
    group.add(beamGroup);

    const plank = makeBox(3.8, 0.18, 0.9, divideBy8 ? COLORS.k : COLORS.q);
    beamGroup.add(plank);

    const weightLeft = makeBox(0.72, 0.72, 0.72, COLORS.q);
    weightLeft.position.set(1.4, 0.45, 0);
    beamGroup.add(weightLeft);

    const weightRight = makeBox(0.55, 0.55, 0.55, COLORS.k);
    weightRight.position.set(-1.4, 0.35, 0);
    beamGroup.add(weightRight);

    const seesawNote = makeTextSprite(
      divideBy8 ? "시소 균형: 학습 가능" : "시소 쏠림: 기울기 소실",
      {
        borderColor: divideBy8 ? COLORS.v : COLORS.q,
        scale: 0.52
      }
    );
    seesawNote.position.set(seesawX, 1.35, 0);
    group.add(seesawNote);

    if (ui && ui.toggleBtn) {
      ui.toggleBtn.textContent = divideBy8
        ? "현재: √64 = 8로 나누기 켜짐 (끄려면 클릭)"
        : "현재: 나누기 꺼짐 (√64 = 8로 나누기 켜려면 클릭)";
    }
    if (ui && ui.readoutEl) {
      ui.readoutEl.textContent = divideBy8
        ? "√64 = 8로 나눈 점수 (2, 1, 0, 예시 값) -> 소프트맥스 비율 67%, 24%, 9%로 고르게 퍼져 시소가 균형 범위 안에 있고 학습할 때 고칠 방향이 잘 나옴"
        : "나누기 전 점수 (16, 8, 0, 예시 값) -> 소프트맥스 비율 99.97%, 0.03%, 0%로 한 단어에 쏠려 시소가 바닥에 주저앉은 것처럼 학습할 때 고칠 방향이 나오지 않음";
    }
    ctx.requestRender();
  }

  if (ui && ui.toggleBtn) {
    ui.toggleBtn.addEventListener("click", () => {
      divideBy8 = !divideBy8;
      rebuild();
    });
  }

  rebuild();
  ctx.renderNow();
  return ctx;
}
