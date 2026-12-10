// The sheet of steel on the bench: laser-cut out of a raw blank, then bent,
// fold by fold, into a monitor. Built procedurally (not in Blender) because
// every part of it moves.
//
// Layout of the flat part, seen from above (x across, s = distance from the
// front edge, growing away from the camera); every fold line is a hinge:
//
//              ┌───────── top lip ─────────┐       s = 1.09 … 1.14
//           ┌──┴───────────────────────────┴──┐
//           │fl│          screen            │fl│    s = 0.53 … 1.09
//           └──┴─────┬──────────────┬─────────┴──┘
//                    │    stand     │                s = 0.37 … 0.53
//              ┌─────┴──────────────┴─────┐
//              │           foot           │          s = 0.05 … 0.37
//              ├──────────── lip ─────────┤          s = 0    … 0.05
//
// The hierarchy mirrors the bends: foot → stand → screen → (flanges, top lip),
// so folding a parent carries everything after it, as with a real part.
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  PointLight,
  Points,
  ShaderMaterial,
  Shape,
  Sprite,
  SpriteMaterial,
  Vector3,
  type Texture,
} from 'three';

const T = 0.008; // sheet thickness (m)

/** Part outline, (x, s) pairs, clockwise from the lip's front-left corner. */
const OUTLINE: ReadonlyArray<readonly [number, number]> = [
  [-0.3, 0], [0.3, 0], [0.3, 0.37], [0.18, 0.37], [0.18, 0.53], [0.51, 0.53], [0.51, 1.09],
  [0.45, 1.09], [0.45, 1.14], [-0.45, 1.14], [-0.45, 1.09], [-0.51, 1.09], [-0.51, 0.53],
  [-0.18, 0.53], [-0.18, 0.37], [-0.3, 0.37],
];
/** The raw blank the part is cut from: x ∈ ±0.6, s ∈ [-0.06, 1.2]. */
const BLANK = { x: 0.6, s0: -0.06, s1: 1.2 };
/** The display mounted on the screen panel (0.9 × 0.56): its glass, with a
 *  dark bezel and a rim of bare steel around it, and the 16:9 image inside. */
export const BEZEL = { width: 0.86, height: 0.52 };
export const SCREEN = { width: 0.8, height: 0.45 };

/** State the timeline drives (all 0..1 unless noted). */
export interface SheetState {
  /** Laser head lowered (1) or parked out of view (0). */
  laser: number;
  /** Fraction of the outline cut so far. */
  cut: number;
  /** Scrap frame lifted off and carried away. */
  scrap: number;
  lip: number;
  stand: number;
  screen: number;
  flanges: number;
  top: number;
}

function soft(size = 64): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return new CanvasTexture(c);
}

/** A panel of sheet: a thin box whose top face is at y = 0, extending from its
 *  hinge (the group's origin) toward -z (`dir = -1`) or +z (`dir = 1`). */
function panel(w: number, d: number, mat: MeshStandardMaterial, dir: 1 | -1 = -1): Mesh {
  const m = new Mesh(new BoxGeometry(w, T, d), mat);
  m.position.set(0, -T / 2, (dir * d) / 2);
  return m;
}

/** The rounded bend that fills the seam between two panels. */
function bend(w: number, mat: MeshStandardMaterial): Mesh {
  const m = new Mesh(new CylinderGeometry(T / 2, T / 2, w, 8, 1), mat);
  m.rotation.z = Math.PI / 2;
  m.position.y = -T / 2;
  return m;
}

export class Sheet {
  readonly group = new Group();
  /** Centre of the screen panel's face (its +y is the face normal): where the
   *  screen image is mounted and what the camera dives into. */
  readonly screenFace: Group;
  private readonly steel: MeshStandardMaterial;
  private readonly scrapMat: MeshStandardMaterial;
  private readonly scrap: Mesh;
  private readonly lipHinge = new Group();
  private readonly standHinge = new Group();
  private readonly screenHinge = new Group();
  private readonly flangeL = new Group();
  private readonly flangeR = new Group();
  private readonly topHinge = new Group();
  private readonly seam: Mesh;
  private readonly seamMat: ShaderMaterial;
  private readonly head = new Group();
  private readonly beam: Mesh;
  private readonly spot: Sprite;
  /** Accent-coloured light at the cut, flickering while the laser fires: it
   *  lights the steel around the kerf, which a glow sprite alone can't. */
  private readonly cutLight: PointLight;
  private readonly sparks: Points;
  private readonly sparkData: Float32Array; // per spark: x y z vx vy vz life age
  private readonly glow: Texture;
  private readonly path: Vector3[];
  private readonly pathLen: number[];
  private readonly accent = new Color(1, 0.4, 0.1);
  private readonly tmp = new Vector3();
  private lastCut = 0;
  private nextSpark = 0;
  private alive = 0;
  private firing = false;

