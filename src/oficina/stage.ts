// The workshop scene: renderer, camera path and the scroll-driven timeline.
// Built as its own ES module (components/oficina-stage.js) that the small
// <oficina-scene> loader imports on demand — see src/components/oficina-scene.ts
// and docs/oficina-3d.md.
//
// The story, scrubbed by scroll through the #corte section (`story` 0 → 1):
//   0.00  the camera comes down from the hero's wide shot to the bench
//   0.12  the laser cuts the part's outline out of the raw blank (sparks!)
//   0.44  the scrap frame lifts off and is carried away
//   0.54  five bends, in order: lip, stand, screen, side flanges, top lip
//   0.80  the folded monitor boots a terminal
//   0.89  the camera dives into the screen, whose background is the page's;
//         the loader then fades the canvas out onto the page itself, so the
//         AI Workbench section below continues the same picture.
// A GSAP timeline holds the choreography (eases, overlaps, springback on the
// bends); scroll only sets its progress, smoothed a little per frame.
import { gsap } from 'gsap';
import {
  ACESFilmicToneMapping,
  AmbientLight,
  Color,
  HalfFloatType,
  NoToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  Quaternion,
  SRGBColorSpace,
  Scene,
  Vector3,
  WebGLRenderer,
  type Texture,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode, VignetteEffect } from 'postprocessing';
import { loadWorkshop } from './workshop';
import { SCREEN, Sheet, type SheetState } from './sheet';
import { Screen } from './screen';
import type { Lang, OficinaStage, Palette, StageOptions } from './types';

interface CamKey { x: number; y: number; z: number; tx: number; ty: number; tz: number; fov: number }

/** Camera stations (world metres; `fov` is vertical, for a 16:9 viewport). */
const HERO: CamKey = { x: 0, y: 1.85, z: 6.4, tx: 0, ty: 1.75, tz: 0, fov: 50 };
const APPROACH: CamKey = { x: 0, y: 2.0, z: 3.6, tx: 0, ty: 1.15, tz: 0, fov: 45 };
const CUT: CamKey = { x: 0, y: 2.2, z: 1.5, tx: 0, ty: 0.9, tz: -0.02, fov: 42 };
const CUT_DRIFT: Partial<CamKey> = { x: 0.3, y: 2.05, z: 1.4 };
const FOLD: CamKey = { x: 1.3, y: 1.55, z: 1.5, tx: 0, ty: 1.05, tz: -0.08, fov: 40 };

const EXPOSURE = 0.3;

/** Pixel budgets for the canvas (device pixels), per tier. */
const MAX_PIXELS = { low: 1_100_000, high: 2_600_000 } as const;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

