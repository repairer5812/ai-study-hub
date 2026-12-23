// Three.js 공통 장면 관리자, 텍스트 스프라이트, 도형 헬퍼 모듈 (350줄 이하)
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

let sharedRenderer = null;
const activeContexts = [];
let loopRunning = false;

function getSharedRenderer() {
  if (!sharedRenderer) {
    sharedRenderer = new THREE.WebGLRenderer({
      canvas: document.createElement("canvas"),
      antialias: true,
      alpha: false,
      powerPreference: "high-performance"
    });
    sharedRenderer.outputColorSpace = THREE.SRGBColorSpace;
  }
  return sharedRenderer;
}

const intersectionObserver =
  typeof IntersectionObserver !== "undefined"
    ? new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const ctx = activeContexts.find((c) => c.canvas === entry.target);
            if (ctx) {
              ctx.isVisible = entry.isIntersecting;
              if (ctx.isVisible) ctx.needsRender = true;
            }
          }
        },
        { rootMargin: "120px 0px", threshold: 0.01 }
      )
    : null;

function startMasterLoop() {
  if (loopRunning) return;
  loopRunning = true;
  let prevTime = performance.now() * 0.001;
  function tick(nowMs) {
    const now = nowMs * 0.001;
    const dt = Math.min(now - prevTime, 0.1);
    prevTime = now;
    for (const ctx of activeContexts) {
      if (!ctx.isVisible && !ctx.forceOnce) continue;
      const animated = ctx.onTick ? ctx.onTick(now, dt) : false;
      const controlsUpdated = ctx.controls.update();
      if (animated || controlsUpdated || ctx.needsRender || ctx.forceOnce) {
        ctx.renderNow();
        ctx.needsRender = false;
        ctx.forceOnce = false;
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

export function createSceneContext(canvas, options = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(options.bg || "#F4EFE6");

  const isOrtho = options.cameraType === "orthographic";
  const initialCamPos = options.cameraPos ? [...options.cameraPos] : [0, 4.5, 11.5];
  const initialTarget = options.target ? [...options.target] : [0, 0, 0];
  const minOrthoWidth = options.orthoWidth || 12.6;
  const minOrthoHeight = options.orthoHeight || 6.4;
  const minWorldWidth = options.minWorldWidth || 13.8;
  const baseFov = options.fov || 42;

  const camera = isOrtho
    ? new THREE.OrthographicCamera(-6, 6, 3.5, -3.5, -100, 300)
    : new THREE.PerspectiveCamera(baseFov, 16 / 9, 0.1, 300);
  camera.position.set(...initialCamPos);
  const defaultDist = new THREE.Vector3(...initialCamPos).distanceTo(new THREE.Vector3(...initialTarget));

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = true;
  controls.minDistance = 3;
  controls.maxDistance = 45;
  controls.target.set(...initialTarget);
  controls.update();

  const hemi = new THREE.HemisphereLight(0xffffff, 0xe5dccb, 1.15);
  hemi.position.set(0, 15, 0);
  scene.add(hemi);
  const dirLight = new THREE.DirectionalLight(0xfffcf5, 1.25);
  dirLight.position.set(7, 13, 9);
  scene.add(dirLight);
  const fillLight = new THREE.DirectionalLight(0xdde8ff, 0.55);
  fillLight.position.set(-8, 6, -7);
  scene.add(fillLight);

  if (options.grid !== false) {
    const grid = new THREE.GridHelper(18, 18, 0xd4cbb8, 0xe4ddd0);
    grid.position.y = options.gridY !== undefined ? options.gridY : -2.0;
    scene.add(grid);
  }

  const ctx2d = canvas.getContext("2d");
  const tmpWorldPos = new THREE.Vector3();
  const tmpParentScale = new THREE.Vector3();

  const ctx = {
    canvas,
    scene,
    camera,
    controls,
    isVisible: true,
    needsRender: true,
    forceOnce: true,
    onTick: null,
    resetCamera() {
      camera.position.set(...initialCamPos);
      camera.up.set(0, 1, 0);
      if (isOrtho) camera.zoom = 1;
      controls.target.set(...initialTarget);
      camera.updateProjectionMatrix();
      controls.update();
      this.requestRender();
    },
    requestRender() {
      this.needsRender = true;
      this.forceOnce = true;
    },
    renderNow() {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(240, Math.floor(rect.width || canvas.clientWidth || 720));
      const h = Math.max(200, Math.floor(rect.height || canvas.clientHeight || 400));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.floor(w * dpr);
      const ph = Math.floor(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }

      const aspect = w / h;
      let viewH;
      if (isOrtho) {
        viewH = minOrthoHeight;
        let viewW = viewH * aspect;
        if (viewW < minOrthoWidth) {
          viewW = minOrthoWidth;
          viewH = viewW / aspect;
        }
        camera.left = -viewW / 2;
        camera.right = viewW / 2;
        camera.top = viewH / 2;
        camera.bottom = -viewH / 2;
      } else {
        let fovRad = (baseFov * Math.PI) / 180;
        viewH = 2 * defaultDist * Math.tan(fovRad / 2);
        let viewW = viewH * aspect;
        if (viewW < minWorldWidth) {
          viewW = minWorldWidth;
          viewH = viewW / aspect;
          fovRad = 2 * Math.atan(viewH / (2 * defaultDist));
        }
        camera.fov = (fovRad * 180) / Math.PI;
        camera.aspect = aspect;
      }
      camera.updateProjectionMatrix();

      const pxPerUnit = h / viewH;
      scene.updateMatrixWorld(true);
      scene.traverse((obj) => {
        if (obj.isSprite && obj.userData && obj.userData.isTextSprite) {
          const targetPx = w < 520 ? obj.userData.mobilePx : obj.userData.desktopPx;
          let distComp = 1.0;
          if (!isOrtho) {
            obj.getWorldPosition(tmpWorldPos);
            distComp = Math.max(0.95, Math.min(1.35, camera.position.distanceTo(tmpWorldPos) / defaultDist));
          }
          let parentScale = 1.0;
          if (obj.parent) {
            obj.parent.getWorldScale(tmpParentScale);
            parentScale = tmpParentScale.y || 1.0;
          }
          const glyphH = ((targetPx / pxPerUnit) * distComp) / parentScale;
          obj.scale.set(glyphH * obj.userData.wOverFont, glyphH * obj.userData.hOverFont, 1);
        }
      });

      const renderer = getSharedRenderer();
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
      ctx2d.clearRect(0, 0, pw, ph);
      ctx2d.drawImage(renderer.domElement, 0, 0, pw, ph);
    }
  };

  controls.addEventListener("change", () => {
    ctx.needsRender = true;
    if (!ctx.isVisible) ctx.renderNow();
  });
  window.addEventListener("resize", () => ctx.requestRender());
  activeContexts.push(ctx);
  if (intersectionObserver) intersectionObserver.observe(canvas);
  startMasterLoop();
  return ctx;
}

export function makeTextSprite(text, opts = {}) {
  const fontSize = opts.fontSize || 48;
  const fontWeight = opts.fontWeight || "800";
  const color = opts.color || "#1E232B";
  const bgColor = opts.bgColor !== undefined ? opts.bgColor : "rgba(255, 255, 255, 0.94)";
  const borderColor = opts.borderColor || "rgba(30, 35, 43, 0.24)";
  const padX = opts.padX !== undefined ? opts.padX : 15;
  const padY = opts.padY !== undefined ? opts.padY : 9;
  const scale = opts.scale || 0.55;

  const lines = String(text).split("\n");
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  const fontSpec = `${fontWeight} ${fontSize}px Pretendard, sans-serif`;
  g.font = fontSpec;

  let maxLineW = 28;
  for (const line of lines) {
    const m = g.measureText(line);
    if (m.width > maxLineW) maxLineW = m.width;
  }

  const lineHeight = Math.round(fontSize * 1.22);
  const w = Math.ceil(maxLineW + padX * 2);
  const h = Math.ceil(lines.length * lineHeight + padY * 2);
  c.width = w * 2;
  c.height = h * 2;
  g.scale(2, 2);

  if (bgColor) {
    g.beginPath();
    g.roundRect(2, 2, w - 4, h - 4, 13);
    g.fillStyle = bgColor;
    g.fill();
    if (borderColor) {
      g.lineWidth = 2.5;
      g.strokeStyle = borderColor;
      g.stroke();
    }
  }

  g.font = fontSpec;
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (let i = 0; i < lines.length; i++) {
    g.fillText(lines[i], w / 2, padY + (i + 0.5) * lineHeight);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: opts.depthTest !== undefined ? opts.depthTest : false
    })
  );
  const wOverFont = w / fontSize;
  const hOverFont = h / fontSize;
  sprite.userData = {
    isTextSprite: true,
    wOverFont,
    hOverFont,
    desktopPx: opts.desktopPx || Math.max(16.0, Math.min(20.5, Math.round(16.8 * (scale / 0.52) * 10) / 10)),
    mobilePx: opts.mobilePx || Math.max(12.8, Math.min(15.2, Math.round(13.2 * (scale / 0.52) * 10) / 10))
  };
  sprite.scale.set(0.35 * wOverFont, 0.35 * hOverFont, 1);
  sprite.renderOrder = 10;
  return sprite;
}

export function makeBox(w, h, d, color, opts = {}) {
  return new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.35,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.06,
      transparent: Boolean(opts.opacity && opts.opacity < 1),
      opacity: opts.opacity !== undefined ? opts.opacity : 1.0,
      emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
      emissiveIntensity: opts.emissiveIntensity || 0
    })
  );
}

