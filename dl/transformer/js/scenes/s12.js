// 12절: 이후 흐름과 한 문단 요약 (시간축 위의 탑 모형: 2014 Bahdanau -> 2017 Transformer -> 2018-06 GPT-1 -> 2018-10 BERT)
import * as THREE from "three";
import { COLORS, SEC12_TIMELINE } from "../data.js";
import {
  createSceneContext,
  makeTextSprite,
  makeBox,
  makeCylinderLink,
  clearGroup
} from "./common.js";

export function initScene12(canvas, ui) {
  const ctx = createSceneContext(canvas, {
    cameraPos: [0, 4.5, 13.0],
    target: [0, 0.3, 0],
    gridY: -2.1,
    minWorldWidth: 16.2
  });

  const group = new THREE.Group();
  ctx.scene.add(group);

  let selectedIdx = 1; // 기본 선택: 2017-06 Transformer

  function rebuild() {
    clearGroup(group);

    // 시간축 가로 막대
    const rail = makeBox(11.6, 0.14, 0.4, "#5A6B82");
    rail.position.set(0, -1.05, 0);
    group.add(rail);

    const xs = [-4.55, -1.52, 1.52, 4.55];

    SEC12_TIMELINE.forEach((item, idx) => {
      const x = xs[idx];
      const isSel = idx === selectedIdx;

      const labelY = idx % 2 === 0 ? -1.78 : -3.05;
      group.add(makeCylinderLink([x, -1.05, 0.1], [x, labelY + 0.35, 0.3], 0.018, "#5A6B82", 0.65));

      const yearTag = makeTextSprite(`${item.year}\n${item.name}`, {
        bgColor: isSel ? "#1E232B" : "#FFFFFF",
        color: isSel ? "#FFFFFF" : "#1E232B",
        scale: 0.48
      });
      yearTag.position.set(x, labelY, 0.4);
      group.add(yearTag);

      if (item.arch === "rnn_attn") {
        // 2014: 순환 신경망 사슬 + 어텐션 보조 다리
        for (let b = 0; b < 3; b++) {
          const box = makeBox(0.55, 0.45, 0.55, "#8E9BAE");
          box.position.set(x - 0.65 + b * 0.65, -0.2, 0);
          group.add(box);
        }
        const aux = makeBox(1.4, 0.35, 0.55, COLORS.v);
        aux.position.set(x, 0.6, 0);
        group.add(aux);

        const tag = makeTextSprite(item.shortTag, {
          color: COLORS.v,
          borderColor: COLORS.v,
          scale: 0.48
        });
        tag.position.set(x, 1.38, 0);
        group.add(tag);
      } else if (item.arch === "enc_dec") {
        // 2017-06: 인코더 6층(파랑) + 디코더 6층(주황) 둘 다
        for (let l = 0; l < 6; l++) {
          const y = -0.35 + l * 0.42;
          const eBox = makeBox(0.85, 0.32, 0.7, COLORS.k);
          eBox.position.set(x - 0.55, y, 0);
          group.add(eBox);
          const dBox = makeBox(0.85, 0.32, 0.7, COLORS.q);
          dBox.position.set(x + 0.55, y, 0);
          group.add(dBox);
        }
        group.add(makeCylinderLink([x - 0.1, 1.75, 0], [x + 0.1, 1.75, 0], 0.08, COLORS.v));
        const tag = makeTextSprite(item.shortTag, {
          color: COLORS.v,
          borderColor: COLORS.v,
          scale: 0.48
        });
        tag.position.set(x, 2.55, 0);
        group.add(tag);
      } else if (item.arch === "dec_only") {
        // 2018-06 GPT-1: 디코더만 (주황 탑)
        for (let l = 0; l < 6; l++) {
          const y = -0.35 + l * 0.42;
          const dBox = makeBox(1.15, 0.32, 0.8, COLORS.q);
          dBox.position.set(x, y, 0);
          group.add(dBox);
        }
        const tag = makeTextSprite(item.shortTag, {
          color: COLORS.q,
          borderColor: COLORS.q,
          scale: 0.48
        });
        tag.position.set(x, 3.05, 0);
        group.add(tag);
      } else if (item.arch === "enc_only") {
        // 2018-10 BERT: 인코더만 (파랑 탑)
        for (let l = 0; l < 6; l++) {
          const y = -0.35 + l * 0.42;
          const eBox = makeBox(1.15, 0.32, 0.8, COLORS.k);
          eBox.position.set(x, y, 0);
          group.add(eBox);
        }
        const tag = makeTextSprite(item.shortTag, {
          color: COLORS.k,
          borderColor: COLORS.k,
          scale: 0.48
        });
        tag.position.set(x, 2.55, 0);
        group.add(tag);
      }
    });

    const selItem = SEC12_TIMELINE[selectedIdx];
    if (ui && ui.readoutEl) {
      ui.readoutEl.textContent = `[${selItem.year} ${selItem.name}] ${selItem.desc}`;
    }
    ctx.requestRender();
  }

  if (ui && ui.yearButtons) {
    ui.yearButtons.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        selectedIdx = idx;
        ui.yearButtons.forEach((b, i) => b.classList.toggle("active", i === idx));
        rebuild();
      });
    });
  }

  rebuild();
  ctx.renderNow();
  return ctx;
}
