// 전체 페이지 초기화: Pretendard 폰트 준비, KaTeX 수식 조판, 0절~12절 3D 장면 연결
import { initScene00 } from "./scenes/s00.js";
import { initScene01 } from "./scenes/s01.js";
import { initScene02 } from "./scenes/s02.js";
import { initScene03 } from "./scenes/s03.js";
import { initScene04 } from "./scenes/s04.js";
import { initScene05 } from "./scenes/s05.js";
import { initScene06 } from "./scenes/s06.js";
import { initScene07 } from "./scenes/s07.js";
import { initScene08 } from "./scenes/s08.js";
import { initScene09 } from "./scenes/s09.js";
import { initScene10 } from "./scenes/s10.js";
import { initScene11 } from "./scenes/s11.js";
import { initScene12 } from "./scenes/s12.js";

function typesetMath() {
  if (typeof window.katex === "undefined") return;
  const nodes = document.querySelectorAll("[data-tex]");
  nodes.forEach((el) => {
    const tex = el.getAttribute("data-tex");
    const displayMode = el.hasAttribute("data-display");
    try {
      window.katex.render(tex, el, {
        displayMode,
        throwOnError: false
      });
    } catch (_err) {
      el.textContent = tex;
    }
  });
}

async function waitForFonts() {
  if (!document.fonts || !document.fonts.ready) return;
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 1800))
    ]);
  } catch (_e) {
    // 글꼴 대기 실패 시 기본 산세리프로 진행
  }
}

async function boot() {
  typesetMath();
  await waitForFonts();

  const c00 = document.getElementById("canvas-s00");
  if (c00) {
    initScene00(c00, {
      toggleBtn: document.getElementById("s00-toggle"),
      readoutEl: document.getElementById("s00-readout")
    });
  }

  const c01 = document.getElementById("canvas-s01");
  if (c01) {
    initScene01(c01, {
      selectEl: document.getElementById("s01-select"),
      statusEl: document.getElementById("s01-status")
    });
  }

  const c02 = document.getElementById("canvas-s02");
  if (c02) {
    initScene02(c02, {
      sliderEl: document.getElementById("s02-slider"),
      readoutEl: document.getElementById("s02-readout")
    });
  }

  const c03 = document.getElementById("canvas-s03");
  if (c03) {
    initScene03(c03, {
      wordButtons: Array.from(document.querySelectorAll(".s03-word-btn")),
      readoutEl: document.getElementById("s03-readout")
    });
  }

  const c04 = document.getElementById("canvas-s04");
  if (c04) {
    initScene04(c04, {
      stepButtons: Array.from(document.querySelectorAll(".s04-step-btn")),
      nextStepBtn: document.getElementById("s04-next"),
      resetCamBtn: document.getElementById("s04-reset-cam"),
      toggleCaseBtn: document.getElementById("s04-toggle-case"),
      stepTextEl: document.getElementById("s04-step-text")
    });
  }

  const c05 = document.getElementById("canvas-s05");
  if (c05) {
    initScene05(c05, {
      toggleBtn: document.getElementById("s05-toggle"),
      readoutEl: document.getElementById("s05-readout")
    });
  }

  const c06 = document.getElementById("canvas-s06");
  if (c06) {
    initScene06(c06, {
      sliderEl: document.getElementById("s06-slider"),
      readoutEl: document.getElementById("s06-readout")
    });
  }

  const c07 = document.getElementById("canvas-s07");
  if (c07) {
    initScene07(c07, {
      headCheckboxes: Array.from(document.querySelectorAll(".s07-head-cb")),
      readoutEl: document.getElementById("s07-readout")
    });
  }

  const c08 = document.getElementById("canvas-s08");
  if (c08) {
    initScene08(c08, {
      sliderEl: document.getElementById("s08-slider"),
      readoutEl: document.getElementById("s08-readout")
    });
  }

  const c09 = document.getElementById("canvas-s09");
  if (c09) {
    initScene09(c09, {
      tabButtons: Array.from(document.querySelectorAll(".s09-tab-btn")),
      wordSelect: document.getElementById("s09-word-select"),
      readoutEl: document.getElementById("s09-readout")
    });
  }

  const c10 = document.getElementById("canvas-s10");
  if (c10) {
    initScene10(c10, {
      stepBtn: document.getElementById("s10-step"),
      autoBtn: document.getElementById("s10-auto"),
      resetBtn: document.getElementById("s10-reset"),
      readoutEl: document.getElementById("s10-readout")
    });
  }

  const c11 = document.getElementById("canvas-s11");
  if (c11) {
    initScene11(c11, {
      toggleLangBtn: document.getElementById("s11-toggle-lang"),
      toggleScaleBtn: document.getElementById("s11-toggle-scale"),
      readoutEl: document.getElementById("s11-readout")
    });
  }

  const c12 = document.getElementById("canvas-s12");
  if (c12) {
    initScene12(c12, {
      yearButtons: Array.from(document.querySelectorAll(".s12-year-btn")),
      readoutEl: document.getElementById("s12-readout")
    });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
