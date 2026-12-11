// The AI Workbench's pegboard (<painel-ferramentas>): every skill in the
// terminal is a physical tool hanging on a perforated board, grouped by
// branch under a strip of coloured tape. The terminal stays the source of
// truth; this scene mirrors it both ways:
//   • the selected skill's tool lifts off its hook, comes forward and turns,
//     with a glow in its branch colour; a branch command (ia/web/dados) lights
//     that branch's tape and sets its tools swinging;
//   • clicking a tool selects its skill (the element dispatches an event the
//     page's logic handles exactly like a click on the terminal command).
//
// The tools are modelled in Blender (scripts/blender/ferramentas.py, one
// `tool_<id>` object each, hanging from the origin); the board, hooks, tags
// and tape are built here. Lit in real time — they move — with one shadowed
// key light, so each tool drops a soft shadow on the board.
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AmbientLight,
  Box3,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  BoxGeometry,
  PMREMGenerator,
  Raycaster,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ColorFade } from './fade';
import type { Palette, Tier } from './types';

type BranchId = 'ia' | 'web' | 'dados';

/** Board order: the terminal's order (src/data/skills.ts), grouped by branch. */
const ZONES: ReadonlyArray<{ id: BranchId; tools: readonly string[] }> = [
  { id: 'ia', tools: ['llm', 'rag', 'agent', 'auto', 'eval'] },
  { id: 'web', tools: ['react', 'next', 'node', 'ts', 'ux'] },
  { id: 'dados', tools: ['sql', 'pg', 'docker', 'dash'] },
];

// Layout, in metres (the tools are modelled at real size).
const GAP = 0.07;       // between neighbouring tools
const ZONE_GAP = 0.12;  // extra space between branches
const TAPE_H = 0.05;    // strip of coloured tape above each branch
const TAG_W = 0.19, TAG_H = 0.06; // room for an 8-letter name ("Postgres") at the tags' type size
const ROW_GAP = 0.09;   // between rows
const ROW_EXTRA = TAPE_H + 0.03 + 0.03 + TAG_H + ROW_GAP; // a row = tallest tool + this
const MARGIN = 0.07;    // around the content, in view
const HOLE = 0.0254;    // pegboard hole pitch: one inch

export interface PainelOptions {
  canvas: HTMLCanvasElement;
  tier: Exclude<Tier, 'off'>;
  /** Folder holding ferramentas.glb, with a trailing slash. */
  assets: string;
  palette: Palette;
}

export interface Painel {
  /** Selects a skill: a tool id lifts that tool, a branch id lights its tape.
   *  `replay` (a repeated click) re-plays the lift even if already selected. */
  select(id: string, replay: boolean): void;
  setPalette(p: Palette): void;
  /** The names on the tags and tapes, by skill id (missing ids show the id). */
  setLabels(labels: Readonly<Record<string, string>>): void;
  /** Normalised pointer in [-1, 1] over the canvas, or null when it leaves. */
  setPointer(p: { x: number; y: number } | null): void;
  /** The skill id under a normalised point, if any. */
  pick(x: number, y: number): string | null;
  frame(now: number): void;
  resize(width: number, height: number): void;
  onLost(cb: () => void): void;
  dispose(): void;
}

/** A tool on the board, with its little spring-driven animation state. */
interface Tool {
  id: string;
  zone: BranchId;
  root: Group;       // at the hook; swings about it
  model: Object3D;   // the Blender model, child of root
  hook: Vector3;     // hook point on the board
  height: number;    // model height below the hook
  above: number;     // how far it rises above the hook (a drill's body, a square's blade)
  width: number;     // its slot on the board (at least a tag's width)
  handles: MeshStandardMaterial[];
  swing: number; swingV: number;  // pendulum angle (rad) and velocity
  lift: number; liftV: number;    // 0 on the hook → 1 presented
  spin: number;                    // accumulated turn while presented
  tag: Mesh;
  hit: Mesh;         // invisible box at the resting pose, for picking
}

interface Zone { id: BranchId; tapes: Mesh[]; glow: number }

/** Pegboard texture tile: board colour with a dark hole, one inch square. */
function holeTile(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 64, 64);
  const grad = g.createRadialGradient(32, 32, 4, 32, 32, 11);
  grad.addColorStop(0, '#000');
  grad.addColorStop(0.75, '#111');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(32, 32, 11, 0, Math.PI * 2);
  g.fill();
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The tags' and tape's lettering: the page's monospace. */
const TAG_FONT = '"JetBrains Mono", ui-monospace, monospace';

