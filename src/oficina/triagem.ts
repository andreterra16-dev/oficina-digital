// The screening line of the Salomão Select case (<triagem-linha>): résumés
// ride the production line's conveyor (linha.glb) through three gates, the
// steps of the product's screening (ADR 0039, 0073):
//
//   1. Vectors: each sheet gets its 512-d embedding, a strip of cells.
//   2. gpt-4.1-mini reads everyone: the sheet gets a score; under 50 it slides
//      off the back of the belt.
//   3. gpt-4.1 confirms: the final score replaces it; 55 or less slides off.
//   4. The list: what is left gets the accent frame.
//
// A plate over each station carries its name (from the page, so it follows
// the language) and live counters. The sheets are made-up: grey lines, no
// names, random scores. Nothing is clickable (pick returns null); the pointer
// only leans the camera. The belt crawls and runs faster with the scroll, like
// the Projects line.
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  Box3,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { LazyStage, StageInit } from './lazy-stage';
import { ColorFade } from './fade';
import type { Palette } from './types';

export interface Triagem extends LazyStage {
  /** The four stations' names, in order. */
  setLabels(labels: readonly string[]): void;
  /** How far the element has travelled through the viewport, 0 → 1. */
  setScroll(p: number): void;
}

// Metres. The belt's top is y = 0; the camera looks along -z.
const GATES = [-1.5, -0.5, 0.5] as const;
const LIST_X = 1.5;
const SHEETS = 10;
const SPACING = 0.5;               // between sheets along the belt
const LOOP = SHEETS * SPACING;     // sheets wrap over [-LOOP/2, LOOP/2)
const CRAWL = 0.16;                // m/s
const SCROLL_RUN = 2.2;            // metres of belt per pass through the viewport
const SHEET = { w: 0.34, d: 0.25 };
const MINI_CUT = 50;               // gpt-4.1-mini: 50 or more goes on
const LIST_CUT = 55;               // gpt-4.1: more than 55 makes the list
const PAPER = '#efe9dc';
const INK = 'rgba(40,38,34,.55)';

interface Sheet {
  mesh: Mesh;
  mat: MeshStandardMaterial;
  canvas: HTMLCanvasElement;
  tex: CanvasTexture;
  /** Lines of the made-up résumé, as widths (0–1). */
  lines: number[];
  lap: number;
  mini: number;
  final: number;
  /** 0 new · 1 vector · 2 read by mini · 3 confirmed · 4 on the list. */
  stage: number;
  /** Seconds since it was turned away, or -1. */
  out: number;
  yaw: number;
}

interface Plate {
  mesh: Mesh;
  canvas: HTMLCanvasElement;
  tex: CanvasTexture;
}

const rand = (a: number, b: number): number => a + Math.random() * (b - a);

