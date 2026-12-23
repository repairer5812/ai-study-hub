// 8절: 혼자 정리하고 층 쌓기 (6층 탑을 오르며 "배" 구슬 색이 중립에서 탈것 색으로 짙어짐 + 예시 값 표시)
import * as THREE from "three";
import { COLORS, SEC8_LAYERS } from "../data.js";
import {
  createSceneContext,
  makeTextSprite,
  makeBox,
  makeSphere,
  makeArrow3D,
  clearGroup
} from "./common.js";

export function initScene08(canvas, ui) {
  const ctx = createSceneContext(canvas, {
    cameraPos: [0, 4.3, 12.6],
    target: [0, 0.7, 0],
    gridY: -2.0,
    minWorldWidth: 15.8
  });

  const group = new THREE.Group();
  ctx.scene.add(group);

  let selectedLayer = 6;
  const cNeutral = new THREE.Color("#9AA3B2");
  const cShip = new THREE.Color(COLORS.k);

  function rebuild() {
    clearGroup(group);

    // 왼쪽: 6층 탑과 층마다 짙어지는 "배" 구슬 (오른쪽 FFN과 충분한 간격 확보)
    const towerX = -3.55;
    const titleLeft = makeTextSprite("6층 탑: 탈것 농도\n(예시 값)", {
      bgColor: "#1E232B",
      color: "#FFFFFF",
      scale: 0.52
    });
    titleLeft.position.set(towerX - 0.1, 3.85, 0);
    group.add(titleLeft);

    SEC8_LAYERS.forEach((item, idx) => {
      const y = -1.45 + idx * 0.84;
      const isCur = item.layer === selectedLayer;
      const activeUpTo = item.layer <= selectedLayer;

      const slab = makeBox(
        2.7,
        0.45,
        1.4,
        isCur ? "#1E232B" : activeUpTo ? "#D7E3F8" : "#E5E0D6"
      );
      slab.position.set(towerX, y, 0);
      group.add(slab);

      const beadColor = cNeutral.clone().lerp(cShip, item.shipRatio);
      const bead = makeSphere(isCur ? 0.32 : 0.24, beadColor.getStyle(), {
        emissive: isCur ? COLORS.k : "#000000",
        emissiveIntensity: isCur ? 0.35 : 0
      });
      bead.position.set(towerX + 1.75, y, 0);
      group.add(bead);

      // 층 이름표를 왼쪽 영역 안에서만 지그재그 배치해 오른쪽 FFN과 겹치지 않게 함
      const xOffset = idx % 2 === 0 ? -0.85 : 0.25;
      const pct = Math.round(item.shipRatio * 100);
      const lTxt = makeTextSprite(`${item.layer}층 ${pct}%`, {
        bgColor: isCur ? COLORS.k : "rgba(255,255,255,0.94)",
        color: isCur ? "#FFFFFF" : "#1E232B",
        borderColor: isCur ? COLORS.k : "rgba(30,35,43,0.22)",
        scale: 0.48
      });
      lTxt.position.set(towerX + xOffset, y, 0.9);
      group.add(lTxt);
    });

    // 오른쪽: 한 층 내부 (512 -> 2048 -> 512 피드포워드 + 잔차 연결)
    const rightX = 3.25;
    const titleRight = makeTextSprite("한 층 구조\n(FFN + 잔차 연결)", {
      scale: 0.52
    });
    titleRight.position.set(rightX, 3.85, 0);
    group.add(titleRight);

    const b512In = makeBox(1.45, 0.45, 0.7, COLORS.k);
    b512In.position.set(rightX, -1.0, 0);
    group.add(b512In);
    const lblIn = makeTextSprite("입력 512칸", { scale: 0.5 });
    lblIn.position.set(rightX, -1.62, 0);
    group.add(lblIn);

    const b2048 = makeBox(3.1, 0.55, 0.85, COLORS.q);
    b2048.position.set(rightX, 0.35, 0);
    group.add(b2048);
    const lblMid = makeTextSprite("FFN 2048칸", {
      color: COLORS.q,
      borderColor: COLORS.q,
      scale: 0.5
    });
    lblMid.position.set(rightX, 1.02, 0);
    group.add(lblMid);

    const b512Out = makeBox(1.45, 0.45, 0.7, COLORS.v);
    b512Out.position.set(rightX, 1.9, 0);
    group.add(b512Out);
    const lblOut = makeTextSprite("출력 512칸 (정규화)", {
      color: COLORS.v,
      borderColor: COLORS.v,
      scale: 0.5
    });
    lblOut.position.set(rightX, 2.55, 0);
    group.add(lblOut);

    group.add(makeArrow3D([rightX, -0.7, 0], [rightX, 0.05, 0], "#5A6B82", 0.05));
    group.add(makeArrow3D([rightX, 0.65, 0], [rightX, 1.62, 0], "#5A6B82", 0.05));

    // 잔차 연결 우회 화살표
    group.add(makeArrow3D([rightX + 1.85, -1.0, 0], [rightX + 1.85, 1.9, 0], COLORS.v, 0.05));
    const resLbl = makeTextSprite("+x", {
      color: COLORS.v,
      borderColor: COLORS.v,
      scale: 0.48
    });
    resLbl.position.set(rightX + 2.45, 0.35, 0);
    group.add(resLbl);

    const curInfo = SEC8_LAYERS[selectedLayer - 1];
    if (ui && ui.readoutEl) {
      ui.readoutEl.textContent = curInfo.note;
    }
    ctx.requestRender();
  }

  if (ui && ui.sliderEl) {
    ui.sliderEl.addEventListener("input", (e) => {
      selectedLayer = Number(e.target.value);
      rebuild();
    });
  }

  rebuild();
  ctx.renderNow();
  return ctx;
}
