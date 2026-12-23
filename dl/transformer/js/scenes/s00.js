// 0절: 왜 새 방법이 필요했나 (순환 신경망 컨베이어 대 어텐션 한 번에 연결)
import * as THREE from "three";
import { COLORS, SEC0_DATA } from "../data.js";
import {
  createSceneContext,
  makeTextSprite,
  makeBox,
  makeSphere,
  makeCylinderLink
} from "./common.js";

export function initScene00(canvas, ui) {
  const ctx = createSceneContext(canvas, {
    cameraPos: [0, 4.8, 12.5],
    target: [0, 0.35, 0],
    gridY: -2.1,
    minWorldWidth: 14.8
  });

  const root = new THREE.Group();
  ctx.scene.add(root);

  // 왼쪽: 순환 신경망 컨베이어
  const leftX = -3.85;
  const belt = makeBox(5.2, 0.24, 1.15, "#C8C1B4");
  belt.position.set(leftX, -1.2, 0);
  root.add(belt);

  const leftTitle = makeTextSprite("순환 신경망: 49번 거침", {
    color: "#1E232B",
    borderColor: "#667085",
    scale: 0.58
  });
  leftTitle.position.set(leftX, 2.75, 0);
  root.add(leftTitle);

  const memoBox = makeBox(1.22, 1.05, 1.05, COLORS.q);
  memoBox.position.set(leftX, 0.55, 0);
  root.add(memoBox);

  const memoLabel = makeTextSprite("메모 한 장", {
    color: "#1E232B",
    scale: 0.52
  });
  memoLabel.position.set(leftX, 1.62, 0);
  root.add(memoLabel);

  const rnnBeads = [];
  const wordCount = 7;
  for (let i = 0; i < wordCount; i++) {
    const b = makeSphere(0.28, i === 0 ? COLORS.q : "#5A6B82");
    root.add(b);
    rnnBeads.push(b);
  }

  // 오른쪽: 트랜스포머 (모든 단어가 다른 모든 단어를 한 번에 선으로 직접 연결)
  const rightX = 3.85;
  const rightTitle = makeTextSprite("어텐션: 1번에 직접 연결", {
    color: COLORS.k,
    borderColor: COLORS.k,
    scale: 0.58
  });
  rightTitle.position.set(rightX, 2.75, 0);
  root.add(rightTitle);

  const nodes = [];
  const nNodes = 8;
  const radius = 1.65;
  for (let i = 0; i < nNodes; i++) {
    const angle = (i / nNodes) * Math.PI * 2;
    const cx = Math.cos(angle);
    const sy = Math.sin(angle);
    const pos = [
      rightX + cx * radius,
      0.05 + sy * radius * 0.85,
      Math.sin(angle * 2) * 0.25
    ];
    nodes.push(pos);
    const sphere = makeSphere(0.27, i === 0 ? COLORS.q : COLORS.k);
    sphere.position.set(...pos);
    root.add(sphere);

    // 구슬 바깥쪽 방사형으로 이름표를 띄워 서로 겹치지 않게 함
    const lbl = makeTextSprite(SEC0_DATA.sampleWords[i], {
      scale: 0.48,
      padX: 11,
      padY: 7
    });
    lbl.position.set(
      rightX + cx * (radius + 0.78),
      0.05 + sy * (radius * 0.85 + 0.52),
      pos[2] + 0.1
    );
    root.add(lbl);
  }

  for (let i = 0; i < nNodes; i++) {
    for (let j = i + 1; j < nNodes; j++) {
      const isFirstToLast = i === 0 && j === nNodes - 1;
      const link = makeCylinderLink(
        nodes[i],
        nodes[j],
        isFirstToLast ? 0.055 : 0.02,
        isFirstToLast ? COLORS.q : COLORS.k,
        isFirstToLast ? 0.95 : 0.35
      );
      root.add(link);
    }
  }

  if (ui && ui.readoutEl) {
    ui.readoutEl.textContent =
      "1번째와 50번째 단어 사이 거치는 단계: 순환 신경망 49번(메모 한 장을 차례로 고쳐 써 앞 내용이 흐려짐) 대 트랜스포머 어텐션 1번(모든 단어를 한 번에 직접 연결)";
  }

  let paused = false;
  if (ui && ui.toggleBtn) {
    ui.toggleBtn.addEventListener("click", () => {
      paused = !paused;
      ui.toggleBtn.textContent = paused ? "애니메이션 재생" : "애니메이션 일시정지";
      ctx.requestRender();
    });
  }

  const cSharp = new THREE.Color(COLORS.q);
  const cFaded = new THREE.Color("#C9C5BC");

  ctx.onTick = (t) => {
    if (paused) return false;
    const cycle = (t * 0.55) % 1;
    memoBox.material.color.copy(cSharp).lerp(cFaded, cycle);
    memoBox.rotation.y = Math.sin(t * 2.0) * 0.15;

    for (let i = 0; i < rnnBeads.length; i++) {
      const p = ((i / rnnBeads.length) + cycle) % 1;
      const x = leftX - 2.3 + p * 4.6;
      rnnBeads[i].position.set(x, -0.78, 0);
    }
    return true;
  };

  ctx.renderNow();
  return ctx;
}