/** Text on a small canvas, for tags and tape. */
function label(text: string, w: number, h: number, bg: string, fg: string, size: number, align: 'left' | 'center', stripe?: string): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  // Shrunk to fit: a long name ("PostgreSQL") keeps its margins.
  const room = (align === 'left' ? w - h * 0.9 : w * 0.84 - (stripe ? h * 0.18 : 0));
  g.font = `700 ${size}px ${TAG_FONT}`;
  const wide = g.measureText(text).width;
  if (wide > room) g.font = `700 ${Math.floor(size * room / wide)}px ${TAG_FONT}`;
  if (stripe) { g.fillStyle = stripe; g.fillRect(0, 0, h * 0.18, h); g.fillStyle = fg; }
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, align === 'left' ? h * 0.45 : w / 2 + (stripe ? h * 0.09 : 0), h / 2 + 1);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const hex = (c: Color): string => '#' + c.getHexString();

export async function createPainel(opts: PainelOptions): Promise<Painel> {
  const { canvas, tier } = opts;
  const high = tier === 'high';
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 2, 0.1, 30);
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = env;
  scene.environmentIntensity = 0.55;

  const ambient = new AmbientLight(0xffffff, 0.4);
  const key = new DirectionalLight(0xffffff, 1.9);
  key.castShadow = true;
  key.shadow.mapSize.set(high ? 2048 : 1024, high ? 2048 : 1024);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.01;
  scene.add(ambient, key, key.target);

  const gltf = await new GLTFLoader().loadAsync(opts.assets + 'ferramentas.glb');

  // ---- board: a perforated wall filling the whole view (see resize) ----
  const holes = holeTile();
  const boardMat = new MeshStandardMaterial({ map: holes, roughness: 0.92, metalness: 0 });
  const board = new Mesh(new PlaneGeometry(1, 1), boardMat);
  board.receiveShadow = true;
  scene.add(board);

  // ---- tools, hooks, tags ----
  const hookMat = new MeshStandardMaterial({ color: 0xb7bcc2, metalness: 0.95, roughness: 0.3 });
  const hookGeo = new CylinderGeometry(0.0035, 0.0035, 0.05, 8);
  hookGeo.rotateX(Math.PI / 2);
  hookGeo.translate(0, 0, 0.025);
  const tipGeo = new CylinderGeometry(0.0035, 0.0035, 0.018, 8);
  tipGeo.translate(0, 0.009, 0.05);
  const tagGeo = new PlaneGeometry(TAG_W, TAG_H);
  const tapeGeo = new PlaneGeometry(1, TAPE_H);
  const disposables: Array<{ dispose(): void }> = [holes, boardMat, hookMat, hookGeo, tipGeo, tagGeo, tapeGeo, env];

  const tools: Tool[] = [];
  const zones: Zone[] = ZONES.map((z) => ({ id: z.id, tapes: [], glow: 0 }));
  const hooks = new Group();
  scene.add(hooks);
  // Picking uses fixed boxes over each tool's resting place, not the moving
  // meshes: a tool swinging away from the pointer (or a thin one) still
  // takes the click.
  const hitGeo = new BoxGeometry(1, 1, 0.1);
  const hitMat = new MeshBasicMaterial({ visible: false });
  disposables.push(hitGeo, hitMat);

  for (const z of ZONES) {
    for (const id of z.tools) {
      const src = gltf.scene.getObjectByName(`tool_${id}`);
      if (!src) continue;
      const model = src.clone(true);
      model.position.set(0, 0, 0.045);
      const handles: MeshStandardMaterial[] = [];
      model.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        o.castShadow = true;
        // Per-tool material copies, so one tool can glow on its own.
        const m = (o.material as MeshStandardMaterial).clone();
        if (m.name === 'HANDLE') handles.push(m);
        if (m.name === 'glass') { m.transparent = true; m.opacity = 0.35; m.roughness = 0.05; }
        o.material = m;
        disposables.push(m);
      });
      const bb = new Box3().setFromObject(model);
      const root = new Group();
      root.add(model);
      const tag = new Mesh(tagGeo, new MeshBasicMaterial({ toneMapped: false }));
      disposables.push(tag.material as Material);
      scene.add(root, tag);
      const hook = new Mesh(hookGeo, hookMat);
      hook.add(new Mesh(tipGeo, hookMat));
      hooks.add(hook);
      tools.push({
        id, zone: z.id, root, model, hook: new Vector3(),
        height: -bb.min.y, above: Math.max(0, bb.max.y), width: Math.max(TAG_W, bb.max.x - bb.min.x),
        handles, swing: 0, swingV: 0, lift: 0, liftV: 0, spin: 0, tag, hit: new Mesh(hitGeo, hitMat),
      });
    }
  }
  gltf.scene.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); });

  // A soft glow behind the selected tool (or branch), in its branch colour.
  const glowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,.9)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new CanvasTexture(c);
  })();
  const halo = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: glowTex, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0 }));
  halo.position.z = 0.004;
  scene.add(halo);
  disposables.push(glowTex, halo.geometry, halo.material as Material);

  // ---- palette ----
  const branch: Record<BranchId, Color> = { ia: new Color(), web: new Color(), dados: new Color() };
  const css = (c: Color): string => hex(c.clone().convertLinearToSRGB());
  let palette = opts.palette;
  let names: Readonly<Record<string, string>> = {};
  const tagTextures: Texture[] = [];
  const paintTape = (tape: Mesh, z: BranchId): void => {
    // Canvas sized to the strip, so the text keeps its proportions.
    const px = Math.min(2048, Math.round((tape.scale.x / TAPE_H) * 48));
    const tex = label(names[z] ?? `# ${z}`, px, 48, css(branch[z]), '#14110e', 34, 'left');
    tagTextures.push(tex);
    const m = tape.material as MeshBasicMaterial;
    m.map = tex;
    m.needsUpdate = true;
  };
  // The theme's light: forge-warm or steel-cold, faded live on a switch.
  const fade = new ColorFade();
  let painted = false;
  const applyPalette = (p: Palette): void => {
    palette = p;
    const instant = !painted;
    painted = true;
    (Object.keys(branch) as BranchId[]).forEach((k) => branch[k].setRGB(...p.branches[k]));
    // Masonite in Warm Forge, painted steel in Cold Steel.
    fade.set(boardMat.color, new Color(p.theme === 'alternate' ? 0x3a4352 : 0x5e4838), instant);
    fade.set(key.color, new Color().setRGB(...p.lamp), instant);
    fade.set(ambient.color, new Color().setRGB(...p.ambient).lerp(new Color(1, 1, 1), 0.5), instant);
    for (const t of tools) for (const m of t.handles) fade.set(m.color, branch[t.zone], instant);
    paintTags();
  };
  const paintTags = (): void => {
    tagTextures.forEach((t) => t.dispose());
    tagTextures.length = 0;
    for (const t of tools) {
      const tex = label(names[t.id] ?? t.id, 336, 106, '#ece6d8', '#16130f', 60, 'center', css(branch[t.zone]));
      tagTextures.push(tex);
      (t.tag.material as MeshBasicMaterial).map = tex;
      (t.tag.material as MeshBasicMaterial).needsUpdate = true;
    }
    for (const z of zones) for (const tape of z.tapes) paintTape(tape, z.id);
  };

  // ---- layout: rows chosen to match the canvas's shape ----
  // Each row: a strip of tape over the hooks, the tools hanging below, and a
  // line of tags under the longest one. Rows never split a branch unless the
  // board is a single row's worth too narrow for whole branches.
  let aspect = 2;
  let fit = { w: 1, h: 1, cx: 0, cy: 0 };
  const rowsFor = (n: number): Tool[][] => {
    if (n === 1) return [tools];
    if (n === 3) return ZONES.map((z) => tools.filter((t) => t.zone === z.id));
    const half = Math.ceil(tools.length / 2);
    return [tools.slice(0, half), tools.slice(half)];
  };
  const measure = (row: Tool[]): { xs: number[]; w: number; h: number; up: number } => {
    const xs: number[] = [];
    let x = 0;
    row.forEach((t, i) => {
      if (i > 0) {
        const prev = row[i - 1]!;
        x += prev.width / 2 + t.width / 2 + GAP + (prev.zone !== t.zone ? ZONE_GAP : 0);
      }
      xs.push(x);
    });
    return {
      xs,
      w: x + (row[0]!.width + row[row.length - 1]!.width) / 2,
      h: Math.max(...row.map((t) => t.height)),
      up: Math.max(...row.map((t) => t.above)),
    };
  };
  const layout = (): void => {
    let rows = rowsFor(1), bestErr = Infinity;
    for (const n of [1, 2, 3]) {
      const r = rowsFor(n).map(measure);
      const w = Math.max(...r.map((m) => m.w)) + MARGIN * 2;
      const h = r.reduce((s, m) => s + m.up + m.h + ROW_EXTRA, 0) + MARGIN * 2;
      const err = Math.abs(Math.log(w / h / aspect));
      if (err < bestErr) { bestErr = err; rows = rowsFor(n); }
    }
    for (const z of zones) { z.tapes.forEach((t) => { scene.remove(t); (t.material as Material).dispose(); }); z.tapes = []; }
    let y = 0, maxW = 0;
    for (const row of rows) {
      const { xs, w, h, up } = measure(row);
      maxW = Math.max(maxW, w);
      const x0 = -w / 2 + row[0]!.width / 2;
      const top = y - TAPE_H - 0.03 - up; // hooks under the tape, clear of what rises above them
      row.forEach((t, i) => {
        t.hook.set(x0 + xs[i]!, top, 0);
        t.root.position.copy(t.hook);
        t.tag.position.set(x0 + xs[i]!, top - h - 0.03 - TAG_H / 2, 0.003);
      });
      // One strip of tape per branch segment in this row.
      for (let i = 0; i < row.length;) {
        let j = i;
        while (j + 1 < row.length && row[j + 1]!.zone === row[i]!.zone) j++;
        const a = x0 + xs[i]! - row[i]!.width / 2 - 0.02, b = x0 + xs[j]! + row[j]!.width / 2 + 0.02;
        const tape = new Mesh(tapeGeo, new MeshBasicMaterial({ toneMapped: false }));
        tape.scale.x = b - a;
        tape.position.set((a + b) / 2, y - TAPE_H / 2, 0.002);
        scene.add(tape);
        zones.find((z) => z.id === row[i]!.zone)!.tapes.push(tape);
        i = j + 1;
      }
      y -= up + h + ROW_EXTRA;
    }
    hooks.children.forEach((h, k) => h.position.copy(tools[k]!.hook));
    for (const t of tools) {
      t.hit.scale.set(t.width + GAP * 0.9, t.above + t.height + 0.03, 1);
      t.hit.position.set(t.hook.x, t.hook.y + (t.above - t.height) / 2, 0.05);
      t.hit.updateMatrixWorld();
    }
    const h = -y - ROW_GAP;
    // Extra side room: the page fades the canvas's outer 6% on each side.
    fit = { w: (maxW + MARGIN * 2) * 1.14, h: h + MARGIN * 2, cx: 0, cy: -h / 2 };
    // Key light from the upper left, its shadow box sized to the content.
    key.position.set(-maxW * 0.3, fit.cy + h * 1.2, 2.4);
    key.target.position.set(0, fit.cy, 0);
    const sc = key.shadow.camera;
    sc.left = -fit.w / 2 - 0.3; sc.right = fit.w / 2 + 0.3; sc.top = fit.h / 2 + 0.6; sc.bottom = -fit.h / 2 - 0.6;
    sc.near = 0.5; sc.far = 8;
    sc.updateProjectionMatrix();
    applyPalette(palette);
  };

  // ---- state ----
  let selected = '';
  let pointer: { x: number; y: number } | null = null;
  let hovered: Tool | null = null;
  let px = 0, py = 0;
  let last = 0;
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  const lost: Array<() => void> = [];
  const onLost = (e: Event): void => { e.preventDefault(); lost.forEach((f) => f()); };
  canvas.addEventListener('webglcontextlost', onLost);

  const toolAt = (x: number, y: number): Tool | null => {
    ndc.set(x, -y);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(tools.map((t) => t.hit), false)[0]?.object;
    return hit ? tools.find((t) => t.hit === hit) ?? null : null;
  };

  const resize = (w: number, h: number): void => {
    aspect = Math.max(0.3, w / Math.max(1, h));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 2 : 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    layout();
    // Distance that fits the board's width and height in view.
    const t = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(fit.h / (2 * t), fit.w / (2 * t * aspect));
    camera.position.set(fit.cx, fit.cy, dist);
    camera.lookAt(fit.cx, fit.cy, 0);
    camera.updateProjectionMatrix();
    // The wall covers the whole view, with room for the parallax lean.
    const vh = 2 * dist * t * 1.25, vw = vh * aspect;
    board.scale.set(vw, vh, 1);
    board.position.set(fit.cx, fit.cy, 0);
    holes.repeat.set(vw / HOLE / 1.5, vh / HOLE / 1.5);
  };

  const frame = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    fade.step(dt);
    // Subtle parallax: the camera leans with the pointer.
    const tx = pointer ? pointer.x : 0, ty = pointer ? pointer.y : 0;
    px += (tx - px) * (1 - Math.exp(-dt * 4));
    py += (ty - py) * (1 - Math.exp(-dt * 4));
    const t = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(fit.h / (2 * t), fit.w / (2 * t * aspect));
    camera.position.set(fit.cx + px * dist * 0.06, fit.cy - py * dist * 0.04, dist);
    camera.lookAt(fit.cx, fit.cy, 0);

    const pulse = 0.5 + 0.5 * Math.sin(now / 420);
    let haloTarget: { x: number; y: number; s: number; c: Color } | null = null;
    for (const tool of tools) {
      const active = tool.id === selected;
      // Lift: a critically damped spring toward 1 (presented) or 0 (on the hook).
      const goal = active ? 1 : 0;
      const k = 60, c = 2 * Math.sqrt(k);
      tool.liftV += (k * (goal - tool.lift) - c * tool.liftV) * dt;
      tool.lift += tool.liftV * dt;
      // Swing: a lightly damped pendulum about the hook.
      tool.swingV += (-28 * tool.swing - 2.2 * tool.swingV) * dt;
      tool.swing += tool.swingV * dt;
      if (active) tool.spin += dt * 0.9;
      else tool.spin *= Math.exp(-dt * 4);
      const l = Math.max(0, tool.lift);
      tool.root.position.set(tool.hook.x, tool.hook.y + l * 0.03, tool.hook.z + l * 0.24);
      // Presented: turns side to side to show its profile; on the hook: swings.
      tool.root.rotation.set(0, Math.sin(tool.spin) * 0.9 * l, tool.swing * (1 - l));
      tool.model.position.y = l * (tool.height / 2);
      for (const m of tool.handles) {
        m.emissive.copy(branch[tool.zone]);
        m.emissiveIntensity = active ? 0.25 + pulse * 0.35 : 0;
      }
      if (active) haloTarget = { x: tool.hook.x, y: tool.hook.y - tool.height / 2, s: Math.max(0.42, tool.height * 1.9), c: branch[tool.zone] };
    }
    for (const z of zones) {
      const on = z.id === selected;
      z.glow += ((on ? 1 : 0) - z.glow) * (1 - Math.exp(-dt * 6));
      for (const tape of z.tapes) {
        const m = tape.material as MeshBasicMaterial;
        m.color.setScalar(1 + z.glow * (0.4 + pulse * 0.5));
      }
      if (on) {
        const zt = tools.filter((t) => t.zone === z.id);
        const xs = zt.map((t) => t.hook.x), ys = zt.map((t) => t.hook.y);
        haloTarget = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: Math.min(...ys) - 0.14, s: Math.max(0.6, Math.max(...xs) - Math.min(...xs) + 0.5), c: branch[z.id] };
      }
    }
    const hm = halo.material as MeshBasicMaterial;
    if (haloTarget) {
      halo.position.x += (haloTarget.x - halo.position.x) * (1 - Math.exp(-dt * 10));
      halo.position.y += (haloTarget.y - halo.position.y) * (1 - Math.exp(-dt * 10));
      halo.scale.setScalar(haloTarget.s);
      hm.color.copy(haloTarget.c);
      hm.opacity += (0.55 + pulse * 0.15 - hm.opacity) * (1 - Math.exp(-dt * 6));
    } else hm.opacity *= Math.exp(-dt * 6);

    // Hover: a nudge when the pointer arrives on a tool.
    const h = pointer ? toolAt(pointer.x, pointer.y) : null;
    if (h && h !== hovered) h.swingV += 1.6;
    hovered = h;
    canvas.style.cursor = h ? 'pointer' : '';
    renderer.render(scene, camera);
  };

  applyPalette(opts.palette);
  resize(canvas.clientWidth || 800, canvas.clientHeight || 300);

  return {
    select(id, replay): void {
      const prev = selected;
      selected = id;
      if (id === prev && !replay) return;
      const tool = tools.find((t) => t.id === id);
      if (tool) { tool.spin = 0; if (replay) tool.swingV += 2.5; }
      // A branch command sets that branch's tools swinging, a little staggered.
      tools.filter((t) => t.zone === id).forEach((t, i) => { t.swingV += 2.2 * (i % 2 ? -1 : 1); });
    },
    setPalette(p): void { applyPalette(p); },
    setLabels(l): void { names = l; paintTags(); },
    setPointer(p): void { pointer = p; },
    pick(x, y): string | null { return toolAt(x, y)?.id ?? null; },
    frame,
    resize,
    onLost(cb): void { lost.push(cb); },
    dispose(): void {
      canvas.removeEventListener('webglcontextlost', onLost);
      for (const z of zones) z.tapes.forEach((t) => (t.material as Material).dispose());
      tagTextures.forEach((t) => t.dispose());
      board.geometry.dispose();
      tools.forEach((t) => t.model.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); }));
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
