// 3절: Q, K, V 만들기 (교실 비유: 간격을 넓히고 "배를"을 앞쪽 가운데에 두어 Q, K, V 이름표가 모두 보이게 배치)
import * as THREE from "three";
import { COLORS, SEC3_CLASSROOM } from "../data.js";
import {
  createSceneContext,
  makeTextSprite,
  makeBox,
  makeSphere,
  makeArrow3D,
  makeCylinderLink
} from "./common.js";

export function initScene03(canvas, ui) {
  const ctx = createSceneContext(canvas, {
    cameraPos: [0, 5.1, 12.4],
    target: [0, 0.3, 0.2],
    gridY: -1.9,
    minWorldWidth: 15.2
  });

  const root = new THREE.Group();
  ctx.scene.add(root);

  // 뒤쪽 오른쪽 높은 자리에 공통 규칙표 W_Q, W_K, W_V 배치
  const rulePos = [2.65, 1.35, -2.5];
  const ruleStand = makeBox(1.8, 0.55, 0.8, "#FFFFFF");
  ruleStand.position.set(...rulePos);
  root.add(ruleStand);

  const ruleLabel = makeTextSprite("공통 규칙표\nW_Q, W_K, W_V", {
    color: "#1E232B",
    scale: 0.5
  });
  ruleLabel.position.set(rulePos[0], rulePos[1] + 0.9, rulePos[2]);
  root.add(ruleLabel);

  // 4명의 학생 위치: "배를"은 앞쪽 가운데(z=+2.6, y=-0.4), 나머지 세 학생은 좌/뒤좌/우에 넓게 배치해 시선 겹침 0
  const studentCoords = [
    [0.0, -0.4, 2.6], // 0: "배를" (앞쪽 가운데)
    [-4.85, 0.15, -0.3], // 1: "타고" (왼쪽)
    [-2.45, 1.15, -2.5], // 2: "바다로" (뒤쪽 왼쪽 위)
    [4.85, 0.15, -0.3] // 3: "갔다" (오른쪽)
  ];

  const studentGroups = [];

  SEC3_CLASSROOM.roles.forEach((role, idx) => {
    const [x, y, z] = studentCoords[idx];
    const isBae = idx === 0;

    const g = new THREE.Group();
    g.position.set(x, y, z);
    root.add(g);

    const body = makeSphere(0.55, isBae ? "#232A35" : "#667085");
    body.position.set(0, 0, 0);
    g.add(body);

    const wordSprite = makeTextSprite(`"${role.word}"`, {
      bgColor: isBae ? "#1E232B" : "#FFFFFF",
      color: isBae ? "#FFFFFF" : "#1E232B",
      scale: isBae ? 0.56 : 0.5
    });
    wordSprite.position.set(0, -1.0, 0.15);
    g.add(wordSprite);

    // 머리 위: 주황 질문(Q) 화살표
    const qArrow = makeArrow3D([0, 0.6, 0], [0, 1.65, 0], COLORS.q, 0.075);
    g.add(qArrow);
    const qTag = makeTextSprite(isBae ? "질문(Q)" : "Q", {
      bgColor: COLORS.q,
      color: "#FFFFFF",
      scale: isBae ? 0.52 : 0.46
    });
    qTag.position.set(0, 2.02, 0);
    g.add(qTag);

    // 가슴 왼쪽: 파란 이름표(K)
    const kBadge = makeBox(0.72, 0.36, 0.16, COLORS.k);
    kBadge.position.set(-0.6, 0.08, 0.42);
    g.add(kBadge);
    const kTag = makeTextSprite(isBae ? "이름표(K)" : "K", {
      bgColor: COLORS.k,
      color: "#FFFFFF",
      scale: isBae ? 0.52 : 0.46
    });
    kTag.position.set(isBae ? -1.45 : -1.0, 0.22, 0.52);
    g.add(kTag);

    // 오른손: 초록 해 줄 말(V) 상자
    const vBox = makeBox(0.5, 0.5, 0.5, COLORS.v);
    vBox.position.set(0.68, -0.05, 0.32);
    g.add(vBox);
    const vTag = makeTextSprite(isBae ? "해 줄 말(V)" : "V", {
      bgColor: COLORS.v,
      color: "#FFFFFF",
      scale: isBae ? 0.52 : 0.46
    });
    vTag.position.set(isBae ? 1.5 : 1.05, 0.25, 0.42);
    g.add(vTag);

    const ruleLink = makeCylinderLink(rulePos, [x, y - 0.35, z], 0.022, "#B8B0A2", 0.45);
    root.add(ruleLink);

    studentGroups.push({ g, role });
  });

  function selectStudent(idx) {
    const r = SEC3_CLASSROOM.roles[idx];
    if (ui && ui.readoutEl) {
      ui.readoutEl.textContent =
        `[${r.word}] 질문(Q): "${r.q}" | 이름표(K): "${r.k}" | 해 줄 말(V): "${r.v}" (공통 규칙표 W_Q, W_K, W_V 사용)`;
    }
    if (ui && ui.wordButtons) {
      ui.wordButtons.forEach((btn, i) => btn.classList.toggle("active", i === idx));
    }
    studentGroups.forEach((item, i) => {
      const s = i === idx ? 1.1 : 1.0;
      item.g.scale.set(s, s, s);
    });
    ctx.requestRender();
  }

  if (ui && ui.wordButtons) {
    ui.wordButtons.forEach((btn, idx) => {
      btn.addEventListener("click", () => selectStudent(idx));
    });
  }

  selectStudent(0);
  ctx.renderNow();
  return ctx;
}
