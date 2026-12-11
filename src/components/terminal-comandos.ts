// <terminal-comandos labels="{…}"></terminal-comandos>, once, at the end of the page.
//
// The command terminal: Ctrl+K (⌘K on a Mac), "/" or the header's ">_" button
// opens it; typing filters the commands, ↑↓ choose, Enter runs, Esc closes.
// The commands and labels come in `labels` (JSON, the active language; see
// src/data/comandos.ts), so the element only knows how to run one:
//   `#id`          scroll to a section (through an anchor, so the page's
//                  smooth scroll handles it) and move focus to its heading
//   `#projeto-x`   open a project: the page's own shareable link
//   `skill:id`     `oficina-skill` ({ id, from: 'comandos' }), like the pegboard
//   `acao:x`       `oficina-comando` ({ acao }), handled by the page's logic
//   `url:…`        a new tab
//
// A native modal <dialog>: it keeps focus inside, makes the page inert and
// gives focus back on close. Built on first open, so it costs nothing before.
//
// The DC runtime re-creates the element after it mounts, so the keyboard
// shortcut and the header button are listened to once, at the document, and
// always reach the element currently on the page.
//
// Compiled standalone (esbuild IIFE), loaded by a plain <script src>.
(function () {
  if (window.customElements && customElements.get('terminal-comandos')) return;

  interface Item { nome: string; desc: string; alvo: string; chaves: string }
  interface Grupo { nome: string; itens: Item[] }
  interface Labels { titulo: string; placeholder: string; vazio: string; ajuda: string; teclas: string; fechar: string; grupos: Grupo[] }

  const EMPTY: Labels = { titulo: '', placeholder: '', vazio: '', ajuda: '', teclas: '', fechar: '', grupos: [] };

  function parse(json: string | null): Labels {
    try {
      const v = JSON.parse(json ?? '') as Partial<Labels>;
      return { ...EMPTY, ...v, grupos: Array.isArray(v.grupos) ? v.grupos : [] };
    } catch {
      return EMPTY;
    }
  }

  /** Lowercase, no accents: "codigo" finds "código". */
  const norm = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const CSS = `
    :host { display: contents; }
    dialog { width: min(640px, calc(100vw - 24px)); max-height: min(560px, calc(100vh - 80px)); margin: 12vh auto auto; padding: 0;
      display: none; flex-direction: column; overflow: hidden;
      background: var(--color-bg-elevated, #26231F); color: var(--color-text-main, #F1EADD);
      border: 1px solid rgba(var(--rgb-text-main, 241, 234, 221), .2); border-radius: 4px;
      box-shadow: 0 30px 80px rgba(0, 0, 0, .55); font-family: var(--font-mono, monospace); font-size: 13px; }
    dialog[open] { display: flex; }
    dialog::backdrop { background: rgba(10, 9, 8, .6); }
    @media (prefers-reduced-motion: no-preference) { dialog[open] { animation: in .16s ease-out; } }
    @keyframes in { from { opacity: 0; transform: translateY(-6px); } }
    .bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 14px;
      border-bottom: 1px solid rgba(var(--rgb-text-main, 241, 234, 221), .12); background: rgba(var(--rgb-text-main, 241, 234, 221), .04);
      font-size: 10.5px; letter-spacing: .16em; text-transform: uppercase; color: var(--color-text-sec, #A69C8C); }
    .bar h2 { margin: 0; font: inherit; }
    .x { background: none; border: 1px solid rgba(var(--rgb-text-main, 241, 234, 221), .22); border-radius: 3px; color: inherit;
      font: inherit; letter-spacing: .1em; padding: 3px 7px; cursor: pointer; }
    .x:hover { color: var(--color-text-main, #F1EADD); }
    .linha { display: flex; align-items: center; gap: 10px; padding: 14px 16px; border-bottom: 1px solid rgba(var(--rgb-text-main, 241, 234, 221), .12); }
    .linha span { color: var(--color-accent, #E4622E); }
    input { flex: 1; min-width: 0; background: none; border: 0; outline: 0; color: inherit; font: inherit; font-size: 15px; }
    input::placeholder { color: var(--color-text-muted, #999081); }
    .lista { flex: 1; overflow: auto; margin: 0; padding: 6px 0 10px; list-style: none; }
    .g { padding: 12px 16px 4px; font-size: 10px; letter-spacing: .18em; text-transform: uppercase; color: var(--color-support-amber, #E0A544); }
    [role="option"] { display: flex; align-items: baseline; gap: 14px; margin: 0 8px; padding: 8px 10px; border-left: 2px solid transparent; border-radius: 2px; cursor: pointer; }
    [role="option"] b { font-weight: 500; white-space: nowrap; }
    [role="option"] small { flex: 1; min-width: 0; font-size: 12px; color: var(--color-text-sec, #A69C8C); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    [role="option"][aria-selected="true"] { background: rgba(var(--rgb-accent, 228, 98, 46), .12); border-left-color: var(--color-accent, #E4622E); }
    [role="option"][aria-selected="true"]::after { content: '↵'; color: var(--color-accent, #E4622E); }
    .vazio { padding: 18px 18px 8px; color: var(--color-text-sec, #A69C8C); }
    .pe { padding: 9px 16px; border-top: 1px solid rgba(var(--rgb-text-main, 241, 234, 221), .12); font-size: 10.5px; color: var(--color-text-muted, #999081); }
    @media (max-width: 560px) { [role="option"] { flex-direction: column; gap: 2px; } [role="option"] small { white-space: normal; } [role="option"][aria-selected="true"]::after, .pe { display: none; } }
  `;

  class TerminalComandos extends HTMLElement {
    static get observedAttributes(): string[] { return ['labels']; }

    private dialog: HTMLDialogElement | null = null;
    private input: HTMLInputElement | null = null;
    private list: HTMLUListElement | null = null;
    private shown: Item[] = [];
    private active = 0;

    attributeChangedCallback(): void {
      // The language changed while open: redraw in it.
      if (this.dialog?.open) this.draw();
    }

    get labels(): Labels { return parse(this.getAttribute('labels')); }

    open(): void {
      if (!this.dialog) this.build();
      if (!this.dialog || this.dialog.open) return;
      this.input!.value = '';
      this.draw();
      this.dialog.showModal();
      this.input!.focus();
    }

    private build(): void {
      const sr = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
      sr.innerHTML = `<style>${CSS}</style>
        <dialog aria-labelledby="t" aria-describedby="d">
          <div class="bar"><h2 id="t"></h2><button class="x" type="button">esc</button></div>
          <p id="d" hidden></p>
          <div class="linha"><span aria-hidden="true">$</span><input type="text" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="l" autocomplete="off" spellcheck="false"></div>
          <ul class="lista" id="l" role="listbox" aria-labelledby="t"></ul>
          <div class="pe" aria-hidden="true"></div>
        </dialog>`;
      this.dialog = sr.querySelector('dialog');
      this.input = sr.querySelector('input');
      this.list = sr.querySelector('ul');
      sr.querySelector('.x')!.addEventListener('click', () => this.dialog?.close());
      this.dialog!.addEventListener('click', (e) => { if (e.target === this.dialog) this.dialog?.close(); });
      this.input!.addEventListener('input', () => this.draw());
      this.input!.addEventListener('keydown', (e) => this.key(e));
      this.list!.addEventListener('click', (e) => {
        const li = (e.target as Element).closest<HTMLElement>('[role="option"]');
        const i = Number(li?.dataset['i']);
        if (li && this.shown[i]) this.run(this.shown[i]);
      });
    }

    private key(e: KeyboardEvent): void {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!this.shown.length) return;
        this.active = (this.active + (e.key === 'ArrowDown' ? 1 : -1) + this.shown.length) % this.shown.length;
        this.mark();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const it = this.shown[this.active];
        if (it) this.run(it);
      }
    }

    /** The commands matching what is typed ("help" or nothing: all of them). */
    private draw(): void {
      const L = this.labels;
      const sr = this.shadowRoot!;
      sr.getElementById('t')!.textContent = L.titulo;
      sr.getElementById('d')!.textContent = L.ajuda;
      // The name starts with what the button shows (WCAG 2.5.3).
      sr.querySelector('.x')!.setAttribute('aria-label', 'esc: ' + L.fechar);
      sr.querySelector('.pe')!.textContent = L.teclas;
      this.input!.placeholder = L.placeholder;
      this.input!.setAttribute('aria-label', L.placeholder);
      const q = norm(this.input!.value.trim());
      const words = q === 'help' || q === '?' || q === 'ajuda' ? [] : q.split(/\s+/).filter(Boolean);
      /** How well a command answers what is typed: its name first (whole,
       *  then its start), then its key words, then its description; -1 if a
       *  word is found nowhere. The best one is the one Enter runs. */
      const score = (it: Item): number => {
        if (!words.length) return 0;
        const nome = norm(it.nome), chaves = norm(it.chaves), desc = norm(it.desc);
        let worst = 0;
        for (const w of words) {
          const s = nome === q ? 0 : nome.startsWith(w) ? 1 : nome.includes(w) ? 2 : chaves.split(/\s+/).some((c) => c.startsWith(w)) ? 3 : chaves.includes(w) ? 4 : desc.includes(w) ? 5 : -1;
          if (s < 0) return -1;
          worst = Math.max(worst, s);
        }
        return worst;
      };
      // Descriptions only count when nothing matches by name or key word.
      const all = L.grupos.map((g) => ({ g, its: g.itens.map((it) => ({ it, s: score(it) })).filter((x) => x.s >= 0) }));
      const byName = all.some((x) => x.its.some((y) => y.s < 5));
      this.shown = [];
      this.active = 0;
      let best = Infinity;
      const ul = this.list!;
      ul.textContent = '';
      for (const { g, its } of all) {
        const keep = its.filter((x) => !byName || x.s < 5);
        if (!keep.length) continue;
        ul.append(this.row('g', g.nome));
        for (const { it, s } of keep) {
          if (s < best) { best = s; this.active = this.shown.length; }
          ul.append(this.option(it, this.shown.length));
          this.shown.push(it);
        }
      }
      if (!this.shown.length) ul.append(this.row('vazio', L.vazio.replace('{q}', this.input!.value.trim())));
      this.mark();
    }

    private row(cls: string, text: string): HTMLLIElement {
      const li = document.createElement('li');
      li.setAttribute('role', 'presentation');
      li.className = cls;
      li.textContent = text;
      return li;
    }

    private option(it: Item, i: number): HTMLLIElement {
      const o = document.createElement('li');
      o.setAttribute('role', 'option');
      o.id = 'o' + i;
      o.dataset['i'] = String(i);
      const b = document.createElement('b');
      b.textContent = it.nome;
      const small = document.createElement('small');
      small.textContent = it.desc;
      o.append(b, small);
      return o;
    }

    private mark(): void {
      this.list!.querySelectorAll('[role="option"]').forEach((o, i) => o.setAttribute('aria-selected', String(i === this.active)));
      const cur = this.shown.length ? 'o' + this.active : '';
      if (cur) {
        this.input!.setAttribute('aria-activedescendant', cur);
        this.shadowRoot!.getElementById(cur)?.scrollIntoView({ block: 'nearest' });
      } else this.input!.removeAttribute('aria-activedescendant');
    }

    private run(it: Item): void {
      this.dialog?.close();
      const a = it.alvo;
      if (a.startsWith('url:')) {
        window.open(a.slice(4), '_blank', 'noopener');
      } else if (a.startsWith('skill:')) {
        document.dispatchEvent(new CustomEvent('oficina-skill', { detail: { id: a.slice(6), from: 'comandos' } }));
      } else if (a.startsWith('acao:')) {
        document.dispatchEvent(new CustomEvent('oficina-comando', { detail: { acao: a.slice(5) } }));
      } else if (a.startsWith('#projeto-')) {
        // The page opens a project from its address (and on hashchange).
        history.replaceState(null, '', a);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      } else if (a.startsWith('#')) {
        goTo(a.slice(1));
      }
    }
  }

  /** Scrolls to a section through a real anchor (the page's smooth scroll
   *  takes anchors over), then moves focus to its heading. */
  function goTo(id: string): void {
    const el = document.getElementById(id);
    if (!el) return;
    const a = document.createElement('a');
    a.href = '#' + id;
    a.hidden = true;
    document.body.append(a);
    a.click();
    a.remove();
    if (calm()) el.scrollIntoView();
    const h = el.matches('h1,h2,h3') ? el : el.querySelector<HTMLElement>('h1,h2,h3');
    const target = h ?? el;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }

  const current = (): TerminalComandos | null => document.querySelector('terminal-comandos');

  function editable(t: EventTarget | null): boolean {
    const el = t as HTMLElement | null;
    return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  }

  document.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    const combo = k === 'k' && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey;
    const slash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !editable(e.composedPath()[0] ?? e.target);
    if (!combo && !slash) return;
    const el = current();
    if (!el) return;
    e.preventDefault();
    el.open();
  });

  document.addEventListener('click', (e) => {
    if (!(e.target as Element | null)?.closest?.('[data-cmd-open]')) return;
    current()?.open();
  });

  customElements.define('terminal-comandos', TerminalComandos);
})();