export async function createStage(opts: StageOptions): Promise<OficinaStage> {
  const { canvas, tier } = opts;
  const high = tier === 'high';

  const renderer = new WebGLRenderer({ canvas, antialias: !high, powerPreference: high ? 'high-performance' : 'default', stencil: false });
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const camera = new PerspectiveCamera(HERO.fov, 1, 0.05, 40);
  scene.add(camera);

  const workshop = await loadWorkshop(opts.assets);
  scene.add(workshop.root);
  const u = workshop.uniforms;
  const m = workshop.manifest;
  // The bake is normalised to its brightest spot (right under a tube); scale it
  // down so the room reads as a dim workshop with pools of light, in the
  // page's dark register, rather than a bright showroom.
  u.uExposure.value = EXPOSURE;

  // Reflections for the steel: a procedural studio room, prefiltered once.
  const pmrem = new PMREMGenerator(renderer);
  const env: Texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  // The sheet, on the bench, its front edge just inside the bench's front edge.
  const sheet = new Sheet(high ? 260 : 120);
  sheet.setEnv(env);
  sheet.group.position.set(m.benchTop[0], m.benchTop[1] + 0.0015, m.benchTop[2] + 0.57);
  scene.add(sheet.group);
  const screen = new Screen();
  sheet.screenFace.add(screen.group);

  // Real-time lights only for the moving steel (the room's light is baked):
  // one point light per tube fixture, following that fixture's on-level.
  const lamps = m.lamps.map(([x, y, z]) => {
    const l = new PointLight(0xffffff, 0, 9, 2);
    l.position.set(x, y - 0.1, z);
    scene.add(l);
    return l;
  });
  const fill = new AmbientLight(0xffffff, 0.05);
  scene.add(fill);

  // ---- where the folded screen ends up (for the camera's last stations) ----
  const folded: SheetState = { laser: 0, cut: 1, scrap: 1, lip: 1, stand: 1, screen: 1, flanges: 1, top: 1 };
  sheet.update(folded, 0, 0);
  sheet.group.updateMatrixWorld(true);
  const screenPos = sheet.screenFace.getWorldPosition(new Vector3());
  const screenNormal = new Vector3(0, 1, 0).applyQuaternion(sheet.screenFace.getWorldQuaternion(new Quaternion()));
  const FRONT: CamKey = {
    x: screenPos.x + screenNormal.x * 1.25, y: screenPos.y + screenNormal.y * 1.25 + 0.12, z: screenPos.z + screenNormal.z * 1.25,
    tx: screenPos.x, ty: screenPos.y, tz: screenPos.z, fov: 38,
  };

  // ---- the scroll timeline ----
  const cam: CamKey = { ...APPROACH };
  const st: SheetState & { boot: number; dive: number } = { laser: 0, cut: 0, scrap: 0, lip: 0, stand: 0, screen: 0, flanges: 0, top: 0, boot: 0, dive: 0 };
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } })
    .to(cam, { ...CUT, duration: 0.12 }, 0)
    .to(st, { laser: 1, duration: 0.04, ease: 'power2.out' }, 0.08)
    .to(st, { cut: 1, duration: 0.3, ease: 'none' }, 0.12)
    .to(cam, { ...CUT_DRIFT, duration: 0.3, ease: 'none' }, 0.12)
    .to(st, { laser: 0, duration: 0.04, ease: 'power2.in' }, 0.42)
    .to(st, { scrap: 1, duration: 0.08 }, 0.44)
    .to(cam, { ...FOLD, duration: 0.1 }, 0.46)
    // Bends spring back a touch past their angle, like real sheet metal.
    .to(st, { lip: 1, duration: 0.05, ease: 'back.out(2)' }, 0.54)
    .to(st, { stand: 1, duration: 0.08, ease: 'back.out(1.6)' }, 0.59)
    .to(st, { screen: 1, duration: 0.07, ease: 'back.out(1.6)' }, 0.66)
    .to(st, { flanges: 1, duration: 0.06, ease: 'back.out(1.8)' }, 0.72)
    .to(st, { top: 1, duration: 0.04, ease: 'back.out(1.8)' }, 0.76)
    .to(cam, { ...FRONT, duration: 0.1 }, 0.78)
    .to(st, { boot: 1, duration: 0.1, ease: 'none' }, 0.79)
    // Done by 0.98: the last stretch of scroll holds the full screen while the
    // canvas fades out (oficina-scene.ts) and the next section rolls in.
    .to(st, { dive: 1, duration: 0.09, ease: 'power2.in' }, 0.89)
    .set({}, {}, 1);

  // ---- lamps: everything starts dark; switchOn() plays the sequence ----
  const light = { l0: 0, l1: 0, l2: 0, amb: 0.55, neon: 0 };
  let switched = false;
  /** Fluorescent tubes don't fade in, they stutter on. */
  const flicker = (key: keyof typeof light, at: number): gsap.core.Timeline =>
    gsap.timeline({ delay: at }).to(light, {
      keyframes: [{ [key]: 0.7, duration: 0.05 }, { [key]: 0, duration: 0.07 }, { [key]: 0.9, duration: 0.04 }, { [key]: 0.15, duration: 0.12 }, { [key]: 1, duration: 0.25 }],
      ease: 'none',
    });

  // ---- palette (theme), tweened on change ----
  const col = { bg: new Color(), accent: new Color(), lamp: new Color(), amb: new Color() };
  let pal: Palette = opts.palette;
  const applyPalette = (p: Palette, instant: boolean): void => {
    pal = p;
    const to = { bg: new Color(...p.bg), accent: new Color(...p.accent), lamp: new Color(...p.lamp), amb: new Color(...p.ambient) };
    (Object.keys(col) as Array<keyof typeof col>).forEach((k) => {
      if (instant) col[k].copy(to[k]);
      else gsap.to(col[k], { r: to[k].r, g: to[k].g, b: to[k].b, duration: 0.8, ease: 'power2.inOut' });
    });
  };
  applyPalette(opts.palette, true);
  let lang: Lang = opts.lang;

  // ---- post-processing (high tier): bloom on the emitters, laser and sparks ----
  let composer: EffectComposer | null = null;
  if (high) {
    renderer.toneMapping = NoToneMapping; // the ToneMappingEffect does it
    composer = new EffectComposer(renderer, { frameBufferType: HalfFloatType, multisampling: Math.min(4, renderer.capabilities.maxSamples) });
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new EffectPass(camera,
      new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.85, luminanceSmoothing: 0.25, intensity: 1.15, radius: 0.72 }),
      new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
      new VignetteEffect({ darkness: 0.5, offset: 0.32 })));
  } else {
    renderer.toneMapping = ACESFilmicToneMapping;
  }

  // ---- inputs ----
  let heroT = 0, storyT = 0, story = 0;
  let px = 0, py = 0, ptx = 0, pty = 0;
  let last = 0;
  let aspect = 16 / 9;
  let lastKey = '';
  const lost: Array<() => void> = [];
  const onLost = (e: Event): void => { e.preventDefault(); lost.forEach((f) => f()); };
  canvas.addEventListener('webglcontextlost', onLost);

  /** Vertical FOV for this viewport, keeping the 16:9 framing's width on narrower screens. */
  const fovFor = (fov16x9: number): number => {
    if (aspect >= 16 / 9) return fov16x9;
    const half = Math.atan(Math.tan((fov16x9 * Math.PI) / 360) * (16 / 9) / aspect);
    return Math.min(78, (half * 360) / Math.PI);
  };

  /** On screens narrower than fovFor can widen to, how much farther the camera
   *  must stand to keep the 16:9 framing's width (1 when it fits). */
  const fitOut = (fov16x9: number): number => {
    if (aspect >= 16 / 9) return 1;
    const need = Math.tan((fov16x9 * Math.PI) / 360) * (16 / 9) / aspect;
    return need / Math.tan((fovFor(fov16x9) * Math.PI) / 360);
  };

  const resize = (): void => {
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    aspect = w / h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 2 : 1.5, Math.sqrt(MAX_PIXELS[tier] / (w * h))));
    renderer.setSize(w, h, false);
    composer?.setSize(w, h, false);
    camera.aspect = aspect;
    lastKey = ''; // a resized canvas is blank until drawn again
  };
  resize();

  const target = new Vector3();

  const frame = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const k = 1 - Math.exp(-dt * 7);
    story += (storyT - story) * k;
    if (Math.abs(storyT - story) < 1e-4) story = storyT;
    px += (ptx - px) * (1 - Math.exp(-dt * 3));
    py += (pty - py) * (1 - Math.exp(-dt * 3));
    tl.progress(story);

    // Lights and colours → shared room uniforms.
    u.uLamp.value.set(light.l0, light.l1, light.l2);
    u.uAmbient.value = light.amb;
    u.uNeon.value = light.neon;
    u.uLampColor.value.copy(col.lamp);
    u.uAmbColor.value.copy(col.amb);
    u.uAccent.value.copy(col.accent);
    u.uFogColor.value.copy(col.bg);
    renderer.setClearColor(col.bg, 1);
    workshop.update();
    const on = [light.l0, light.l1, light.l2];
    lamps.forEach((l, i) => { l.color.copy(col.lamp); l.intensity = (on[i] ?? 0) * 3.2; });
    sheet.setAccent(col.accent);
    sheet.update(st, dt, (light.l0 + light.l1 + light.l2) / 3);
    const fg = pal.theme === 'alternate' ? '#D1D5DB' : '#D6CCBB';
    screen.draw(st.boot, lang, [col.bg.r, col.bg.g, col.bg.b], [col.accent.r, col.accent.g, col.accent.b], fg);

    // Camera: hero shot → timeline stations, then the dive into the screen.
    const h = clamp01(heroT);
    const sway = 1 - story * 0.85; // pointer parallax fades as the story takes over
    let x = lerp(HERO.x, cam.x, h) + px * 0.35 * sway;
    let y = lerp(HERO.y, cam.y, h) - py * 0.12 * sway;
    let z = lerp(HERO.z, cam.z, h);
    // On portrait screens the caption card covers the lower part of the view;
    // aim a little lower so the work on the bench rides higher in the frame.
    const portrait = clamp01((1.1 - aspect) / 0.6) * h;
    target.set(lerp(HERO.tx, cam.tx, h), lerp(HERO.ty, cam.ty, h) - portrait * 0.22, lerp(HERO.tz, cam.tz, h));
    let fov = fovFor(lerp(HERO.fov, cam.fov, h));
    // In front of the finished monitor, a portrait screen can't widen its view
    // enough to frame it whole: step back instead, until the dive takes over.
    // A quarter farther is enough for the monitor plus a margin; the full 16:9
    // width would shrink it to a thumbnail.
    const front = clamp01((story - 0.76) / 0.08) * h;
    if (front > 0) {
      const back = lerp(1, Math.min(1.25, fitOut(lerp(HERO.fov, cam.fov, h))), front);
      x = target.x + (x - target.x) * back;
      y = target.y + (y - target.y) * back;
      z = target.z + (z - target.z) * back;
    }
    if (st.dive > 0) {
      // Close enough that the screen's height fills the view.
      const fill = (SCREEN.height / 2) / Math.tan((fov * Math.PI) / 360) * 0.92;
      x = lerp(x, screenPos.x + screenNormal.x * fill, st.dive);
      y = lerp(y, screenPos.y + screenNormal.y * fill, st.dive);
      z = lerp(z, screenPos.z + screenNormal.z * fill, st.dive);
      fov = lerp(fov, fov * 0.9, st.dive);
      target.lerp(screenPos, st.dive); // undo the portrait offset: dive dead-centre
    }
    camera.position.set(x, y, z);
    camera.fov = fov;
    camera.lookAt(target);
    camera.updateProjectionMatrix();

    // Skip the draw when nothing on screen changed (idle hero, paused scroll).
    const key = [x, y, z, fov, light.l0, light.l1, light.l2, light.amb, light.neon, col.bg.r, col.accent.r, col.accent.b, story, lang].map((v) => (typeof v === 'number' ? v.toFixed(4) : v)).join();
    if (key === lastKey && !sheet.active) return;
    lastKey = key;
    if (composer) composer.render(dt); else renderer.render(scene, camera);
  };

  // Link the scene's shader programs before the first frame. With
  // KHR_parallel_shader_compile the driver links off the main thread, so the
  // first draw no longer blocks on it (it was the page's longest task).
  await renderer.compileAsync(scene, camera).catch(() => undefined);

  return {
    setScroll(hero, s): void { heroT = hero; storyT = clamp01(s); },
    setPointer(x, y): void { ptx = x; pty = y; },
    switchOn(): void {
      if (switched) return;
      switched = true;
      flicker('neon', 0.1);
      flicker('l1', 0.45);
      flicker('l0', 0.85);
      flicker('l2', 1.05);
      gsap.to(light, { amb: 1, duration: 1.6, delay: 0.3, ease: 'power1.out' });
    },
    setPalette(p): void { applyPalette(p, false); },
    setLang(l): void { lang = l; },
    frame,
    resize,
    onLost(cb): void { lost.push(cb); },
    dispose(): void {
      tl.kill();
      gsap.killTweensOf([light, ...Object.values(col)]);
      canvas.removeEventListener('webglcontextlost', onLost);
      sheet.dispose();
      screen.dispose();
      workshop.dispose();
      env.dispose();
      composer?.dispose();
      renderer.dispose();
    },
  };
}
