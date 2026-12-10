// The production line of the Projects section (<linha-producao>): every
// project is a sheet-metal part riding a conveyor in its own colour. Parts
// enter the inspection gate as a technical drawing (blueprint: outline,
// dimension lines, centre marks) and leave it as the finished part, painted,
// with the project's real cover printed on top. The split happens exactly at
// the gate: each part is drawn twice, the drawing clipped to the side before
// the gate and the solid to the side after it, so the scanner's sheet of
// light looks like it is turning one into the other.
//
// The belt crawls on its own and runs faster with the page's scroll; hovering
// a part slows the line and lifts the part; clicking it opens that project's
// case (the element dispatches an event the page's logic handles like a click
// on the card).
//
// The conveyor and the gate are modelled in Blender (scripts/blender/linha.py);
// the parts are built here, since each carries its project's colour and cover.
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  Box3,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
  Shape,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Texture,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { LazyStage, StageInit } from './lazy-stage';
import { ColorFade } from './fade';
import type { Palette } from './types';

/** One project on the line (from the page's data, via the element). */
export interface LinhaItem {
  id: string;
  /** "01", "02"… as on the cards. */
  order: string;
  title: string;
  /** Project colour, CSS hex. */
  color: string;
  /** Cover image URL (the same one the page already shows). */
  cover: string;
  /** `contain` for a logo on a light plaque, `cover` for a screenshot. */
  fit: 'contain' | 'cover';
  /** The flagship projects are bigger parts. */
  featured: boolean;
}

export interface Linha extends LazyStage {
  setItems(items: readonly LinhaItem[]): void;
  /** How far the element has travelled through the viewport, 0 → 1. */
  setScroll(p: number): void;
}

// Metres. The belt's top is y = 0; the camera looks along -z.
const GATE_X = 0;
const SPACING = 1.55;         // between part centres along the belt
const CRAWL = 0.11;           // m/s, the line's own pace
const SCROLL_RUN = 2.6;       // metres of belt per full pass through the viewport
const SIZE = { normal: { w: 0.62, d: 0.4, h: 0.03 }, featured: { w: 0.76, d: 0.5, h: 0.04 } };
const BLUEPRINT = new Color(0x8cc8ff);

/** A part: its drawing (before the gate) and its solid (after it). */
interface Part {
  item: LinhaItem;
  group: Group;
  solid: Mesh;        // painted body
  top: Mesh;          // printed cover
  drawing: Group;     // lines + ghost fill
  lift: number;       // hover lift, 0 → 1
  canvas: HTMLCanvasElement;
  texture: CanvasTexture;
  image: HTMLImageElement | null;
  materials: Material[];
  geometries: BufferGeometry[];
}

function roundedRect(w: number, d: number, r: number): Shape {
  const s = new Shape();
  const x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r);
  s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d);
  s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Dimension lines and centre marks of a w × d part, as line segments (top view, y up). */
function drawingLines(w: number, d: number, h: number): BufferGeometry {
  const p: number[] = [];
  const seg = (a: [number, number, number], b: [number, number, number]): void => { p.push(...a, ...b); };
  const y = h + 0.002;
  const off = 0.07, tick = 0.02;
  // width, in front of the part
  const zf = d / 2 + off;
  seg([-w / 2, y, zf], [w / 2, y, zf]);
  seg([-w / 2, y, zf - tick], [-w / 2, y, zf + tick]);
  seg([w / 2, y, zf - tick], [w / 2, y, zf + tick]);
  seg([-w / 2, y, d / 2 + 0.01], [-w / 2, y, zf + tick]);   // extension lines
  seg([w / 2, y, d / 2 + 0.01], [w / 2, y, zf + tick]);
  // depth, left of the part
  const xl = -w / 2 - off;
  seg([xl, y, -d / 2], [xl, y, d / 2]);
  seg([xl - tick, y, -d / 2], [xl + tick, y, -d / 2]);
  seg([xl - tick, y, d / 2], [xl + tick, y, d / 2]);
  seg([-w / 2 - 0.01, y, -d / 2], [xl - tick, y, -d / 2]);
  seg([-w / 2 - 0.01, y, d / 2], [xl - tick, y, d / 2]);
  // centre lines, dashed
  const dash = (a: number, b: number, fixed: number, alongX: boolean): void => {
    for (let t = a; t < b; t += 0.05) {
      const e = Math.min(b, t + 0.03);
      alongX ? seg([t, y, fixed], [e, y, fixed]) : seg([fixed, y, t], [fixed, y, e]);
    }
  };
  dash(-w / 2 - 0.03, w / 2 + 0.03, 0, true);
  dash(-d / 2 - 0.03, d / 2 + 0.03, 0, false);
  // mounting holes, as small crosses near the corners
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = sx * (w / 2 - 0.05), cz = sz * (d / 2 - 0.05);
    seg([cx - 0.015, y, cz], [cx + 0.015, y, cz]);
    seg([cx, y, cz - 0.015], [cx, y, cz + 0.015]);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  return g;
}

