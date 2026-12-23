// 6절: 행렬로 보기와 문장 길이 (상자 크기로 행렬 모양 표시, n 슬라이더 4~64와 n^2 점수판)
import * as THREE from "three";
import { COLORS } from "../data.js";
import {
  createSceneContext,
  makeTextSprite,
  makeBox,
  makeCylinderLink,
  clearGroup
} from "./common.js";

export function initScene06(canvas, ui) {
  const ctx = createSceneContext(canvas, {
    cameraPos: [0, 4.8, 12.8],
    target: [0, 0.35, 0],
    gridY: -2.2,
    minWorldWidth: 15.0
  });

  const group = new THREE.Group();
  ctx.scene.add(group);

  let nWords = 4;

  function rebuild() {
    clearGroup(group);

    const nSize = 0.65 + ((nWords - 4) / 60) * 2.45;
    const d512 = 2.25;
    const d64 = 0.75;

    // 1) X (n x 512) 상자 (이름표 위쪽)
    const xBox = makeBox(d512, nSize, 0.45, "#667085");
    xBox.position.set(-5.0, 0.25, 0);
    group.add(xBox);
    const xLbl = makeTextSprite(`X (${nWords}x512)`, { scale: 0.5 });
    xLbl.position.set(-5.0, 0.25 + nSize / 2 + 0.52, 0);
    group.add(xLbl);

    // 2) W_Q (512 x 64) 공통 규칙표 (이름표 아래쪽)
    const wBox = makeBox(d64, d512, 0.45, COLORS.q);
    wBox.position.set(-2.75, 0.25, 0);
    group.add(wBox);
    const wLbl = makeTextSprite("W_Q (512x64 고정)", {
      color: COLORS.q,
      borderColor: COLORS.q,
      scale: 0.5
    });
    wLbl.position.set(-2.75, 0.25 - d512 / 2 - 0.55, 0.1);
    group.add(wLbl);

    // 3) Q (n x 64) 상자 (이름표 위쪽)
    const qBox = makeBox(d64, nSize, 0.45, COLORS.q, { opacity: 0.85 });
    qBox.position.set(-0.95, 0.25, 0);
    group.add(qBox);
    const qLbl = makeTextSprite(`Q (${nWords}x64)`, { scale: 0.5 });
    qLbl.position.set(-0.95, 0.25 + nSize / 2 + 0.52, 0);
    group.add(qLbl);

    // 4) 점수표 Q * K^T (n x n) 정사각형 판 (이름표를 더 높이 띄워 Q 이름표와 완전히 분리)
    const scorePlate = makeBox(nSize, nSize, 0.35, COLORS.k);
    scorePlate.position.set(2.15, 0.25, 0);
    group.add(scorePlate);

    const cells = nWords * nWords;
    const scoreY = 0.25 + nSize / 2 + 1.32;
    group.add(makeCylinderLink([2.15, 0.25 + nSize / 2, 0], [2.15, scoreY - 0.2, 0.05], 0.018, COLORS.k, 0.65));
    const scoreLbl = makeTextSprite(`점수 칸 수 n² = ${cells.toLocaleString()}`, {
      bgColor: COLORS.k,
      color: "#FFFFFF",
      scale: 0.54
    });
    scoreLbl.position.set(2.15, scoreY, 0.1);
    group.add(scoreLbl);

    // 5) 최종 출력 softmax(...) * V (n x 64) (이름표 아래쪽)
    const outBox = makeBox(d64, nSize, 0.45, COLORS.v);
    outBox.position.set(4.95, 0.25, 0);
    group.add(outBox);
    const outLbl = makeTextSprite(`출력 (${nWords}x64)`, {
      color: COLORS.v,
      borderColor: COLORS.v,
      scale: 0.5
    });
    outLbl.position.set(4.95, 0.25 - nSize / 2 - 0.55, 0.1);
    group.add(outLbl);

    if (ui && ui.readoutEl) {
      ui.readoutEl.textContent =
        `문장 길이 n = ${nWords}단어 | 규칙표 W_Q 크기 = 512 x 64 (단어 수와 무관하게 고정) | 점수판 Q K^T 크기 = ${nWords} x ${nWords} (점수 칸 수 = n² = ${cells.toLocaleString()}칸)`;
    }
    ctx.requestRender();
  }

  if (ui && ui.sliderEl) {
    ui.sliderEl.addEventListener("input", (e) => {
      nWords = Number(e.target.value);
      rebuild();
    });
  }

  rebuild();
  ctx.renderNow();
  return ctx;
}