export async function createTriagem(init: StageInit): Promise<Triagem> {
  const { canvas, tier } = init;
  const high = tier === 'high';
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = high;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 2, 0.1, 40);
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = env;
  scene.environmentIntensity = 0.5;

  const hemi = new HemisphereLight(0xffffff, 0x222222, 0.7);
  const key = new DirectionalLight(0xffffff, 2);
  key.position.set(-1.2, 3.4, 2.4);
  key.castShadow = high;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.01;
  const sc = key.shadow.camera;
  sc.left = -3.2; sc.right = 3.2; sc.top = 1.6; sc.bottom = -1.6; sc.near = 0.5; sc.far = 8;
  scene.add(hemi, key, key.target);

  const disposables: Array<{ dispose(): void }> = [env];
  const canvasTex = (c: HTMLCanvasElement): CanvasTexture => {
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    disposables.push(t);
    return t;
  };

  // ---- the conveyor and its gates (linha.glb) ----
  const gltf = await new GLTFLoader().loadAsync(init.assets + 'linha.glb');
  const accentMats: MeshStandardMaterial[] = [];
  const scanMats: MeshBasicMaterial[] = [];
  let beltTex: Texture | null = null;
  gltf.scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.castShadow = o.name !== 'belt';
    o.receiveShadow = true;
    const m = o.material as MeshStandardMaterial;
    if (m.name === 'EMIT_scan') {
      const b = new MeshBasicMaterial({ toneMapped: false });
      scanMats.push(b);
      o.material = b;
    } else if (m.name === 'ACCENT') accentMats.push(m);
    else if (m.name === 'BELT') {
      const c = document.createElement('canvas');
      c.width = 32; c.height = 8;
      const g = c.getContext('2d')!;
      g.fillStyle = '#141416'; g.fillRect(0, 0, 32, 8);
      g.fillStyle = '#26272b'; g.fillRect(0, 0, 6, 8);
      beltTex = new CanvasTexture(c);
      beltTex.wrapS = beltTex.wrapT = RepeatWrapping;
      beltTex.repeat.set(10, 1);
      beltTex.colorSpace = SRGBColorSpace;
      m.map = beltTex;
      m.color.set(0xffffff);
      m.needsUpdate = true;
      disposables.push(beltTex);
    }
  });
  gltf.scene.traverse((o) => {
    if (o instanceof Mesh) { disposables.push(o.geometry); disposables.push(o.material as Material); }
  });
  scene.add(gltf.scene);

  // One gate in the model, at x = 0: it becomes the first station, and two
  // clones (sharing geometry and materials) the other two.
  const gate: Object3D | undefined = gltf.scene.getObjectByName('gate');
  const gateBox = new Box3().setFromObject(gate ?? gltf.scene);
  const gateTop = Math.max(0.4, gateBox.max.y);
  if (gate) {
    const base = gate.position.x;
    gate.position.x = base + GATES[0];
    for (const gx of GATES.slice(1)) {
      const g = gate.clone(true);
      g.position.x = base + gx;
      gate.parent?.add(g);
    }
  }

  // The scanners' sheets of light.
  const lightTex = (() => {
    const c = document.createElement('canvas');
    c.width = 4; c.height = 128;
    const g = c.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, 'rgba(255,255,255,.9)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 4, 128);
    return new CanvasTexture(c);
  })();
  const lightH = Math.max(0.3, gateTop - 0.09);
  const lightGeo = new PlaneGeometry(0.84, lightH);
  const lights = GATES.map((gx) => {
    const m = new Mesh(lightGeo, new MeshBasicMaterial({ map: lightTex, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false, side: DoubleSide, opacity: 0.35 }));
    m.rotation.y = Math.PI / 2;
    m.position.set(gx, lightH / 2, 0);
    scene.add(m);
    disposables.push(m.material as Material);
    return m;
  });
  disposables.push(lightTex, lightGeo);

  // The list: an accent line across the belt.
  const listGeo = new PlaneGeometry(0.035, 0.8);
  listGeo.rotateX(-Math.PI / 2);
  const listMat = new MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.9 });
  const listLine = new Mesh(listGeo, listMat);
  listLine.position.set(LIST_X, 0.003, 0);
  scene.add(listLine);
  disposables.push(listGeo, listMat);

  // ---- colours ----
  let accentCss = '#e4622e';
  const fade = new ColorFade();
  let painted = false;

  // ---- station plates ----
  const PLATE = { w: 0.84, h: 0.21, px: 512 };
  const plateGeo = new PlaneGeometry(PLATE.w, PLATE.h);
  disposables.push(plateGeo);
  let labels: string[] = ['', '', '', ''];
  const counts = { read: 0, pass1: 0, out1: 0, pass2: 0, out2: 0 };
  const plates: Plate[] = [...GATES, LIST_X].map((x) => {
    const c = document.createElement('canvas');
    c.width = PLATE.px;
    c.height = Math.round((PLATE.px * PLATE.h) / PLATE.w);
    const tex = canvasTex(c);
    tex.anisotropy = 4;
    const mat = new MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false });
    disposables.push(mat);
    const mesh = new Mesh(plateGeo, mat);
    mesh.position.set(x, gateTop + 0.16, -0.1);
    mesh.renderOrder = 2;
    scene.add(mesh);
    return { mesh, canvas: c, tex };
  });

  const counterText = (i: number): string => {
    switch (i) {
      case 0: return String(counts.read);
      case 1: return `✓ ${counts.pass1}   ✕ ${counts.out1}`;
      case 2: return `✓ ${counts.pass2}   ✕ ${counts.out2}`;
      default: return String(counts.pass2);
    }
  };

  const paintPlate = (i: number): void => {
    const p = plates[i];
    if (!p) return;
    const g = p.canvas.getContext('2d')!;
    const W = p.canvas.width, H = p.canvas.height;
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(20,18,16,.86)';
    g.beginPath();
    g.roundRect(2, 2, W - 4, H - 4, 10);
    g.fill();
    g.fillStyle = accentCss;
    g.fillRect(2, 14, 6, H - 28);
    g.textBaseline = 'middle';
    g.font = `600 ${Math.round(H * 0.2)}px "JetBrains Mono", ui-monospace, monospace`;
    g.fillStyle = accentCss;
    g.fillText(`0${i + 1}`, 26, H * 0.32);
    g.fillStyle = '#f1eadd';
    g.font = `600 ${Math.round(H * 0.24)}px "JetBrains Mono", ui-monospace, monospace`;
    g.fillText(labels[i] ?? '', 26 + H * 0.42, H * 0.32, W - 52 - H * 0.42);
    g.fillStyle = '#a69c8c';
    g.font = `500 ${Math.round(H * 0.22)}px "JetBrains Mono", ui-monospace, monospace`;
    g.fillText(counterText(i), 26, H * 0.7, W - 52);
    p.tex.needsUpdate = true;
  };
  const paintPlates = (): void => { for (let i = 0; i < plates.length; i++) paintPlate(i); };

  // ---- the sheets ----
  const sheetGeo = new PlaneGeometry(SHEET.w, SHEET.d);
  sheetGeo.rotateX(-Math.PI / 2);
  disposables.push(sheetGeo);
  const line = new Group();
  scene.add(line);

  const paintSheet = (s: Sheet): void => {
    const g = s.canvas.getContext('2d')!;
    const W = s.canvas.width, H = s.canvas.height;
    const m = Math.round(W * 0.07);
    const accepted = s.stage >= 4;
    g.fillStyle = PAPER;
    g.fillRect(0, 0, W, H);
    if (accepted) {
      g.strokeStyle = accentCss;
      g.lineWidth = Math.round(W * 0.035);
      g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, W - g.lineWidth, H - g.lineWidth);
    }
    // A header bar and the résumé's lines; no names, no faces.
    g.fillStyle = 'rgba(40,38,34,.8)';
    g.fillRect(m, m, W * 0.42, H * 0.07);
    g.fillStyle = INK;
    s.lines.forEach((w, i) => g.fillRect(m, m + H * (0.17 + i * 0.085), (W * 0.62 - m) * w, H * 0.035));
    if (s.stage >= 1) {
      // The embedding: a strip of cells.
      const n = 16, cw = (W - 2 * m) / n;
      for (let i = 0; i < n; i++) {
        const v = (Math.sin(s.mini * 1.7 + i * 2.3) + 1) / 2;
        g.fillStyle = `rgba(70,110,140,${0.25 + v * 0.6})`;
        g.fillRect(m + i * cw, H - m - H * 0.09, cw - 2, H * 0.09);
      }
    }
    if (s.stage >= 2) {
      const score = s.stage >= 3 ? s.final : s.mini;
      const refused = s.out >= 0;
      const cx = W - m - H * 0.2, cy = m + H * 0.2, r = H * 0.19;
      g.lineWidth = Math.max(2, W * 0.012);
      g.strokeStyle = refused ? 'rgba(40,38,34,.35)' : s.stage >= 3 ? accentCss : '#b9821f';
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = refused ? 'rgba(40,38,34,.45)' : '#28261f';
      g.font = `700 ${Math.round(r * 0.95)}px "JetBrains Mono", ui-monospace, monospace`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(score), cx, cy + 1);
      g.textAlign = 'start';
      if (refused) {
        g.beginPath();
        g.moveTo(cx - r * 1.2, cy + r * 1.2);
        g.lineTo(cx + r * 1.2, cy - r * 1.2);
        g.stroke();
      }
    }
    s.tex.needsUpdate = true;
  };

  /** A new résumé (new scores) at the start of each lap. */
  const renew = (s: Sheet, lap: number): void => {
    s.lap = lap;
    s.mini = Math.round(rand(30, 96));
    s.final = Math.max(0, Math.min(100, s.mini + Math.round(rand(-9, 6))));
    s.lines = Array.from({ length: 6 }, () => rand(0.45, 1));
    s.stage = 0;
    s.out = -1;
    s.yaw = rand(-0.06, 0.06);
    s.mat.opacity = 1;
    s.mesh.visible = true;
  };

  /** Moves a sheet's stage up to where x is; `quiet` on the first frame
   *  (no counting, turned-away sheets simply absent). */
  const advance = (s: Sheet, x: number, quiet: boolean): void => {
    const before = s.stage;
    const turnAway = (): void => {
      if (quiet) s.mesh.visible = false;
      else s.out = 0;
    };
    while (s.out < 0 && s.mesh.visible) {
      const next = s.stage < 3 ? GATES[s.stage] : s.stage === 3 ? LIST_X : Infinity;
      if (next === undefined || x < next) break;
      s.stage++;
      if (s.stage === 1 && !quiet) counts.read++;
      if (s.stage === 2) {
        if (s.mini < MINI_CUT) { if (!quiet) counts.out1++; turnAway(); }
        else if (!quiet) counts.pass1++;
      }
      if (s.stage === 3) {
        if (s.final <= LIST_CUT) { if (!quiet) counts.out2++; turnAway(); }
        else if (!quiet) counts.pass2++;
      }
    }
    if (s.stage !== before) {
      paintSheet(s);
      if (!quiet) paintPlates();
    }
  };

  const sheets: Sheet[] = Array.from({ length: SHEETS }, () => {
    const c = document.createElement('canvas');
    c.width = high ? 256 : 192;
    c.height = Math.round((c.width * SHEET.d) / SHEET.w);
    const tex = canvasTex(c);
    tex.anisotropy = 4;
    const mat = new MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0, transparent: true, side: DoubleSide });
    disposables.push(mat);
    const mesh = new Mesh(sheetGeo, mat);
    mesh.castShadow = high;
    mesh.receiveShadow = true;
    line.add(mesh);
    const s: Sheet = { mesh, mat, canvas: c, tex, lines: [], lap: 0, mini: 0, final: 0, stage: 0, out: -1, yaw: 0 };
    renew(s, 0);
    return s;
  });

  const applyPalette = (p: Palette): void => {
    const instant = !painted;
    painted = true;
    const accent = new Color().setRGB(...p.accent);
    accentCss = accent.getStyle();
    for (const m of accentMats) fade.set(m.color, accent, instant);
    for (const m of scanMats) fade.set(m.color, accent.clone().multiplyScalar(1.6), instant);
    for (const l of lights) fade.set((l.material as MeshBasicMaterial).color, accent, instant);
    fade.set(listMat.color, accent, instant);
    fade.set(key.color, new Color().setRGB(...p.lamp), instant);
    fade.set(hemi.color, new Color().setRGB(...p.ambient).lerp(new Color(1, 1, 1), 0.5), instant);
    paintPlates();
    sheets.forEach(paintSheet);
  };

  // ---- view ----
  let aspect = 2;
  /** Phones: two stations at a time, the camera following one sheet. */
  let narrow = false;
  const target = new Vector3(0, 0.3, -0.05);
  const resize = (w: number, h: number): void => {
    aspect = Math.max(0.3, w / Math.max(1, h));
    narrow = w < 720;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 2 : 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  };

  // ---- state ----
  let pointer: { x: number; y: number } | null = null;
  let scroll = 0, scrollShown = 0;
  let travel = 0;
  let started = false;
  let px = 0, py = 0;
  let last = 0;
  /** The sheet the narrow camera follows, and where the camera is along x. */
  let followed: Sheet | null = null;
  let camX = GATES[0];
  const lost: Array<() => void> = [];
  const onLost = (e: Event): void => { e.preventDefault(); lost.forEach((f) => f()); };
  canvas.addEventListener('webglcontextlost', onLost);

  const frame = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    fade.step(dt);
    const ease = (k: number): number => 1 - Math.exp(-dt * k);

    const prev = scrollShown;
    scrollShown += (scroll - scrollShown) * ease(5);
    travel += CRAWL * dt + Math.max(0, scrollShown - prev) * SCROLL_RUN;
    if (beltTex) beltTex.offset.x = -travel * 10;

    sheets.forEach((s, i) => {
      const u = travel + i * SPACING;
      const lap = Math.floor(u / LOOP);
      const x = u - lap * LOOP - LOOP / 2;
      if (lap !== s.lap) { renew(s, lap); paintSheet(s); }
      advance(s, x, !started);
      let y = 0.004, z = 0;
      if (s.out >= 0) {
        // Turned away: pushed off the back of the belt, then gone.
        s.out += dt;
        const push = Math.min(1, s.out / 0.6);
        z = -0.75 * push * push;
        const fall = Math.max(0, s.out - 0.55);
        y -= fall * fall * 2.2;
        s.mat.opacity = Math.max(0, 1 - Math.max(0, s.out - 0.5) / 0.5);
        if (s.mat.opacity <= 0) s.mesh.visible = false;
      }
      s.mesh.position.set(x, y, z);
      s.mesh.rotation.set(0, s.yaw + (s.out >= 0 ? s.out * 0.5 : 0), 0);
    });
    started = true;

    // The sheets of light brighten while a sheet is inside them.
    lights.forEach((l, i) => {
      const gx = GATES[i] ?? 0;
      const inside = sheets.some((s) => s.mesh.visible && Math.abs(s.mesh.position.x - gx) < SHEET.w / 2);
      const m = l.material as MeshBasicMaterial;
      m.opacity += ((inside ? 0.85 : 0.35) + Math.sin(now / 300 + i) * 0.05 - m.opacity) * ease(8);
    });

    // Camera: high and almost frontal, so the stations read left to right
    // and the gates' near pillars don't hide the sheets. Wide boxes see all
    // four; narrow ones (phones) frame two at a time and follow one sheet
    // from the first gate to the list, waiting a moment on a sheet that is
    // turned away before going back for the next.
    const tx = pointer ? pointer.x : 0, ty = pointer ? pointer.y : 0;
    px += (tx - px) * ease(3);
    py += (ty - py) * ease(3);
    const t = Math.tan((camera.fov * Math.PI) / 360);
    const lastX = GATES[GATES.length - 1] ?? 0.5;
    let goal = 0;
    if (narrow) {
      const done = !followed || !followed.mesh.visible || followed.out > 0.9 || followed.mesh.position.x > LIST_X + 0.3;
      if (done) {
        // The next one to come through the first gate.
        followed = sheets
          .filter((s) => s.mesh.visible && s.out < 0 && s.mesh.position.x < (GATES[0] ?? 0) - 0.1)
          .sort((a, b) => b.mesh.position.x - a.mesh.position.x)[0] ?? null;
      }
      goal = Math.min(lastX + 0.5, Math.max((GATES[0] ?? 0) + 0.5, followed ? followed.mesh.position.x : 0));
    }
    camX += (goal - camX) * ease(narrow ? 1.6 : 4);
    target.x = camX;
    const dist = Math.max(1.6 / (2 * t), (narrow ? 2.4 : 4.9) / (2 * t * aspect));
    const dir = new Vector3(0.1 + px * 0.06, 1.05 - py * 0.04, 1).normalize();
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target);
    for (const p of plates) {
      p.mesh.quaternion.copy(camera.quaternion);
      p.mesh.scale.setScalar(narrow ? 1.1 : 1);
    }

    renderer.render(scene, camera);
  };

  applyPalette(init.palette);

  return {
    setLabels(next): void {
      const v = [0, 1, 2, 3].map((i) => String(next[i] ?? ''));
      if (v.every((s, i) => s === labels[i])) return;
      labels = v;
      paintPlates();
    },
    setScroll(p): void { scroll = p; },
    setPalette: applyPalette,
    setPointer(p): void { pointer = p; },
    pick(): string | null { return null; },
    frame,
    resize,
    onLost(cb): void { lost.push(cb); },
    dispose(): void {
      canvas.removeEventListener('webglcontextlost', onLost);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
