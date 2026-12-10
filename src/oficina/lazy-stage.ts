// The lifecycle shared by the page's in-flow 3D elements (<painel-ferramentas>,
// <linha-producao>): a small always-loaded custom element that decides whether
// this visitor gets the scene at all, downloads the renderer only when the
// element comes within a screen of the viewport, draws only while visible,
// and turns a click on the scene into a page event.
//
//   • `<html {stateAttr}>` says what to show: `off` (reduced motion, reading
//     mode, data saver, no WebGL 2…), `pending` (will show: space reserved,
//     loading when near) or `live`. The page's CSS hides the element unless
//     pending/live. It lives on <html>, not on the element, because the DC
//     runtime drops attributes an element sets on itself when it re-renders.
//   • The runtime also re-creates custom elements after mounting, so the canvas
//     (and its WebGL context) belongs to the module and moves into whichever
//     element is connected.
//   • Reading mode (`<html data-reading>`) tears the scene down and re-arms
//     it when switched off; theme changes re-read the palette.
//
// Must be called while the element's own <script> runs (it resolves the
// renderer's URL next to `document.currentScript`).
import { detectTier } from './quality';
import { readPalette } from './palette';
import type { Palette, Tier } from './types';

/** What a scene must offer to be driven by defineLazyStage. */
export interface LazyStage {
  setPalette(p: Palette): void;
  /** Normalised pointer in [-1, 1] over the canvas, or null when it leaves. */
  setPointer(p: { x: number; y: number } | null): void;
  /** The id of what is under a normalised point, if anything. */
  pick(x: number, y: number): string | null;
  frame(now: number): void;
  resize(width: number, height: number): void;
  onLost(cb: () => void): void;
  dispose(): void;
}

export interface StageInit {
  canvas: HTMLCanvasElement;
  tier: Exclude<Tier, 'off'>;
  /** Absolute URL of the assets folder, with a trailing slash. */
  assets: string;
  palette: Palette;
}

export interface LazyStageSpec<S extends LazyStage> {
  tag: string;
  /** Attribute on <html> holding off | pending | live. */
  stateAttr: string;
  /** The renderer's ES module, a file next to the element's script. */
  module: string;
  /** Imports the module (given its absolute URL) and builds the scene. */
  create(url: string, init: StageInit): Promise<S>;
  /** Event dispatched (bubbling, composed) with `{ id }` when the scene is clicked. */
  event: string;
  /** Prefix of the console warning when the scene can't start. */
  label: string;
  /** Element attributes to follow (passed to `sync`). */
  observed?: readonly string[];
  /** Brings the scene in line with the element: on connect and when ready
   *  (`changed` null) and when an observed attribute changes. */
  sync?(stage: S | null, el: HTMLElement, changed: string | null): void;
  /** Called every drawn frame, before the scene draws. */
  beforeFrame?(stage: S, el: HTMLElement): void;
}

/** Before the runtime interpolates, attributes hold the raw `{{ … }}`. */
export const clean = (v: string | null): string => (v && !v.includes('{{') ? v : '');

const STYLE = ':host{display:block}canvas{display:block;width:100%;height:100%;touch-action:pan-y;outline:none}';