  /** True while something animates on its own (laser firing, sparks in the
   *  air), so the stage must keep drawing even when the scroll is still. */
  get active(): boolean { return this.firing || this.alive > 0; }

  constructor(private readonly sparkCount: number) {
    this.steel = new MeshStandardMaterial({ color: 0x8d949b, metalness: 0.9, roughness: 0.34, envMapIntensity: 0.9 });
    this.scrapMat = this.steel.clone();
    this.scrapMat.transparent = true;

    // Raw blank, minus the part = the scrap frame that falls away after the cut.
    const blank = new Shape();
    blank.moveTo(-BLANK.x, -BLANK.s0).lineTo(BLANK.x, -BLANK.s0).lineTo(BLANK.x, -BLANK.s1).lineTo(-BLANK.x, -BLANK.s1).closePath();
    const hole = new Path();
    OUTLINE.forEach(([x, s], i) => (i ? hole.lineTo(x, -s) : hole.moveTo(x, -s)));
    hole.closePath();
    blank.holes.push(hole);
    const scrapGeo = new ExtrudeGeometry(blank, { depth: T, bevelEnabled: false });
    scrapGeo.rotateX(Math.PI / 2); // shape (x, -s) → world (x, 0, -s); extrusion goes down
    this.scrap = new Mesh(scrapGeo, this.scrapMat);
    this.group.add(this.scrap);

    // The part, as a chain of hinged panels.
    const foot = new Group();
    foot.add(panel(0.6, 0.32, this.steel));
    foot.position.z = -0.05;
    this.group.add(foot);

    this.lipHinge.add(panel(0.6, 0.05, this.steel, 1), bend(0.6, this.steel));
    foot.add(this.lipHinge);

    this.standHinge.position.z = -0.32;
    this.standHinge.add(panel(0.36, 0.16, this.steel), bend(0.36, this.steel));
    foot.add(this.standHinge);

    this.screenHinge.position.z = -0.16;
    this.screenHinge.add(panel(0.9, 0.56, this.steel), bend(0.36, this.steel));
    this.standHinge.add(this.screenHinge);

    for (const [hinge, sign] of [[this.flangeL, -1], [this.flangeR, 1]] as const) {
      const m = new Mesh(new BoxGeometry(0.06, T, 0.56), this.steel);
      m.position.set(sign * 0.03, -T / 2, -0.28);
      const b = bend(0.56, this.steel);
      b.rotation.set(Math.PI / 2, 0, 0);
      b.position.set(0, -T / 2, -0.28);
      hinge.add(m, b);
      hinge.position.x = sign * 0.45;
      this.screenHinge.add(hinge);
    }

    this.topHinge.position.z = -0.56;
    this.topHinge.add(panel(0.9, 0.05, this.steel), bend(0.9, this.steel));
    this.screenHinge.add(this.topHinge);

    // Anchor for the camera and the screen image: centre of the screen panel,
    // a hair above its top face.
    this.screenFace = new Group();
    this.screenFace.position.set(0, 0.0012, -0.28);
    this.screenHinge.add(this.screenFace);

    // Cut path (the outline, closed) and its glowing seam.
    this.path = OUTLINE.map(([x, s]) => new Vector3(x, 0, -s));
    this.path.push(this.path[0]!.clone());
    this.pathLen = [0];
    for (let i = 1; i < this.path.length; i++) this.pathLen.push(this.pathLen[i - 1]! + this.path[i]!.distanceTo(this.path[i - 1]!));
    this.seamMat = new ShaderMaterial({
      uniforms: { uHead: { value: 0 }, uHot: { value: new Color(1, 0.4, 0.1) }, uFade: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float aT;
        varying float vT;
        void main() { vT = aT; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uHead;
        uniform vec3 uHot;
        uniform float uFade;
        varying float vT;
        void main() {
          if (vT > uHead) discard;
          float heat = exp(-(uHead - vT) * 30.0);
          vec3 c = mix(vec3(0.015), uHot * 4.0, heat);
          gl_FragColor = vec4(c, uFade);
        }`,
      transparent: true,
      depthWrite: false,
    });
    this.seam = new Mesh(this.seamGeometry(), this.seamMat);
    this.seam.position.y = 0.0006;
    this.group.add(this.seam);

    // Laser head: body, nozzle, beam and the bright spot where it meets steel.
    this.glow = soft();
    const dark = new MeshStandardMaterial({ color: 0x1c1d20, metalness: 0.6, roughness: 0.4 });
    const body = new Mesh(new BoxGeometry(0.09, 0.12, 0.09), dark);
    body.position.y = 0.13;
    const nozzle = new Mesh(new CylinderGeometry(0.012, 0.028, 0.05, 12), dark);
    nozzle.position.y = 0.05;
    this.beam = new Mesh(new CylinderGeometry(0.0022, 0.0022, 0.026, 6), new MeshBasicMaterial({ color: 0xffffff, blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
    this.beam.position.y = 0.013;
    this.spot = new Sprite(new SpriteMaterial({ map: this.glow, blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
    this.spot.scale.setScalar(0.12);
    this.spot.position.y = 0.003;
    // The cut lights up the steel around it, flickering, in the theme's accent.
    this.cutLight = new PointLight(0xffffff, 0, 0.9, 2);
    this.cutLight.position.y = 0.02;
    this.head.add(body, nozzle, this.beam, this.spot, this.cutLight);
    this.head.visible = false;
    this.group.add(this.head);

    // Sparks: a small CPU particle system, emitted only while the cut advances —
    // stop scrolling and the sparks stop too.
    this.sparkData = new Float32Array(sparkCount * 8);
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(sparkCount * 3), 3));
    geo.setAttribute('color', new BufferAttribute(new Float32Array(sparkCount * 3), 3));
    this.sparks = new Points(geo, new ShaderMaterial({
      uniforms: { uMap: { value: this.glow }, uSize: { value: 0.016 }, uScale: { value: 800 } },
      vertexShader: /* glsl */ `
        uniform float uSize;
        uniform float uScale;
        attribute vec3 color;
        varying vec3 vColor;
        void main() {
          vColor = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = uSize * uScale / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec3 vColor;
        void main() { gl_FragColor = vec4(vColor * texture2D(uMap, gl_PointCoord).a, 1.0); }`,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }));
    this.sparks.frustumCulled = false;
    this.group.add(this.sparks);
  }

  /** A flat ribbon along the cut path; `aT` is the normalised arc length. */
  private seamGeometry(): BufferGeometry {
    const w = 0.0035, total = this.pathLen[this.pathLen.length - 1]!;
    const pos: number[] = [], t: number[] = [], idx: number[] = [];
    for (let i = 0; i < this.path.length - 1; i++) {
      const a = this.path[i]!, b = this.path[i + 1]!;
      const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
      const nx = (-dz / len) * w, nz = (dx / len) * w;
      const steps = Math.max(1, Math.ceil(len / 0.02));
      for (let k = 0; k <= steps; k++) {
        const f = k / steps, x = a.x + dx * f, z = a.z + dz * f;
        const at = (this.pathLen[i]! + len * f) / total;
        const base = pos.length / 3;
        pos.push(x - nx, 0, z - nz, x + nx, 0, z + nz);
        t.push(at, at);
        if (k > 0) idx.push(base - 2, base - 1, base, base - 1, base + 1, base);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('aT', new BufferAttribute(new Float32Array(t), 1));
    g.setIndex(idx);
    return g;
  }

  /** Point on the cut path at fraction `f` (sheet-local). */
  private pointAt(f: number, out: Vector3): Vector3 {
    const total = this.pathLen[this.pathLen.length - 1]!, d = f * total;
    let i = 1;
    while (i < this.pathLen.length - 1 && this.pathLen[i]! < d) i++;
    const a = this.path[i - 1]!, b = this.path[i]!;
    const l0 = this.pathLen[i - 1]!, l1 = this.pathLen[i]!;
    return out.copy(a).lerp(b, l1 > l0 ? (d - l0) / (l1 - l0) : 0);
  }

  setEnv(env: Texture): void {
    this.steel.envMap = env;
    this.scrapMat.envMap = env;
    this.steel.needsUpdate = this.scrapMat.needsUpdate = true;
  }

  setAccent(c: Color): void {
    (this.seamMat.uniforms['uHot']!.value as Color).copy(c);
    (this.beam.material as MeshBasicMaterial).color.copy(c).multiplyScalar(6);
    this.spot.material.color.copy(c).multiplyScalar(3);
    this.accent.copy(c);
  }

  /** Applies the timeline's state; `dt` (s) drives the sparks. `light` scales
   *  the steel's reflections with how many lamps are on. */
  update(s: SheetState, dt: number, light: number): void {
    const ease = (x: number): number => Math.min(1, Math.max(0, x));
    const R = Math.PI / 180;

    this.steel.envMapIntensity = this.scrapMat.envMapIntensity = 0.08 + light * 0.32;

    // Folds. Angles from flat; signs follow the hinge maths in the file header.
    this.lipHinge.rotation.x = -90 * R * ease(s.lip);
    // The neck rises a touch past vertical (95°) carrying the screen with it;
    // the screen then tips back 13°, to stand at 82° like a monitor. A near-
    // vertical neck mirrors the dark room behind the camera, not the lamps
    // above it, so it reads as brushed steel instead of a white slab.
    this.standHinge.rotation.x = 95 * R * ease(s.stand);
    this.screenHinge.rotation.x = -13 * R * ease(s.screen);
    this.flangeL.rotation.z = 90 * R * ease(s.flanges);
    this.flangeR.rotation.z = -90 * R * ease(s.flanges);
    this.topHinge.rotation.x = -90 * R * ease(s.top);

    // Scrap: lifts, slides back off the bench and fades.
    const sc = ease(s.scrap);
    this.scrap.visible = sc < 0.999;
    this.scrap.position.set(0, Math.sin(sc * Math.PI) * 0.12 + sc * 0.05, -sc * 0.9);
    this.scrap.rotation.x = -sc * 0.25;
    this.scrapMat.opacity = 1 - Math.max(0, sc - 0.4) / 0.6;
    this.seamMat.uniforms['uHead']!.value = ease(s.cut);
    this.seamMat.uniforms['uFade']!.value = 1 - sc;
    this.seam.visible = s.cut > 0 && sc < 0.999;

    // Laser head follows the cut; lowered while cutting, parked above otherwise.
    const lz = ease(s.laser);
    this.head.visible = lz > 0.001;
    const p = this.pointAt(ease(s.cut), this.tmp);
    this.head.position.set(p.x, (1 - lz) * 0.6, p.z);
    const firing = lz > 0.98 && s.cut > 0 && s.cut < 1;
    this.firing = firing;
    this.beam.visible = this.spot.visible = firing;
    if (firing) this.spot.scale.setScalar(0.1 + Math.random() * 0.06);
    this.cutLight.color.copy(this.accent);
    this.cutLight.intensity = firing ? 0.25 + Math.random() * 0.2 : 0;

    // Sparks, proportional to how much was cut this frame.
    const advance = Math.abs(s.cut - this.lastCut);
    this.lastCut = s.cut;
    if (firing && advance > 0) this.emit(Math.min(40, Math.ceil(advance * 2600)), p);
    this.stepSparks(dt);
  }

  private emit(n: number, at: Vector3): void {
    const d = this.sparkData;
    for (let k = 0; k < n; k++) {
      const i = this.nextSpark;
      this.nextSpark = (this.nextSpark + 1) % this.sparkCount;
      const a = Math.random() * Math.PI * 2, up = 0.6 + Math.random() * 1.4, out = 0.3 + Math.random() * 0.9;
      d.set([at.x, 0.002, at.z, Math.cos(a) * out, up, Math.sin(a) * out, 0.35 + Math.random() * 0.5, 0], i * 8);
    }
  }

  private stepSparks(dt: number): void {
    const d = this.sparkData;
    const pos = this.sparks.geometry.getAttribute('position') as BufferAttribute;
    const col = this.sparks.geometry.getAttribute('color') as BufferAttribute;
    const hot = this.accent;
    this.alive = 0;
    for (let i = 0; i < this.sparkCount; i++) {
      const o = i * 8;
      const life = d[o + 6]!;
      let age = d[o + 7]!;
      if (life <= 0 || age >= life) { col.setXYZ(i, 0, 0, 0); continue; }
      this.alive++;
      age += dt;
      d[o + 7] = age;
      d[o + 4] = d[o + 4]! - 6 * dt; // gravity
      let y = d[o + 1]! + d[o + 4]! * dt;
      if (y < 0.001) { y = 0.001; d[o + 4] = -d[o + 4]! * 0.3; d[o + 3] = d[o + 3]! * 0.6; d[o + 5] = d[o + 5]! * 0.6; }
      d[o] = d[o]! + d[o + 3]! * dt;
      d[o + 1] = y;
      d[o + 2] = d[o + 2]! + d[o + 5]! * dt;
      pos.setXYZ(i, d[o]!, y, d[o + 2]!);
      // White-hot at birth, cooling to the theme's accent, then gone.
      const k = 1 - age / life, w = k * k;
      col.setXYZ(i, (hot.r + w * 2) * k * 2, (hot.g + w * 1.6) * k * 2, (hot.b + w * 1.2) * k * 2);
    }
    pos.needsUpdate = col.needsUpdate = true;
  }

  dispose(): void {
    this.group.traverse((o) => {
      if (o instanceof Mesh || o instanceof Points) {
        o.geometry.dispose();
        const m = o.material as { dispose(): void };
        m.dispose();
      }
    });
    this.spot.material.dispose();
    this.glow.dispose();
    this.scrapMat.dispose();
  }
}