/** The part's printed top: its cover inside a frame of its colour, and its name. */
function paintTop(part: Part): void {
  const { canvas, item, image } = part;
  const g = canvas.getContext('2d')!;
  const W = canvas.width, H = canvas.height;
  const m = Math.round(W * 0.035), bar = Math.round(H * 0.2);
  g.fillStyle = item.color;
  g.fillRect(0, 0, W, H);
  const iw = W - 2 * m, ih = H - 2 * m - bar;
  g.fillStyle = item.fit === 'contain' ? '#f1ebdd' : '#101114';
  g.fillRect(m, m, iw, ih);
  if (image && image.naturalWidth) {
    const r = image.naturalWidth / image.naturalHeight;
    g.save();
    g.beginPath();
    g.rect(m, m, iw, ih);
    g.clip();
    if (item.fit === 'contain') {
      const s = Math.min((iw * 0.84) / image.naturalWidth, (ih * 0.8) / image.naturalHeight);
      const dw = image.naturalWidth * s, dh = image.naturalHeight * s;
      g.drawImage(image, m + (iw - dw) / 2, m + (ih - dh) / 2, dw, dh);
    } else {
      // Fill the frame, anchored at the top like the page's covers.
      const dw = Math.max(iw, ih * r), dh = dw / r;
      g.drawImage(image, m + (iw - dw) / 2, m, dw, dh);
    }
    g.restore();
  }
  g.fillStyle = 'rgba(10,10,12,.88)';
  g.font = `700 ${Math.round(bar * 0.48)}px "JetBrains Mono", ui-monospace, monospace`;
  g.textBaseline = 'middle';
  g.fillText(`${item.order}  ${item.title}`, m * 1.4, H - m / 2 - bar / 2, W - m * 2.8);
  part.texture.needsUpdate = true;
}

