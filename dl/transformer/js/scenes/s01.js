// 1절: 단어를 숫자로 (단어 표 E에서 번호로 한 줄을 뽑아 올리면 512개 막대로 펼쳐짐)
import * as THREE from "three";
import { COLORS, SEC1_VOCAB_EXAMPLE } from "../data.js";
import {
  createSceneContext,
  makeTextSprite,
  makeBox,
  clearGroup
} from "./common.js";

export function initScene01(canvas, ui) {
  const ctx = createSceneContext(canvas, {
    cameraPos: [0, 4.5, 12.4],
    target: [0.1, 0.45, 0],
    gridY: -2.3,
    minWorldWidth: 15.2
  });

  const dynamicGroup = new THREE.Group();
  ctx.scene.add(dynamicGroup);

  let selectedId = 4521;

  function rebuild() {
    clearGroup(dynamicGroup);
    const rows = SEC1_VOCAB_EXAMPLE.rows;

    // 왼쪽: 줄이 쌓인 단어 표 E
    const tableX = -3.95;
    const titleLeft = makeTextSprite("단어 표 E (37,000줄)", {
      scale: 0.54
    });
    titleLeft.position.set(tableX, 3.35, 0);
    dynamicGroup.add(titleLeft);

    rows.forEach((row, idx) => {
      const isSel = row.id === selectedId;
      const y = (2 - idx) * 0.94;
      const z = isSel ? 0.65 : 0;
      const slab = makeBox(
        3.0,
        0.48,
        0.7,
        isSel ? COLORS.q : "#C5CCD9",
        isSel ? { emissive: COLORS.q, emissiveIntensity: 0.25 } : {}
      );
      slab.position.set(tableX + (isSel ? 0.3 : 0), y, z);
      dynamicGroup.add(slab);

      const xStagger = idx % 2 === 0 ? -0.75 : 0.75;
      const lbl = makeTextSprite(`${row.id}번 "${row.token}"`, {
        color: isSel ? "#FFFFFF" : "#1E232B",
        bgColor: isSel ? COLORS.q : "rgba(255,255,255,0.94)",
        scale: 0.48
      });
      lbl.position.set(tableX + (isSel ? 0.3 : xStagger), y, z + 0.52);
      dynamicGroup.add(lbl);
    });

    // 오른쪽: 뽑아 올린 한 줄이 512개 막대(색 높이)로 펼쳐지는 모습
    const selRow = rows.find((r) => r.id === selectedId) || rows[2];
    const rightX = 2.55;
    const titleRight = makeTextSprite(
      `${selRow.id}번 "${selRow.token}" 벡터\n(512칸, 예시 값)`,
      {
        color: "#1E232B",
        borderColor: COLORS.q,
        scale: 0.52
      }
    );
    titleRight.position.set(rightX, 2.75, 0);
    dynamicGroup.add(titleRight);

    const barCount = 32;
    for (let b = 0; b < barCount; b++) {
      const seedVal =
        selRow.preview[b % selRow.preview.length] * Math.cos(b * 0.35 + (selRow.id % 7));
      const val = Math.max(-0.9, Math.min(0.9, seedVal));
      const h = Math.max(0.18, Math.abs(val) * 2.2);
      const col = val >= 0 ? COLORS.q : COLORS.k;
      const bar = makeBox(0.15, h, 0.35, col);
      const bx = rightX - 2.95 + b * 0.19;
      bar.position.set(bx, (val >= 0 ? h / 2 : -h / 2) - 0.15, 0);
      dynamicGroup.add(bar);
    }

    const baseLine = makeBox(6.3, 0.06, 0.45, "#667085");
    baseLine.position.set(rightX, -0.15, 0);
    dynamicGroup.add(baseLine);

    const axisNote = makeTextSprite("1번째 칸 ~ 512번째 칸", {
      scale: 0.5
    });
    axisNote.position.set(rightX, -1.7, 0);
    dynamicGroup.add(axisNote);

    if (ui && ui.statusEl) {
      ui.statusEl.textContent =
        selRow.id === 4521
          ? `선택된 번호: 4521번 "배" [0.5, 0.5, 0.2, ...] (예시 값) -> 학습 뒤 탈것, 과일, 몸 뜻이 섞인 평균 뜻이 담김`
          : `선택된 번호: ${selRow.id}번 "${selRow.token}" [${selRow.preview.slice(0, 3).join(", ")}, ...] (예시 값) -> 번호는 줄을 찾는 데만 쓰며 4521번 "배"와 뜻이 무관함`;
    }

    ctx.requestRender();
  }

  if (ui && ui.selectEl) {
    ui.selectEl.addEventListener("change", (e) => {
      selectedId = Number(e.target.value);
      rebuild();
    });
  }

  rebuild();
  ctx.renderNow();
  return ctx;
}
