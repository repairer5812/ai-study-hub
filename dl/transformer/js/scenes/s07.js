// 7절: 멀티 헤드 (같은 문장 위에 8색 연결선 묶음이 층처럼 떠 있고 하나씩 켜고 끌 수 있음)
import * as THREE from "three";
import { SEC3_CLASSROOM, SEC7_HEADS } from "../data.js";
import {
  createSceneContext,
  makeTextSprite,
  makeSphere,
  makeBox,
  clearGroup
} from "./common.js";

export function initScene07(canvas, ui) {
  const ctx = createSceneContext(canvas, {
    cameraPos: [0, 5.1, 12.2],
    target: [0, 0.85, 0],
    gridY: -1.8,
    minWorldWidth: 14.2
  });

  const staticGroup = new THREE.Group();
  const headsGroup = new THREE.Group();
  ctx.scene.add(staticGroup);
  ctx.scene.add(headsGroup);

  const words = SEC3_CLASSROOM.sentence;
  const wordX = [-3.6, -1.2, 1.2, 3.6];

  // 바닥의 네 단어 구슬 ("배를", "타고", "바다로", "갔다")
  words.forEach((w, i) => {
    const sp = makeSphere(0.38, i === 0 ? "#1E232B" : "#5A6B82");
    sp.position.set(wordX[i], -1.15, 0);
    staticGroup.add(sp);

    const lbl = makeTextSprite(w, {
      bgColor: i === 0 ? "#1E232B" : "#FFFFFF",
      color: i === 0 ? "#FFFFFF" : "#1E232B",
      scale: 0.54
    });
    lbl.position.set(wordX[i], -1.78, 0);
    staticGroup.add(lbl);
  });

  const activeHeads = new Set([1, 2, 3, 4, 5, 6, 7, 8]);

  function rebuildHeads() {
    clearGroup(headsGroup);

    SEC7_HEADS.forEach((h, hIdx) => {
      if (!activeHeads.has(h.id)) return;
      const layerY = -0.35 + hIdx * 0.38;
      const layerZ = (3.5 - hIdx) * 0.34;

      // "배를"(0번 단어)에서 각 단어로 뻗어 나가는 아치형 8색 연결선
      h.weights.forEach((wVal, targetIdx) => {
        const p0 = new THREE.Vector3(wordX[0], -0.95, 0);
        const pMid = new THREE.Vector3(
          (wordX[0] + wordX[targetIdx]) * 0.5,
          layerY + 0.4 + wVal * 0.65,
          layerZ
        );
        const p1 = new THREE.Vector3(wordX[targetIdx], -0.95, 0);
        const curve = new THREE.QuadraticBezierCurve3(p0, pMid, p1);
        const radius = 0.018 + wVal * 0.075;
        const tubeGeo = new THREE.TubeGeometry(curve, 28, radius, 10, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: h.color,
          roughness: 0.25,
          transparent: true,
          opacity: 0.38 + wVal * 0.62
        });
        headsGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
      });
    });

    // 위쪽: 켜진 헤드들의 64칸 블록이 512칸 막대로 이어 붙는 모습 (H1~H8 위아래 교차 이름표)
    SEC7_HEADS.forEach((h, hIdx) => {
      const isOn = activeHeads.has(h.id);
      const bx = -4.2 + hIdx * 1.2;
      const block = makeBox(1.08, 0.44, 0.55, isOn ? h.color : "#D8D2C7", {
        opacity: isOn ? 1.0 : 0.35
      });
      block.position.set(bx, 2.85, 0);
      headsGroup.add(block);

      const tag = makeTextSprite(`H${h.id}`, {
        bgColor: isOn ? h.color : "#E5E0D6",
        color: isOn ? "#FFFFFF" : "#667085",
        scale: 0.48
      });
      tag.position.set(bx, hIdx % 2 === 0 ? 3.45 : 2.22, 0.15);
      headsGroup.add(tag);
    });

    const topLbl = makeTextSprite(`64칸 x ${activeHeads.size}헤드 = ${activeHeads.size * 64}칸`, {
      bgColor: "#1E232B",
      color: "#FFFFFF",
      scale: 0.56
    });
    topLbl.position.set(0, 4.15, 0);
    headsGroup.add(topLbl);

    if (ui && ui.readoutEl) {
      const activeNames = SEC7_HEADS.filter((h) => activeHeads.has(h.id))
        .map((h) => h.name)
        .join(" | ");
      ui.readoutEl.textContent =
        activeHeads.size > 0
          ? `켜진 헤드(${activeHeads.size}개, 각 64칸): ${activeNames}`
          : "켜진 헤드가 없습니다. 체크박스를 눌러 헤드별 연결선을 켜 보세요.";
    }

    ctx.requestRender();
  }

  if (ui && ui.headCheckboxes) {
    ui.headCheckboxes.forEach((cb) => {
      cb.addEventListener("change", () => {
        const id = Number(cb.dataset.head);
        if (cb.checked) activeHeads.add(id);
        else activeHeads.delete(id);
        rebuildHeads();
      });
    });
  }

  rebuildHeads();
  ctx.renderNow();
  return ctx;
}
