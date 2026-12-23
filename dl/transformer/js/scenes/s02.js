// 2절: 자리 값 더하기 (위치 인코딩: 칸 0, 100, 200의 물결 리본과 자리 pos 단면)
import * as THREE from "three";
import { SEC2_PE_DIMS } from "../data.js";
import { positionalEncoding } from "../math.js";
import {
  createSceneContext,
  makeTextSprite,
  makeBox,
  makeSphere,
  clearGroup
} from "./common.js";

export function initScene02(canvas, ui) {
  const ctx = createSceneContext(canvas, {
    cameraPos: [0, 4.6, 12.2],
    target: [0, 0.25, 0],
    gridY: -2.2,
    minWorldWidth: 14.6
  });

  const staticGroup = new THREE.Group();
  const markerGroup = new THREE.Group();
  ctx.scene.add(staticGroup);
  ctx.scene.add(markerGroup);

  const posMax = 30;
  const xMin = -4.9;
  const xMax = 4.9;
  const zOffsets = [1.8, 0.0, -1.8];

  // 칸 0, 칸 100, 칸 200의 3D 리본 물결 생성 (오른쪽 끝에 계단식으로 이름표를 두어 왼쪽 pos=3 단면과 분리)
  const rightLabelX = [3.65, 1.35, 3.85];
  const rightLabelY = [1.85, 2.25, 1.45];

  SEC2_PE_DIMS.forEach((item, idx) => {
    const z = zOffsets[idx];
    const pts = [];
    const steps = 180;
    for (let s = 0; s <= steps; s++) {
      const p = (s / steps) * posMax;
      const x = xMin + (p / posMax) * (xMax - xMin);
      const y = positionalEncoding(p, item.dim, 512) * 1.15;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 160, 0.085, 12, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: item.color,
      roughness: 0.25
    });
    staticGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

    const lbl = makeTextSprite(item.label, {
      color: item.color,
      borderColor: item.color,
      scale: 0.52
    });
    lbl.position.set(rightLabelX[idx], rightLabelY[idx], z);
    staticGroup.add(lbl);
  });

  function updatePosMarker(pos) {
    clearGroup(markerGroup);
    const x = xMin + (pos / posMax) * (xMax - xMin);

    // 세로 단면 판
    const plane = makeBox(0.08, 3.1, 4.6, "#1E232B", { opacity: 0.22 });
    plane.position.set(x, 0.0, 0.0);
    markerGroup.add(plane);

    const posHeader = makeTextSprite(`pos = ${pos}`, {
      bgColor: "#1E232B",
      color: "#FFFFFF",
      scale: 0.54
    });
    posHeader.position.set(x, 2.35, 0);
    markerGroup.add(posHeader);

    const valuesText = [];
    // 세 물결의 단면 숫자 이름표를 좌/우/상/하로 분산 배치
    const dxList = [-1.05, 1.15, 1.15];
    const dyList = [-0.55, -0.35, 0.65];

    SEC2_PE_DIMS.forEach((item, idx) => {
      const z = zOffsets[idx];
      const val = positionalEncoding(pos, item.dim, 512);
      const y = val * 1.15;
      const dotMesh = makeSphere(0.22, item.color, {
        emissive: item.color,
        emissiveIntensity: 0.35
      });
      dotMesh.position.set(x, y, z);
      markerGroup.add(dotMesh);

      const vLbl = makeTextSprite(val.toFixed(2), {
        color: item.color,
        borderColor: item.color,
        scale: 0.48
      });
      vLbl.position.set(x + dxList[idx], y + dyList[idx], z + 0.15);
      markerGroup.add(vLbl);
      valuesText.push(`PE(${pos}, ${item.dim}) = ${val.toFixed(4)}`);
    });

    if (ui && ui.readoutEl) {
      ui.readoutEl.textContent = `자리 pos = ${pos}의 세로 단면 값 (논문 공식 계산): ${valuesText.join(", ")}`;
    }
    ctx.requestRender();
  }

  let currentPos = 3;
  if (ui && ui.sliderEl) {
    ui.sliderEl.addEventListener("input", (e) => {
      currentPos = Number(e.target.value);
      updatePosMarker(currentPos);
    });
  }

  updatePosMarker(currentPos);
  ctx.renderNow();
  return ctx;
}
