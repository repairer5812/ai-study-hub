// 11절: 결과와 약점 (논문 표 2 기준 정확한 BLEU 막대 이름 + 단어 수에 따라 치솟는 n^2 점수 칸 수 기둥)
import * as THREE from "three";
import { COLORS, SEC11_DATA } from "../data.js";
import {
  createSceneContext,
  makeTextSprite,
  makeBox,
  makeCylinderLink,
  clearGroup
} from "./common.js";

export function initScene11(canvas, ui) {
  const ctx = createSceneContext(canvas, {
    cameraPos: [0, 4.4, 13.4],
    target: [0, 0.35, 0],
    gridY: -1.8,
    minWorldWidth: 17.2
  });

  const group = new THREE.Group();
  ctx.scene.add(group);

  let useLogScale = true;
  let langPair = "ende"; // 'ende' (영어->독일어) | 'enfr' (영어->프랑스어)

  function rebuild() {
    clearGroup(group);
    const isEnde = langPair === "ende";

    // 왼쪽: 논문 표 2 BLEU 번역 점수 비교
    const leftTitle = makeTextSprite(
      isEnde ? "표 2: 영독 BLEU (논문 값)" : "표 2: 영불 BLEU (논문 값)",
      {
        bgColor: COLORS.v,
        color: "#FFFFFF",
        scale: 0.52
      }
    );
    leftTitle.position.set(-3.55, 3.85, 0);
    group.add(leftTitle);

    const twoLineNames = [
      "GNMT+RL\n(단일 모델)",
      "ConvS2S\n앙상블",
      "Transformer\n기본",
      "Transformer\n큰 모델"
    ];

    SEC11_DATA.bleuComparison.forEach((m, i) => {
      const x = -5.55 + i * 1.42;
      const val = isEnde ? m.ende : m.enfr;
      const baseFloor = isEnde ? 21.0 : 34.0;
      const scaleH = isEnde ? 0.31 : 0.29;
      const h = Math.max(0.4, (val - baseFloor) * scaleH);
      const col =
        m.kind === "ours_big"
          ? COLORS.v
          : m.kind === "ours_base"
          ? COLORS.k
          : "#8E9BAE";
      const bar = makeBox(0.76, h, 0.65, col);
      bar.position.set(x, -0.95 + h / 2, 0);
      group.add(bar);

      const fullText = `${twoLineNames[i]} ${val}`;
      const isBottom = i % 2 === 0;
      // 아래쪽 두 이름표의 Y 높이를 1.25 단위 이상 벌려 모바일에서도 절대 닿지 않게 함
      const labelY = isBottom
        ? i === 0
          ? -1.72
          : -3.02
        : -0.95 + h + (i === 1 ? 0.68 : 0.82);

      const lbl = makeTextSprite(fullText, {
        bgColor: m.kind === "ours_big" ? COLORS.v : "rgba(255,255,255,0.95)",
        color: m.kind === "ours_big" ? "#FFFFFF" : "#1E232B",
        borderColor: col,
        scale: 0.46
      });
      lbl.position.set(x, labelY, 0.25);
      group.add(lbl);

      if (isBottom) {
        group.add(makeCylinderLink([x, -0.95, 0.1], [x, labelY + 0.35, 0.2], 0.018, col, 0.7));
      }
    });

    // 오른쪽: 단어 수 n에 따른 n^2 점수 칸 수 기둥 (100, 1만, 100만, 1억)
    const rightTitle = makeTextSprite(
      `약점: 점수 칸 수 n² (${useLogScale ? "로그 축" : "선형 축"})`,
      {
        bgColor: COLORS.q,
        color: "#FFFFFF",
        scale: 0.52
      }
    );
    rightTitle.position.set(3.55, 3.85, 0);
    group.add(rightTitle);

    const nTwoLines = [
      "10단어\n100칸",
      "100단어\n1만 칸",
      "1,000단어\n100만 칸",
      "10,000단어\n1억 칸"
    ];

    SEC11_DATA.nSquaredPoints.forEach((pt, i) => {
      const x = 1.35 + i * 1.42;
      let h;
      if (useLogScale) {
        h = (Math.log10(pt.cells) / 8) * 2.85;
      } else {
        h = Math.max(0.1, (pt.cells / 100000000) * 2.85);
      }

      const bar = makeBox(0.78, h, 0.75, COLORS.q);
      bar.position.set(x, -0.95 + h / 2, 0);
      group.add(bar);

      const isBottom = i % 2 === 0;
      const labelY = isBottom
        ? i === 0
          ? -1.72
          : -3.02
        : -0.95 + h + 0.68;

      const lbl = makeTextSprite(nTwoLines[i], {
        borderColor: COLORS.q,
        scale: 0.46
      });
      lbl.position.set(x, labelY, 0.25);
      group.add(lbl);

      if (isBottom) {
        group.add(makeCylinderLink([x, -0.95, 0.1], [x, labelY + 0.35, 0.2], 0.018, COLORS.q, 0.7));
      }
    });

    if (ui && ui.toggleLangBtn) {
      ui.toggleLangBtn.textContent = isEnde
        ? "번역 언어 전환: 영어->프랑스어 표 2 보기"
        : "번역 언어 전환: 영어->독일어 표 2 보기";
    }
    if (ui && ui.toggleScaleBtn) {
      ui.toggleScaleBtn.textContent = useLogScale
        ? "n² 축 전환: 선형 축으로 보기"
        : "n² 축 전환: 로그 축으로 보기";
    }
    if (ui && ui.readoutEl) {
      const bleuSummary = isEnde
        ? "영어->독일어(표 2): GNMT+RL (단일 모델) 24.6, ConvS2S 앙상블 26.36, Transformer 기본 27.3(P100 8장 12시간), Transformer 큰 모델 28.4(P100 8장 3.5일)"
        : "영어->프랑스어(표 2): GNMT+RL (단일 모델) 39.92, ConvS2S 앙상블 41.29, Transformer 기본 38.1(P100 8장 12시간), Transformer 큰 모델 41.8(P100 8장 3.5일)";
      const scaleSummary = useLogScale
        ? "로그 축(log10): 단어가 10배 늘 때마다 n² 점수 칸 수는 100배씩 증가"
        : "선형 축: 10,000단어(1억 칸)에 비하면 1,000단어 이하 기둥은 바닥에 붙어 보일 만큼 계산량이 급증함";
      ui.readoutEl.textContent = `${bleuSummary} | ${scaleSummary}`;
    }
    ctx.requestRender();
  }

  if (ui && ui.toggleLangBtn) {
    ui.toggleLangBtn.addEventListener("click", () => {
      langPair = langPair === "ende" ? "enfr" : "ende";
      rebuild();
    });
  }

  if (ui && ui.toggleScaleBtn) {
    ui.toggleScaleBtn.addEventListener("click", () => {
      useLogScale = !useLogScale;
      rebuild();
    });
  }

  rebuild();
  ctx.renderNow();
  return ctx;
}