export function defineLazyStage<S extends LazyStage>(spec: LazyStageSpec<S>): void {
  if (!window.customElements || customElements.get(spec.tag)) return;
  const self = (document.currentScript as HTMLScriptElement | null)?.src;
  const url = self ? new URL(spec.module, self).href : `./components/${spec.module}`;
  const root = document.documentElement;

  let element: HTMLElement | null = null;
  let tier: Tier | null = null; // decided on first connect
  let state: 'off' | 'pending' | 'live' = 'off';
  let stage: S | null = null;
  let canvas: HTMLCanvasElement | null = null;
  let raf = 0;
  let visible = false;
  let generation = 0;

  const reading = (): boolean => root.getAttribute('data-reading') === 'on';
  const setState = (s: typeof state): void => { state = s; root.setAttribute(spec.stateAttr, s); };

  // ---- observers, re-pointed at whichever element is current ----
  const near = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting && state === 'pending' && !canvas) void boot();
  }, { rootMargin: '100% 0px' });
  const onScreen = new IntersectionObserver((entries) => {
    for (const e of entries) visible = e.isIntersecting;
    if (visible && stage && !raf) raf = requestAnimationFrame(loop);
  });
  const sized = new ResizeObserver(() => resize());
  const unwatch = (): void => { near.disconnect(); onScreen.disconnect(); sized.disconnect(); };
  const watch = (el: HTMLElement): void => { unwatch(); near.observe(el); onScreen.observe(el); sized.observe(el); };

  function resize(): void {
    if (!stage || !element) return;
    const r = element.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) stage.resize(r.width, r.height);
  }

  function loop(now: number): void {
    raf = 0;
    if (!stage || !visible || document.hidden) return;
    raf = requestAnimationFrame(loop);
    if (element) spec.beforeFrame?.(stage, element);
    stage.frame(now);
  }

  // ---- pointer ----
  const norm = (ev: MouseEvent): { x: number; y: number } => {
    const r = canvas!.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * 2 - 1, y: ((ev.clientY - r.top) / r.height) * 2 - 1 };
  };
  const onMove = (ev: PointerEvent): void => { if (ev.pointerType !== 'touch') stage?.setPointer(norm(ev)); };
  const onLeave = (): void => { stage?.setPointer(null); };
  const onClick = (ev: MouseEvent): void => {
    const p = norm(ev);
    const id = stage?.pick(p.x, p.y);
    if (id) element?.dispatchEvent(new CustomEvent(spec.event, { detail: { id }, bubbles: true, composed: true }));
  };

  /** Decides whether this visitor gets the scene at all (cheap, no download). */
  function arm(): void {
    tier = detectTier(reading());
    setState(tier === 'off' ? 'off' : 'pending');
  }

  async function boot(): Promise<void> {
    if (!tier || tier === 'off' || stage || canvas) return;
    const gen = ++generation;
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    element?.shadowRoot?.append(canvas);
    const assets = element?.getAttribute('assets') || './assets/3d/oficina/';
    try {
      const s = await spec.create(url, { canvas, tier, assets: new URL(assets, location.href).href, palette: readPalette() });
      if (gen !== generation) { s.dispose(); return; }
      stage = s;
      s.setPalette(readPalette()); // the theme may have changed while loading
      if (element) spec.sync?.(s, element, null);
      s.onLost(() => teardown());
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerleave', onLeave);
      canvas.addEventListener('click', onClick);
      resize();
      setState('live');
      canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease' });
      if (visible) raf = requestAnimationFrame(loop);
    } catch (err) {
      console.warn(`[${spec.label}] 3D unavailable; the page works without it.`, err);
      if (gen === generation) teardown();
    }
  }

  function teardown(): void {
    generation++;
    cancelAnimationFrame(raf);
    raf = 0;
    stage?.dispose();
    stage = null;
    canvas?.remove();
    canvas = null;
    setState('off');
  }

  new MutationObserver((records) => {
    for (const rec of records) {
      if (rec.attributeName === 'data-theme') stage?.setPalette(readPalette());
      if (rec.attributeName === 'data-reading') {
        teardown();
        arm(); // re-armed: the proximity observer boots it again when near
        if (element) watch(element);
      }
    }
  }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-reading'] });

  class LazyStageElement extends HTMLElement {
    static get observedAttributes(): string[] { return [...(spec.observed ?? [])]; }

    connectedCallback(): void {
      element = this;
      if (!this.shadowRoot) {
        const style = document.createElement('style');
        style.textContent = STYLE;
        this.attachShadow({ mode: 'open' }).append(style);
      }
      if (canvas) this.shadowRoot!.append(canvas); // hand over the live canvas
      if (tier === null) arm();
      spec.sync?.(stage, this, null);
      watch(this);
    }

    disconnectedCallback(): void {
      if (element === this) { element = null; unwatch(); }
    }

    attributeChangedCallback(name: string): void {
      if (element === this) spec.sync?.(stage, this, name);
    }
  }
  customElements.define(spec.tag, LazyStageElement);
}
