// <prancheta-trajetoria labels='{…}'></prancheta-trajetoria>
//
// "Sobre"'s drawing sheet: the trajectory engineering → software as a
// technical drawing that draws itself as the page scrolls. Part A, a
// cut-and-bent bracket with its dimensions, leads along a centre line to
// part B, a software window; numbered balloons point at both, and the parts
// list (bill of materials) beside them is the trajectory itself, one row per
// balloon (src/data/prancheta.ts). A title block closes the sheet.
//
// Plain SVG, no WebGL: it is always there. Strokes draw on (normalised
// `pathLength` + dash offset) and labels fade in, each over its own window of
// the scroll progress; with reduced motion or in reading mode the sheet is
// simply complete. Two layouts — side by side when wide, stacked on a phone —
// picked from the element's own width. Decorative (`aria-hidden`): the about
// text above says the same in words.
//
// Compiled standalone (esbuild IIFE), loaded by a plain <script src>.
import type { PranchetaLabels } from '../data/prancheta';

(function () {
  if (window.customElements && customElements.get('prancheta-trajetoria')) return;

  const NS = 'http://www.w3.org/2000/svg';
  const STYLE = `
    :host { display: block; color: rgba(var(--rgb-text-main), .55); }
    svg { display: block; width: 100%; height: auto; overflow: visible; }
    text { font-family: 'JetBrains Mono', ui-monospace, monospace; fill: currentColor; }
    .s { fill: none; stroke: currentColor; stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; }
    .part { stroke: var(--color-text-main); stroke-width: 2.2; }
    .acc { stroke: var(--color-accent); }
    .amb { stroke: var(--color-support-amber); }
    .center { stroke-dasharray: 14 4 2 4; }
    .t-main { fill: var(--color-text-main); }
    .t-acc { fill: var(--color-accent); }
    .t-amb { fill: var(--color-support-amber); }
  `;

  type Attrs = Record<string, string | number>;
  /** One animated mark: drawn (stroke) or faded (opacity) over [a, b] of the progress. */
  interface Mark { node: SVGElement; a: number; b: number; draw: boolean }

  const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
  const calm = (): boolean =>
    document.documentElement.getAttribute('data-reading') === 'on' ||
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function parse(raw: string | null): PranchetaLabels | null {
    if (!raw || raw.includes('{{')) return null;
    try {
      const v = JSON.parse(raw) as PranchetaLabels;
      return Array.isArray(v.rows) ? v : null;
    } catch {
      return null;
    }
  }

  class PranchetaTrajetoria extends HTMLElement {
    static get observedAttributes(): string[] { return ['labels']; }

    private marks: Mark[] = [];
    private wide = true;
    private raf = 0;
    private shown = -1;
    private readonly onScroll = (): void => { if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.update(); }); };
    private readonly sized = new ResizeObserver(() => {
      const wide = this.getBoundingClientRect().width >= 720;
      if (wide !== this.wide) { this.wide = wide; this.build(); }
    });

    connectedCallback(): void {
      if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
      this.wide = (this.getBoundingClientRect().width || window.innerWidth) >= 720;
      this.build();
      window.addEventListener('scroll', this.onScroll, { passive: true });
      window.addEventListener('resize', this.onScroll);
      this.sized.observe(this);
    }

    disconnectedCallback(): void {
      window.removeEventListener('scroll', this.onScroll);
      window.removeEventListener('resize', this.onScroll);
      this.sized.disconnect();
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }

    attributeChangedCallback(): void {
      if (this.isConnected) this.build();
    }

    /** 0 as the sheet's top comes up past 85% of the viewport; 1 once most of it is in view. */
    private progress(): number {
      if (calm()) return 1;
      const r = this.getBoundingClientRect();
      const vh = window.innerHeight;
      return clamp01((vh * 0.85 - r.top) / (r.height * 0.7 + vh * 0.25));
    }

    private update(): void {
      const p = this.progress();
      if (Math.abs(p - this.shown) < 0.002) return;
      this.shown = p;
      for (const m of this.marks) {
        const k = clamp01((p - m.a) / (m.b - m.a));
        if (m.draw) m.node.style.strokeDashoffset = String(1 - k);
        else m.node.style.opacity = String(k);
      }
    }

    private build(): void {
      const labels = parse(this.getAttribute('labels'));
      const root = this.shadowRoot;
      if (!root || !labels) return;
      this.marks = [];
      this.shown = -1;

      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('aria-hidden', 'true');
      const add = (parent: Element, tag: string, attrs: Attrs, text?: string): SVGElement => {
        const n = document.createElementNS(NS, tag);
        for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
        if (text !== undefined) n.textContent = text;
        parent.appendChild(n);
        return n;
      };
      /** A stroke that draws on over [a, b]. */
      const draw = (parent: Element, tag: string, attrs: Attrs, a: number, b: number): SVGElement => {
        const n = add(parent, tag, { ...attrs, pathLength: 1 });
        n.style.strokeDasharray = '1';
        n.style.strokeDashoffset = '1';
        this.marks.push({ node: n, a, b, draw: true });
        return n;
      };
      /** Anything that fades in over [a, b] (text, dash-dot lines, groups). */
      const fade = <T extends SVGElement>(n: T, a: number, b: number): T => {
        n.style.opacity = '0';
        this.marks.push({ node: n, a, b, draw: false });
        return n;
      };

      // ---- the three blocks, each in its own coordinates ----
      // Drawing: 720 × 380.
      const drawing = add(svg, 'g', {});
      // Part A: a Z bracket, cut and bent (2 mm sheet), side view.
      draw(drawing, 'path', { class: 's part', d: 'M40 300 L130 300 L130 170 L240 170 L240 178 L138 178 L138 308 L40 308 Z' }, 0.06, 0.26);
      fade(add(drawing, 'path', { class: 's center amb', d: 'M120 182 L148 156 M120 312 L148 286' }), 0.2, 0.28);
      // its dimensions
      const dims = add(drawing, 'g', { class: 's amb' });
      draw(dims, 'path', { d: 'M40 316 L40 344 M138 316 L138 344 M40 336 L138 336 M40 336 l8 -4 M40 336 l8 4 M138 336 l-8 -4 M138 336 l-8 4' }, 0.22, 0.32);
      draw(dims, 'path', { d: 'M130 162 L130 134 M240 162 L240 134 M130 142 L240 142 M130 142 l8 -4 M130 142 l8 4 M240 142 l-8 -4 M240 142 l-8 4' }, 0.24, 0.34);
      draw(dims, 'path', { d: 'M146 178 L176 178 M146 300 L176 300 M168 178 L168 300 M168 178 l-4 8 M168 178 l4 8 M168 300 l-4 -8 M168 300 l4 -8' }, 0.26, 0.36);
      fade(add(drawing, 'text', { x: 89, y: 358, 'text-anchor': 'middle', 'font-size': 14, class: 't-amb' }, '98'), 0.3, 0.36);
      fade(add(drawing, 'text', { x: 185, y: 132, 'text-anchor': 'middle', 'font-size': 14, class: 't-amb' }, '110'), 0.32, 0.38);
      fade(add(drawing, 'text', { x: 180, y: 244, 'font-size': 14, class: 't-amb' }, '130'), 0.34, 0.4);
      fade(add(drawing, 'text', { x: 252, y: 196, 'font-size': 13, class: 't-amb' }, 'e = 2'), 0.34, 0.4);
      fade(add(drawing, 'text', { x: 40, y: 378, 'font-size': 15, class: 't-main' }, labels.partA), 0.28, 0.36);
      // The centre line from part A to part B: the trajectory.
      fade(add(drawing, 'path', { class: 's center acc', d: 'M250 174 C 330 174, 360 240, 438 240' }), 0.34, 0.5);
      draw(drawing, 'path', { class: 's acc', d: 'M438 240 l-12 -6 M438 240 l-12 6' }, 0.48, 0.52);
      // Part B: a software window.
      draw(drawing, 'rect', { class: 's part', x: 450, y: 150, width: 250, height: 180, rx: 6 }, 0.46, 0.6);
      draw(drawing, 'path', { class: 's', d: 'M450 172 L700 172' }, 0.54, 0.6);
      for (const [i, cx] of [462, 476, 490].entries()) draw(drawing, 'circle', { class: 's', cx, cy: 161, r: 4 }, 0.55 + i * 0.01, 0.6 + i * 0.01);
      for (const [i, [x, w]] of [[470, 120], [486, 160], [486, 96], [470, 60], [486, 140], [470, 84]].entries()) {
        draw(drawing, 'path', { class: 's', d: `M${x} ${196 + i * 18} l${w} 0` }, 0.58 + i * 0.015, 0.64 + i * 0.015);
      }
      fade(add(drawing, 'text', { x: 666, y: 318, 'text-anchor': 'end', 'font-size': 18, class: 't-acc' }, '</>'), 0.64, 0.7);
      fade(add(drawing, 'text', { x: 450, y: 378, 'font-size': 15, class: 't-main' }, labels.partB), 0.62, 0.7);
      // Balloons: where each line of the parts list sits on the drawing.
      const balloons: Array<[number, number, number, number]> = [
        [60, 80, 80, 300], [160, 80, 134, 236], [300, 96, 300, 186], [420, 74, 470, 160], [640, 84, 610, 214],
      ];
      const t0 = 0.36, step = 0.085;
      balloons.forEach(([bx, by, tx, ty], i) => {
        const a = t0 + i * step, b = a + 0.07;
        const dx = tx - bx, dy = ty - by, len = Math.hypot(dx, dy);
        const sx = bx + (dx / len) * 15, sy = by + (dy / len) * 15;
        draw(drawing, 'path', { class: 's acc', d: `M${sx.toFixed(1)} ${sy.toFixed(1)} L${tx} ${ty}` }, a, b);
        draw(drawing, 'circle', { class: 's acc', cx: bx, cy: by, r: 15 }, a, b);
        fade(add(drawing, 'circle', { cx: tx, cy: ty, r: 3, fill: 'var(--color-accent)' }), a + 0.04, b);
        fade(add(drawing, 'text', { x: bx, y: by + 5, 'text-anchor': 'middle', 'font-size': 15, class: 't-acc' }, String(i + 1)), a + 0.03, b);
      });

      // Bill of materials: 380 × 230.
      const bom = add(svg, 'g', {});
      fade(add(bom, 'text', { x: 0, y: 14, 'font-size': 13, 'letter-spacing': 2, class: 't-amb' }, labels.bom), 0.18, 0.26);
      draw(bom, 'rect', { class: 's', x: 0, y: 26, width: 380, height: 210 }, 0.18, 0.3);
      draw(bom, 'path', { class: 's', d: 'M50 26 L50 236 M300 26 L300 236 M0 56 L380 56' }, 0.24, 0.32);
      const head = labels.head;
      fade(add(bom, 'text', { x: 25, y: 46, 'text-anchor': 'middle', 'font-size': 11, 'letter-spacing': 1 }, head[0] ?? ''), 0.26, 0.32);
      fade(add(bom, 'text', { x: 62, y: 46, 'font-size': 11, 'letter-spacing': 1 }, head[1] ?? ''), 0.26, 0.32);
      fade(add(bom, 'text', { x: 340, y: 46, 'text-anchor': 'middle', 'font-size': 11, 'letter-spacing': 1 }, head[2] ?? ''), 0.26, 0.32);
      labels.rows.forEach((row, i) => {
        const a = t0 + i * step, b = a + 0.07;
        const y = 56 + i * 36;
        if (i > 0) draw(bom, 'path', { class: 's', d: `M0 ${y} L380 ${y}` }, a - 0.02, a + 0.03);
        const g = fade(add(bom, 'g', {}), a + 0.02, b);
        add(g, 'text', { x: 25, y: y + 23, 'text-anchor': 'middle', 'font-size': 14, class: 't-acc' }, String(i + 1));
        // Monospace: ~0.6 em per character; shrink a long line to its column (232 units).
        const size = Math.min(13, 232 / (row.desc.length * 0.6));
        add(g, 'text', { x: 62, y: y + 23, 'font-size': size.toFixed(1), class: 't-main' }, row.desc);
        add(g, 'text', { x: 340, y: y + 23, 'text-anchor': 'middle', 'font-size': 12, class: row.now ? 't-acc' : '' }, row.phase);
      });

      // Title block: 380 × 110.
      const title = add(svg, 'g', {});
      draw(title, 'rect', { class: 's part', x: 0, y: 0, width: 380, height: 110 }, 0.74, 0.86);
      draw(title, 'path', { class: 's', d: 'M0 40 L380 40 M0 76 L380 76 M270 0 L270 40 M190 76 L190 110' }, 0.8, 0.9);
      const tb = fade(add(title, 'g', {}), 0.84, 0.94);
      add(tb, 'text', { x: 14, y: 27, 'font-size': 17, 'letter-spacing': 2, class: 't-main' }, 'OFICINA DIGITAL');
      add(tb, 'text', { x: 325, y: 26, 'text-anchor': 'middle', 'font-size': 12, class: 't-acc' }, labels.sheet);
      add(tb, 'text', { x: 14, y: 63, 'font-size': 13, 'letter-spacing': 1, class: 't-amb' }, labels.title);
      add(tb, 'text', { x: 14, y: 98, 'font-size': 11 }, labels.drawn);
      add(tb, 'text', { x: 204, y: 98, 'font-size': 11 }, `${labels.scale} · 2026`);

      // ---- layout ----
      let W: number, H: number;
      if (this.wide) {
        W = 1200; H = 470;
        drawing.setAttribute('transform', 'translate(36 40)');
        bom.setAttribute('transform', 'translate(790 30)');
        title.setAttribute('transform', 'translate(790 322)');
      } else {
        W = 400; H = 640;
        drawing.setAttribute('transform', 'translate(20 24) scale(.5)');
        bom.setAttribute('transform', 'translate(10 236)');
        title.setAttribute('transform', 'translate(10 500)');
      }
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      // The sheet: drafting grid, border with zone ticks.
      const sheet = document.createElementNS(NS, 'g');
      svg.insertBefore(sheet, svg.firstChild);
      const defs = add(sheet, 'defs', {});
      const pat = add(defs, 'pattern', { id: 'grid', width: 20, height: 20, patternUnits: 'userSpaceOnUse' });
      add(pat, 'path', { d: 'M20 0 L0 0 0 20', fill: 'none', stroke: 'currentColor', 'stroke-width': 0.5, opacity: 0.35 });
      fade(add(sheet, 'rect', { x: 12, y: 12, width: W - 24, height: H - 24, fill: 'url(#grid)', opacity: 0.5 }), 0, 0.1);
      draw(sheet, 'rect', { class: 's', x: 4, y: 4, width: W - 8, height: H - 8 }, 0, 0.12);
      draw(sheet, 'rect', { class: 's', x: 12, y: 12, width: W - 24, height: H - 24 }, 0.02, 0.14);
      const ticks: string[] = [];
      for (let i = 1; i < 6; i++) { const x = (W * i) / 6; ticks.push(`M${x} 4 L${x} 12 M${x} ${H - 12} L${x} ${H - 4}`); }
      for (let i = 1; i < 4; i++) { const y = (H * i) / 4; ticks.push(`M4 ${y} L12 ${y} M${W - 12} ${y} L${W - 4} ${y}`); }
      fade(add(sheet, 'path', { class: 's', d: ticks.join(' ') }), 0.06, 0.14);

      const style = document.createElement('style');
      style.textContent = STYLE;
      root.replaceChildren(style, svg);
      this.update();
    }
  }
  customElements.define('prancheta-trajetoria', PranchetaTrajetoria);
})();