export function makeSphere(r, color, opts = {}) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(r, 28, 20),
    new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.28,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.08,
      emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
      emissiveIntensity: opts.emissiveIntensity || 0
    })
  );
}

export function makeCylinderLink(p1, p2, radius, color, opacity = 1.0) {
  const v1 = new THREE.Vector3(...p1);
  const v2 = new THREE.Vector3(...p2);
  const dir = new THREE.Vector3().subVectors(v2, v1);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, Math.max(dir.length(), 0.001), 12),
    new THREE.MeshStandardMaterial({ color, roughness: 0.3, transparent: opacity < 1, opacity })
  );
  mesh.position.copy(v1).add(v2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return mesh;
}

export function makeArrow3D(from, to, color, radius = 0.07) {
  const group = new THREE.Group();
  const v1 = new THREE.Vector3(...from);
  const v2 = new THREE.Vector3(...to);
  const dir = new THREE.Vector3().subVectors(v2, v1);
  const len = dir.length();
  if (len < 0.05) return group;
  const headLen = Math.min(0.36, len * 0.32);
  const shaftEnd = v1.clone().add(dir.clone().normalize().multiplyScalar(len - headLen));
  group.add(makeCylinderLink(from, shaftEnd.toArray(), radius, color, 1));
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 2.4, headLen, 16),
    new THREE.MeshStandardMaterial({ color, roughness: 0.28 })
  );
  cone.position.copy(shaftEnd).add(v2).multiplyScalar(0.5);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  group.add(cone);
  return group;
}

export function clearGroup(group) {
  while (group.children.length > 0) group.remove(group.children.pop());
}