export async function createLinha(init: StageInit): Promise<Linha> {
  const { canvas, tier } = init;
  const high = tier === 'high';
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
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
  key.position.set(-1.6, 3.2, 2.2);
  key.castShadow = true;
  key.shadow.mapSize.set(high ? 2048 : 1024, high ? 2048 : 1024);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.01;
  const sc = key.shadow.camera;
  sc.left = -4; sc.right = 4; sc.top = 1.6; sc.bottom = -1.6; sc.near = 0.5; sc.far = 8;
  scene.add(hemi, key, key.target);

  const disposables: Array<{ dispose(): void }> = [env];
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
      // Transverse ribs, one every 10 cm (the belt's UVs are in metres).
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
  scene.add(gltf.scene);
  gltf.scene.traverse((o) => {
    if (o instanceof Mesh) { disposables.push(o.geometry); disposables.push(o.material as Material); }
  });

  // The scanner's sheet of light, across the belt at the gate.
  const sheetTex = (() => {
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
  const sheetBox = new Box3().setFromObject(gltf.scene.getObjectByName('gate') ?? gltf.scene);
  const sheetH = Math.max(0.3, sheetBox.max.y - 0.09);
  const sheet = new Mesh(
    new PlaneGeometry(0.84, sheetH),
    new MeshBasicMaterial({ map: sheetTex, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false, side: DoubleSide, opacity: 0.35 }),
  );
  sheet.rotation.y = Math.PI / 2;
  sheet.position.set(GATE_X, sheetH / 2, 0);
  scene.add(sheet);
  disposables.push(sheetTex, sheet.geometry, sheet.material as Material);

  // Each part is drawn twice, split at the gate.
  const solidSide = [new Plane(new Vector3(1, 0, 0), -GATE_X)];
  const drawingSide = [new Plane(new Vector3(-1, 0, 0), GATE_X)];
  const lineMat = new LineBasicMaterial({ color: BLUEPRINT, transparent: true, opacity: 0.95, clippingPlanes: drawingSide, toneMapped: false });
  const dimMat = new LineBasicMaterial({ color: BLUEPRINT, transparent: true, opacity: 0.55, clippingPlanes: drawingSide, toneMapped: false });
  const ghostMat = new MeshBasicMaterial({ color: BLUEPRINT, transparent: true, opacity: 0.1, depthWrite: false, clippingPlanes: drawingSide, toneMapped: false });
  disposables.push(lineMat, dimMat, ghostMat);

  let parts: Part[] = [];
  const line = new Group();
  scene.add(line);

  const disposePart = (p: Part): void => {
    line.remove(p.group);
    p.materials.forEach((m) => m.dispose());
    p.geometries.forEach((g) => g.dispose());
    p.texture.dispose();
    if (p.image) p.image.onload = null;
  };

  const build = (item: LinhaItem): Part => {
    const { w, d, h } = item.featured ? SIZE.featured : SIZE.normal;
    const body = new ExtrudeGeometry(roundedRect(w, d, 0.025), { depth: h, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 4 });
    body.rotateX(-Math.PI / 2); // extrude upwards, top face at y = h
    const paint = new MeshStandardMaterial({ color: new Color(item.color), metalness: 0.35, roughness: 0.42, clippingPlanes: solidSide });
    const solid = new Mesh(body, paint);
    solid.castShadow = true;
    solid.receiveShadow = true;

    const c = document.createElement('canvas');
    c.width = 512;
    c.height = Math.round((512 * d) / w);
    const texture = new CanvasTexture(c);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    const topGeo = new PlaneGeometry(w - 0.03, d - 0.03);
    topGeo.rotateX(-Math.PI / 2);
    const printMat = new MeshStandardMaterial({ map: texture, metalness: 0.1, roughness: 0.55, clippingPlanes: solidSide });
    const top = new Mesh(topGeo, printMat);
    top.position.y = h + 0.0045;
    top.receiveShadow = true;

    const drawing = new Group();
    const edges = new EdgesGeometry(body, 30);
    const dims = drawingLines(w, d, h);
    const ghost = new Mesh(body, ghostMat);
    drawing.add(new LineSegments(edges, lineMat), new LineSegments(dims, dimMat), ghost);

    const group = new Group();
    group.add(solid, top, drawing);
    line.add(group);

    const part: Part = { item, group, solid, top, drawing, lift: 0, canvas: c, texture, image: null, materials: [paint, printMat], geometries: [body, topGeo, edges, dims] };
    paintTop(part);
    if (item.cover) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = (): void => paintTop(part);
      img.src = new URL(item.cover, location.href).href;
      part.image = img;
    }
    return part;
  };

  // ---- palette ----
  // The theme's accent and light (forge-warm or steel-cold), faded live.
  const fade = new ColorFade();
  let painted = false;
  const applyPalette = (p: Palette): void => {
    const instant = !painted;
    painted = true;
    const accent = new Color().setRGB(...p.accent);
    for (const m of accentMats) fade.set(m.color, accent, instant);
    for (const m of scanMats) fade.set(m.color, accent.clone().multiplyScalar(1.6), instant);
    fade.set((sheet.material as MeshBasicMaterial).color, accent, instant);
    fade.set(key.color, new Color().setRGB(...p.lamp), instant);
    fade.set(hemi.color, new Color().setRGB(...p.ambient).lerp(new Color(1, 1, 1), 0.5), instant);
  };

  // ---- view ----
  let aspect = 2;
  // Looking a little from the right, so the gate reads in three-quarters and
// its near pillar doesn't stand in the middle of the view; the target sits
// right of the gate, where the finished parts come out.
const target = new Vector3(0.45, 0.22, 0);
  const view = (): { dist: number } => {
    const t = Math.tan((camera.fov * Math.PI) / 360);
    // Height to frame (gate + parts), and at least ~2.4 m of belt in width.
    const dist = Math.max(1.5 / (2 * t), 2.4 / (2 * t * aspect));
    return { dist };
  };

  const resize = (w: number, h: number): void => {
    aspect = Math.max(0.3, w / Math.max(1, h));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 2 : 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  };

  // ---- state ----
  let pointer: { x: number; y: number } | null = null;
  let scroll = 0, scrollShown = 0;
  let travel = 0;          // metres the belt has run
  let slow = 0;            // 1 while a part is hovered
  let hovered: Part | null = null;
  let px = 0, py = 0;
  let last = 0;
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  const lost: Array<() => void> = [];
  const onLost = (e: Event): void => { e.preventDefault(); lost.forEach((f) => f()); };
  canvas.addEventListener('webglcontextlost', onLost);

  const partAt = (x: number, y: number): Part | null => {
    ndc.set(x, -y);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(parts.map((p) => p.solid), false)[0]?.object;
    return hit ? parts.find((p) => p.solid === hit) ?? null : null;
  };

  const frame = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    fade.step(dt);
    const ease = (k: number): number => 1 - Math.exp(-dt * k);

    // The belt: its own crawl (which stops under a hovered part, so it stays
    // put for the click), plus the scroll.
    slow += ((hovered ? 1 : 0) - slow) * ease(6);
    const prev = scrollShown;
    scrollShown += (scroll - scrollShown) * ease(5);
    travel += CRAWL * (1 - slow) * dt + (scrollShown - prev) * SCROLL_RUN;
    if (beltTex) beltTex.offset.x = -travel * 10;

    const n = parts.length;
    const loop = Math.max(1, n) * SPACING;
    parts.forEach((p, i) => {
      // Project 01 leads: it starts just past the gate, the rest queue behind.
      // Wrapped into [-loop/2, loop/2): the seam is off screen at both ends.
      let x = (0.75 - i * SPACING + travel + loop / 2) % loop;
      if (x < 0) x += loop;
      x -= loop / 2;
      const goal = p === hovered ? 1 : 0;
      p.lift += (goal - p.lift) * ease(10);
      p.group.position.set(x, 0.004 + p.lift * 0.05, 0);
      p.group.rotation.set(p.lift * 0.08, 0, 0);
    });

    // Sheet of light: a slow breath, brighter while something is inside it.
    const inside = parts.some((p) => Math.abs(p.group.position.x - GATE_X) < (p.item.featured ? SIZE.featured.w : SIZE.normal.w) / 2);
    const sm = sheet.material as MeshBasicMaterial;
    sm.opacity += ((inside ? 0.85 : 0.4) + Math.sin(now / 300) * 0.06 - sm.opacity) * ease(8);

    // Camera: three-quarter view from the front, leaning with the pointer.
    const tx = pointer ? pointer.x : 0, ty = pointer ? pointer.y : 0;
    px += (tx - px) * ease(3);
    py += (ty - py) * ease(3);
    const { dist } = view();
    const dir = new Vector3(0.42 + px * 0.06, 0.55 - py * 0.03, 1).normalize();
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target);

    const h = pointer ? partAt(pointer.x, pointer.y) : null;
    hovered = h;
    canvas.style.cursor = h ? 'pointer' : '';
    renderer.render(scene, camera);
  };

  applyPalette(init.palette);

  return {
    setItems(items): void {
      const same = items.length === parts.length && items.every((it, i) => {
        const p = parts[i]!.item;
        return p.id === it.id && p.cover === it.cover && p.color === it.color && p.title === it.title && p.featured === it.featured;
      });
      if (same) return;
      parts.forEach(disposePart);
      parts = items.map(build);
    },
    setScroll(p): void { scroll = p; },
    setPalette: applyPalette,
    setPointer(p): void { pointer = p; },
    pick(x, y): string | null { return partAt(x, y)?.item.id ?? null; },
    frame,
    resize,
    onLost(cb): void { lost.push(cb); },
    dispose(): void {
      canvas.removeEventListener('webglcontextlost', onLost);
      parts.forEach(disposePart);
      parts = [];
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
