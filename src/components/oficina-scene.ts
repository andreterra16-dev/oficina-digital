// <oficina-scene assets="./assets/3d/oficina/" lang="pt"></oficina-scene>
//
// The workshop experience ("A Oficina"): a full-viewport three.js scene behind
// the hero and the cut-and-bend section (#corte). This file is the small,
// always-loaded half; the renderer (three.js + GSAP + postprocessing) lives in
// components/oficina-stage.js and is imported only when it will be used.
//
// Progressive enhancement, in layers:
//   • `off` tier (reduced motion, reading mode, data saver, no WebGL 2, very
//     low memory): nothing is downloaded and the page is the plain page; #corte
//     shows its story as a static list.
//   • Otherwise <html> gets `oficina-pending` at once (the CSS makes room for
//     the scrolled story) and `oficina-live` when the scene is ready. Any
//     failure removes both, back to the plain page.
//   • Reading mode (`<html data-reading="on">`, toggled from the header) tears
//     the whole thing down live, and switching it off builds it again.
//
// The canvas is appended to <body>, outside the template's React tree: the DC
// runtime re-creates its own elements after mounting, and a canvas living in
// one of them would be thrown away with it. One scene per page, owned by this
// module, whichever <oficina-scene> element is currently connected.
//
// Compiled standalone (esbuild IIFE), loaded by a plain <script src>.
import Lenis from 'lenis';
import { detectTier } from '../oficina/quality';
import { readPalette } from '../oficina/palette';
import type { Lang, OficinaStage, Tier } from '../oficina/types';

(function () {
  if (window.customElements && customElements.get('oficina-scene')) return;

  const SELF = (document.currentScript as HTMLScriptElement | null)?.src;
  const STAGE_URL = SELF ? new URL('oficina-stage.js', SELF).href : './components/oficina-stage.js';
  const root = document.documentElement;

  /** Story thresholds for the captions in #corte (see stage.ts for the beats). */
  const STEPS = [0, 0.1, 0.44, 0.8] as const;

  const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

  /** Resolves once the boot overlay's one-shot animation has finished (or
   *  after 3s without one), so the lights come on where they can be seen. */
  function bootDone(): Promise<void> {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const tick = (): void => {
        const anims = document.getElementById('boot-overlay')?.getAnimations?.() ?? [];
        if (anims.length) { void Promise.all(anims.map((a) => a.finished.catch(() => undefined))).then(() => resolve()); return; }
        if (performance.now() - t0 > 3000) { resolve(); return; }
        requestAnimationFrame(tick);
      };
      tick();
    });
  }

  // ------------------------------------------------------------ the controller

  let element: OficinaScene | null = null;
  let tier: Tier = 'off';
  let stage: OficinaStage | null = null;
  let canvas: HTMLCanvasElement | null = null;
  let lenis: Lenis | null = null;
  let raf = 0;
  let generation = 0; // bumps on teardown, so a late-arriving stage is discarded

  const langOf = (): Lang => (element?.getAttribute('lang') === 'en' ? 'en' : 'pt');
  const reading = (): boolean => root.getAttribute('data-reading') === 'on';

  /** Not cached: the DC runtime can swap #corte for a fresh element at any
   *  render, so compare against the live attribute (a cheap read). */
  function setStep(step: string): void {
    const corte = document.getElementById('corte');
    if (corte && corte.getAttribute('data-step') !== step) corte.setAttribute('data-step', step);
  }

  function loop(now: number): void {
    raf = requestAnimationFrame(loop);
    if (!stage || !canvas) return;
    const corte = document.getElementById('corte');
    if (!corte) { canvas.style.visibility = 'hidden'; return; }
    const r = corte.getBoundingClientRect();
    const vh = window.innerHeight;
    // The canvas sits behind the hero and #corte only; past #corte the opaque
    // sections cover it anyway, so stop drawing altogether.
    const visible = r.bottom > 0;
    canvas.style.visibility = visible ? 'visible' : 'hidden';
    const story = clamp01(-r.top / Math.max(1, r.height - vh));
    let step = 'none';
    if (r.top < vh * 0.45) STEPS.forEach((t, i) => { if (story >= t) step = String(i); });
    setStep(step);
    // The dive ends on a full screen in the page's own colour; fade the canvas
    // out onto the page itself, so the next section continues it seamlessly.
    const f = clamp01((story - 0.95) / 0.05);
    canvas.style.setProperty('--oficina-opacity', String(1 - f * f * (3 - 2 * f)));
    if (!visible || document.hidden) return;
    stage.setScroll(clamp01(1 - r.top / vh), story);
    stage.frame(now);
  }

  function onPointer(ev: PointerEvent): void {
    stage?.setPointer((ev.clientX / window.innerWidth) * 2 - 1, (ev.clientY / window.innerHeight) * 2 - 1);
  }
  function onResize(): void { stage?.resize(); }

  async function boot(): Promise<void> {
    tier = detectTier(reading());
    if (tier === 'off') { teardown(); return; }
    if (stage || canvas) return;
    const gen = ++generation;
    root.classList.add('oficina-pending');
    lenis = new Lenis({ autoRaf: true, anchors: true, allowNestedScroll: true, lerp: 0.12 });

    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.id = 'oficina-canvas';
    document.body.prepend(canvas);
    const assets = element?.getAttribute('assets') || './assets/3d/oficina/';
    try {
      const mod = (await import(/* @vite-ignore */ STAGE_URL)) as typeof import('./oficina-stage');
      const s = await mod.createStage({ canvas, tier, assets: new URL(assets, location.href).href, lang: langOf(), palette: readPalette() });
      if (gen !== generation) { s.dispose(); return; } // torn down meanwhile
      stage = s;
      // Theme and language may have changed while the module loaded (the page
      // applies the saved theme on mount, which is usually *during* the load):
      // catch up with the live values, or the scene would keep the boot-time ones.
      s.setPalette(readPalette());
      s.setLang(langOf());
      s.onLost(() => teardown());
      root.classList.add('oficina-live');
      // Fade in once; per-frame opacity (the end-of-story fade) is a CSS
      // variable, so it never fights a transition.
      canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1200, easing: 'ease' });
      window.addEventListener('pointermove', onPointer, { passive: true });
      window.addEventListener('resize', onResize);
      raf = requestAnimationFrame(loop);
      void bootDone().then(() => { if (stage === s) s.switchOn(); });
    } catch (err) {
      console.warn('[oficina] scene unavailable, showing the plain page.', err);
      if (gen === generation) teardown();
    }
  }

  function teardown(): void {
    generation++;
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('resize', onResize);
    stage?.dispose();
    stage = null;
    canvas?.remove();
    canvas = null;
    lenis?.destroy();
    lenis = null;
    root.classList.remove('oficina-pending', 'oficina-live');
    setStep('none');
  }

  // Theme and reading mode live on <html> (set by the page's logic).
  new MutationObserver((records) => {
    for (const rec of records) {
      if (rec.attributeName === 'data-theme') stage?.setPalette(readPalette());
      if (rec.attributeName === 'data-reading') { if (reading()) teardown(); else void boot(); }
    }
  }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-reading'] });

  // ------------------------------------------------------------ the element

  class OficinaScene extends HTMLElement {
    static get observedAttributes(): string[] { return ['lang']; }

    connectedCallback(): void {
      element = this;
      if (!stage && !canvas) void boot();
    }

    disconnectedCallback(): void {
      if (element === this) element = null;
    }

    attributeChangedCallback(name: string): void {
      if (name === 'lang' && element === this) stage?.setLang(langOf());
    }
  }
  customElements.define('oficina-scene', OficinaScene);
})();
