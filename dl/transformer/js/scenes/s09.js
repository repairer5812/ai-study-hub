// 9절: 인코더와 디코더, 어텐션 세 가지 (탭 전환, 교차 어텐션 빛줄기, 가림 검은 삼각형 판)
import * as THREE from "three";
import { COLORS, SEC9_ATTENTIONS } from "../data.js";
import {
  createSceneContext,
  makeTextSprite,
  makeSphere,
  makeCylinderLink,
  clearGroup
} from "./common.js";

export function initScene09(canvas, ui) {
  const ctx = createSceneContext(canvas, {
    cameraPos: [0, 4.4, 12.4],
    target: [0, 0.25, 0],
    gridY: -2.2,
    minWorldWidth: 14.4
  });

  const group = new THREE.Group();
  ctx.scene.add(group);

  let tab = "cross"; // 'enc_self' | 'dec_masked' | 'cross'
  let tgtIdx = 3; // 기본 선택: "ship" (3번 인덱스, "배를" 90%)

  const srcX = [-3.9, -1.3, 1.3, 3.9];
  const tgtX = [-4.8, -3.2, -1.6, 0.0, 1.6, 3.2, 4.8];

  function rebuild() {
    clearGroup(group);
    const { src, tgt, crossWeights, encSelfWeights, decMaskedWeights } = SEC9_ATTENTIONS;

    // 위쪽 줄: 인코더 원문 ("배를", "타고", "바다로", "갔다")
    const topY = 1.95;
    src.forEach((w, i) => {
      const sp = makeSphere(0.34, COLORS.k);
      sp.position.set(srcX[i], topY, 0);
      group.add(sp);
      const lbl = makeTextSprite(w, {
        borderColor: COLORS.k,
        scale: 0.54
      });
      lbl.position.set(srcX[i], topY + 0.68, 0);
      group.add(lbl);
    });

    // 아래쪽 줄: 디코더 번역문 ("We", "took", "a", "ship", "to", "the", "sea") - 위아래 지그재그 배치로 겹침 방지
    const botY = -1.05;
    tgt.forEach((w, j) => {
      const isFuture = tab === "dec_masked" && j > tgtIdx;
      const isCur = j === tgtIdx;
      const sp = makeSphere(0.32, isFuture ? "#2C3038" : isCur ? COLORS.q : COLORS.v);
      sp.position.set(tgtX[j], botY, 0);
      group.add(sp);

      const yStagger = j % 2 === 0 ? -0.58 : -1.12;
      const lbl = makeTextSprite(w, {
        bgColor: isCur ? COLORS.q : isFuture ? "#2C3038" : "#FFFFFF",
        color: isCur || isFuture ? "#FFFFFF" : "#1E232B",
        scale: 0.5
      });
      lbl.position.set(tgtX[j], botY + yStagger, 0.1);
      group.add(lbl);
    });

    if (tab === "cross") {
      // 교차 어텐션: 번역 단어(Q)에서 원문 단어(K, V)로 굵기가 비율인 빛줄기
      const weights = crossWeights[tgtIdx];
      weights.forEach((ratio, sIdx) => {
        const radius = 0.015 + ratio * 0.13;
        const beam = makeCylinderLink(
          [tgtX[tgtIdx], botY + 0.25, 0],
          [srcX[sIdx], topY - 0.25, 0],
          radius,
          COLORS.v,
          0.25 + ratio * 0.75
        );
        group.add(beam);

        const pctLbl = makeTextSprite(`${Math.round(ratio * 100)}%`, {
          bgColor: ratio > 0.5 ? COLORS.v : "#FFFFFF",
          color: ratio > 0.5 ? "#FFFFFF" : "#1E232B",
          borderColor: COLORS.v,
          scale: 0.5
        });
        // 원문 쪽(65% 지점)에 가깝게 두고 홀짝 높이를 달리해 4개 비율 이름표가 절대 겹치지 않게 함
        pctLbl.position.set(
          tgtX[tgtIdx] * 0.32 + srcX[sIdx] * 0.68,
          sIdx % 2 === 0 ? 0.85 : 0.25,
          0.22
        );
        group.add(pctLbl);
      });

      if (ui && ui.readoutEl) {
        const pairs = src.map((sw, i) => `${sw} ${Math.round(weights[i] * 100)}%`).join(", ");
        ui.readoutEl.textContent =
          `[교차 어텐션 예시 값] 디코더 번역 단어 "${tgt[tgtIdx]}"(Q)가 인코더 원문(K, V)을 보는 비율: ${pairs}`;
      }
    } else if (tab === "enc_self") {
      // 인코더 셀프 어텐션: 원문 단어끼리 서로 봄
      const sQueryIdx = Math.min(tgtIdx, src.length - 1);
      const weights = encSelfWeights[sQueryIdx];
      weights.forEach((ratio, sKeyIdx) => {
        const p0 = new THREE.Vector3(srcX[sQueryIdx], topY - 0.2, 0);
        const pMid = new THREE.Vector3((srcX[sQueryIdx] + srcX[sKeyIdx]) * 0.5, 0.25, 0.5);
        const p1 = new THREE.Vector3(srcX[sKeyIdx], topY - 0.2, 0);
        const curve = new THREE.QuadraticBezierCurve3(p0, pMid, p1);
        const geo = new THREE.TubeGeometry(curve, 24, 0.02 + ratio * 0.09, 10, false);
        const mat = new THREE.MeshStandardMaterial({ color: COLORS.k, roughness: 0.3 });
        group.add(new THREE.Mesh(geo, mat));
      });
      if (ui && ui.readoutEl) {
        ui.readoutEl.textContent =
          `[인코더 셀프 어텐션 예시 값] 원문 "${src[sQueryIdx]}"가 원문 전체(Q, K, V 모두 원문)를 양방향으로 참조`;
      }
    } else if (tab === "dec_masked") {
      // 디코더 가림 셀프 어텐션: 이미 쓴 번역 단어끼리만 보고 뒤 칸은 검은 삼각형 판으로 가림
      const weights = decMaskedWeights[tgtIdx];
      for (let j = 0; j <= tgtIdx; j++) {
        const ratio = weights[j];
        const p0 = new THREE.Vector3(tgtX[tgtIdx], botY + 0.2, 0);
        const pMid = new THREE.Vector3((tgtX[tgtIdx] + tgtX[j]) * 0.5, 0.25, 0.4);
        const p1 = new THREE.Vector3(tgtX[j], botY + 0.2, 0);
        const curve = new THREE.QuadraticBezierCurve3(p0, pMid, p1);
        const geo = new THREE.TubeGeometry(curve, 24, 0.02 + ratio * 0.09, 10, false);
        const mat = new THREE.MeshStandardMaterial({ color: COLORS.q, roughness: 0.3 });
        group.add(new THREE.Mesh(geo, mat));
      }

      // 가림(mask)을 나타내는 검은 삼각형 판
      const triShape = new THREE.Shape();
      const maskStartX = tgtX[tgtIdx] + 0.65;
      triShape.moveTo(maskStartX, -1.4);
      triShape.lineTo(5.5, -1.4);
      triShape.lineTo(5.5, 0.9);
      triShape.closePath();
      const triGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.15, bevelEnabled: false });
      const triMat = new THREE.MeshStandardMaterial({
        color: "#1E232B",
        transparent: true,
        opacity: 0.82
      });
      const triMesh = new THREE.Mesh(triGeo, triMat);
      triMesh.position.z = 0.25;
      group.add(triMesh);

      const maskLbl = makeTextSprite("가림 (-∞ -> 0%)", {
        bgColor: "#1E232B",
        color: "#FFFFFF",
        scale: 0.54
      });
      maskLbl.position.set(3.2, 0.55, 0.5);
      group.add(maskLbl);

      if (ui && ui.readoutEl) {
        ui.readoutEl.textContent =
          `[디코더 가림 셀프 어텐션 예시 값] "${tgt[tgtIdx]}" 생성 시점: 앞 단어(${tgt.slice(0, tgtIdx + 1).join(", ")})만 보고 뒤 단어는 검은 삼각형 판(-∞)으로 가려 0%`;
      }
    }

    ctx.requestRender();
  }

  if (ui && ui.tabButtons) {
    ui.tabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        tab = btn.dataset.tab;
        ui.tabButtons.forEach((b) => b.classList.toggle("active", b === btn));
        rebuild();
      });
    });
  }

  if (ui && ui.wordSelect) {
    ui.wordSelect.addEventListener("change", (e) => {
      tgtIdx = Number(e.target.value);
      rebuild();
    });
  }

  rebuild();
  ctx.renderNow();
  return ctx;
}
