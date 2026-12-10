// <painel-ferramentas assets="./assets/3d/oficina/" sel="llm" nonce="3"></painel-ferramentas>
//
// The AI Workbench's 3D pegboard: each skill of the terminal is a tool on the
// board (see src/oficina/ferramentas.ts). It mirrors the page's selection —
// `sel` is the selected skill id, `nonce` bumps on every click, so clicking the
// same command again replays the lift — and clicking a tool dispatches
// `oficina-skill` ({ detail: { id } }, bubbling, composed), which the page's
// logic handles exactly like a click on the terminal's command.
//
// Progressive enhancement: the terminal is the real interface, this is an
// extra. `<html data-painel>` says what to show — `off` (reduced motion,
// reading mode, data saver, no WebGL 2…), `pending` (will show: space
// reserved, loading when near) or `live`; the page's CSS hides the panel
// unless pending/live. (On <html>, not on this element: the DC runtime drops
// attributes an element sets on itself when it re-renders.) The renderer is downloaded only when
// the panel comes within a screen of the viewport, and draws only while
// visible.
//
// The DC runtime re-creates custom elements after mounting, so the canvas
// (and its WebGL context) belongs to this module and moves into whichever
// <painel-ferramentas> is connected.
//
// Compiled standalone (esbuild IIFE), loaded by a plain <script src>.
import { detectTier } from '../oficina/quality';
import { readPalette } from '../oficina/palette';
import type { Tier } from '../oficina/types';
import type { Painel } from '../oficina/ferramentas';

(function () {
  if (window.customElements && customElements.get('painel-ferramentas')) return;

  const SELF = (document.currentScript as HTMLScriptElement | null)?.src;
  const STAGE_URL = SELF ? new URL('ferramentas-stage.js', SELF).href : './components/ferramentas-stage.js';
  const root = document.documentElement;
  const STYLE = ':host{display:block}canvas{display:block;width:100%;height:100%;touch-action:pan-y;outline:none}';

  let element: PainelFerramentas | null = null;
  let tier: Tier | null = null; // decided on first connect
  let state: 'off' | 'pending' | 'live' = 'off';
  let painel: Painel | null = null;
  let canvas: HTMLCanvasElement | null = null;
  let raf = 0;
  let visible = false;
  let generation = 0;
  let selId = '';
  let nonce = '';

  const reading = (): boolean => root.getAttribute('data-reading') === 'on';
  /** Before the runtime interpolates, attributes hold the raw `{{ … }}`. */
  const clean = (v: string | null): string => (v && !v.includes('{{') ? v : '');

  function setState(s: typeof state): void {
    state = s;
    root.setAttribute('data-painel', s);
  }

  // ---- observers, re-pointed at whichever element is current ----
  const near = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting && state === 'pending' && !canvas) void boot();
  }, { rootMargin: '100% 0px' });
  const onScreen = new IntersectionObserver((entries) => {
    for (const e of entries) visible = e.isIntersecting;
    if (visible && painel && !raf) raf = requestAnimationFrame(loop);
  });
  const sized = new ResizeObserver(() => resize());

  function watch(el: HTMLElement): void {
    near.disconnect(); onScreen.disconnect(); sized.disconnect();
    near.observe(el); onScreen.observe(el); sized.observe(el);
  }

  function resize(): void {
    if (!painel || !element) return;
    const r = element.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) painel.resize(r.width, r.height);
  }

  function loop(now: number): void {
    raf = 0;
    if (!painel || !visible || document.hidden) return;
    raf = requestAnimationFrame(loop);
    painel.frame(now);
  }

  // ---- pointer ----
  const norm = (ev: PointerEvent | MouseEvent): { x: number; y: number } => {
    const r = canvas!.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * 2 - 1, y: ((ev.clientY - r.top) / r.height) * 2 - 1 };
  };
  const onMove = (ev: PointerEvent): void => { if (ev.pointerType !== 'touch') painel?.setPointer(norm(ev)); };
  const onLeave = (): void => { painel?.setPointer(null); };
  const onClick = (ev: MouseEvent): void => {
    const p = norm(ev);
    const id = painel?.pick(p.x, p.y);
    if (id) element?.dispatchEvent(new CustomEvent('oficina-skill', { detail: { id }, bubbles: true, composed: true }));
  };

  /** Decides whether this visitor gets the panel at all (cheap, no download). */
  function arm(): void {
    tier = detectTier(reading());
    setState(tier === 'off' ? 'off' : 'pending');
  }

  async function boot(): Promise<void> {
    if (!tier || tier === 'off' || painel || canvas) return;
    const gen = ++generation;
    setState('pending');
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    element?.shadowRoot?.append(canvas);
    const assets = element?.getAttribute('assets') || './assets/3d/oficina/';
    try {
      const mod = (await import(/* @vite-ignore */ STAGE_URL)) as typeof import('./ferramentas-stage');
      const p = await mod.createPainel({ canvas, tier, assets: new URL(assets, location.href).href, palette: readPalette() });
      if (gen !== generation) { p.dispose(); return; }
      painel = p;
      p.setPalette(readPalette()); // the theme may have changed while loading
      p.select(selId, false);
      p.onLost(() => teardown());
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerleave', onLeave);
      canvas.addEventListener('click', onClick);
      resize();
      setState('live');
      canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease' });
      if (visible) raf = requestAnimationFrame(loop);
    } catch (err) {
      console.warn('[painel-ferramentas] 3D panel unavailable; the terminal still works.', err);
      if (gen === generation) teardown();
    }
  }

  function teardown(): void {
    generation++;
    cancelAnimationFrame(raf);
    raf = 0;
    painel?.dispose();
    painel = null;
    canvas?.remove();
    canvas = null;
    setState('off');
  }

  new MutationObserver((records) => {
    for (const rec of records) {
      if (rec.attributeName === 'data-theme') painel?.setPalette(readPalette());
      if (rec.attributeName === 'data-reading') {
        teardown();
        arm(); // re-armed: the proximity observer boots it again when near
        if (element) watch(element);
      }
    }
  }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-reading'] });

  class PainelFerramentas extends HTMLElement {
    static get observedAttributes(): string[] { return ['sel', 'nonce']; }

    connectedCallback(): void {
      element = this;
      if (!this.shadowRoot) {
        const shadow = this.attachShadow({ mode: 'open' });
        const style = document.createElement('style');
        style.textContent = STYLE;
        shadow.append(style);
      }
      if (canvas) this.shadowRoot!.append(canvas); // hand over the live canvas
      if (tier === null) arm();
      selId = clean(this.getAttribute('sel')) || selId;
      nonce = clean(this.getAttribute('nonce')) || nonce;
      painel?.select(selId, false);
      watch(this);
    }

    disconnectedCallback(): void {
      if (element === this) { element = null; near.disconnect(); onScreen.disconnect(); sized.disconnect(); }
    }

    attributeChangedCallback(name: string, _old: string | null, value: string | null): void {
      if (element !== this) return;
      const v = clean(value);
      if (!v) return;
      if (name === 'sel' && v !== selId) { selId = v; painel?.select(v, false); }
      if (name === 'nonce' && v !== nonce) {
        nonce = v;
        // A click on the already-selected command replays the lift.
        painel?.select(selId, true);
      }
    }
  }
  customElements.define('painel-ferramentas', PainelFerramentas);
})();
