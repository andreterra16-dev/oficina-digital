// <select-kanban labels="{{ selectCase.kanban }}"></select-kanban>, in #select-caso.
//
// A demo of the Salomão Select Kanban with made-up cards. The column a card
// sits in is never stored: it is computed from the card (kanbanColumn), and a
// drop asks for the action that leads there (planKanbanMove) or says why the
// column refuses it. As in the product, the "server" repeats the rule before
// applying the action, after a short wait shown in the status line.
//
//   • Mouse/pen: drag a card onto a column; the column under the pointer
//     shows whether it accepts the card, and why.
//   • Touch: tap a card, then a column.
//   • Keyboard: Enter/Space on a card, arrows to pick the column, Enter to
//     move, Esc to cancel.
//
// State is module-level because the DC runtime re-creates custom elements
// after mounting; every connected instance redraws from it. `labels` is the
// JSON of kanbanLabels(lang), so the language follows the page.
//
// Compiled standalone (esbuild IIFE), loaded by a plain <script src>.
import {
  KANBAN_CARDS, KANBAN_COLUMNS, applyKanbanAction, kanbanColumn, planKanbanMove,
  type KanbanCard, type KanbanColumn, type KanbanLabels, type KanbanPlan,
} from '../data/select-caso';

(function () {
  if (!window.customElements || customElements.get('select-kanban')) return;

  /** How long the "server" takes to confirm a move. */
  const CONFIRM_MS = 350;
  /** Pointer travel (px) before a press becomes a drag. */
  const DRAG_PX = 5;

  // ------------------------------------------------------------ shared state
  let cards: KanbanCard[] = KANBAN_CARDS.map((c) => ({ ...c }));
  /** The card being moved (picked by tap/keyboard or dragged). */
  let picked: string | null = null;
  /** Column highlighted while a card is picked (index into KANBAN_COLUMNS). */
  let target = -1;
  /** Card whose move is waiting on the "server". */
  let waiting: string | null = null;
  let timer = 0;
  let status: { kind: '' | 'wait' | 'ok' | 'no'; text: string } = { kind: '', text: '' };
  const views = new Set<SelectKanban>();

  const esc = (s: string): string =>
    s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch] as string);
  const find = (id: string | null): KanbanCard | undefined => cards.find((c) => c.id === id);
  const colIndex = (c: KanbanCard): number => KANBAN_COLUMNS.indexOf(kanbanColumn(c));
  const columnAt = (i: number): KanbanColumn => KANBAN_COLUMNS[i] ?? 'banco';

  const STYLE = `
:host{display:block;position:relative;color:var(--color-text-main)}
button{font:inherit;color:inherit}
.top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px 24px;flex-wrap:wrap;margin:0 0 14px}
.hint{margin:0;max-width:64ch;color:var(--color-text-sec);font-size:14px;line-height:1.55}
.mono,.reset,.cancel,h6,.verdict b,.card small,.status,.cap{font-family:'JetBrains Mono',monospace}
.reset,.cancel{font-size:11px;letter-spacing:.14em;text-transform:uppercase;background:none;border:1px solid rgba(var(--rgb-text-main),.22);border-radius:4px;padding:9px 14px;cursor:pointer}
.reset:hover,.cancel:hover{border-color:var(--color-accent);color:var(--color-accent)}
.reset:focus-visible,.cancel:focus-visible,.card:focus-visible,.col:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px}
.board{display:grid;grid-template-columns:repeat(6,minmax(164px,1fr));gap:10px;overflow-x:auto;padding:2px 2px 8px;scroll-snap-type:x proximity;overscroll-behavior-x:contain}
.col{display:flex;flex-direction:column;gap:8px;min-height:250px;padding:12px 10px;border:1px solid rgba(var(--rgb-text-main),.12);border-radius:5px;background:rgba(var(--rgb-bg-panel),.6);scroll-snap-align:start;transition:border-color .15s,background-color .15s,opacity .15s}
h6{margin:0 0 4px;display:flex;justify-content:space-between;gap:8px;font-size:11px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:var(--color-text-sec)}
h6 .n{color:var(--color-text-muted)}
.board.picking .col{cursor:pointer}
.board.picking .col.no{opacity:.55}
.board.picking .col.ok{border-style:dashed;border-color:rgba(var(--rgb-accent),.55)}
.col.at{opacity:1!important}
.col.at.ok{border-style:solid;border-color:var(--color-accent);background:rgba(var(--rgb-accent),.08)}
.col.at.no{border-style:solid;border-color:rgba(var(--rgb-text-main),.4)}
.col.shake{animation:shake .32s}
@keyframes shake{25%{transform:translateX(-4px)}50%{transform:translateX(4px)}75%{transform:translateX(-2px)}}
ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.card{width:100%;display:block;text-align:left;padding:10px 11px;border-radius:4px;border:1px solid rgba(var(--rgb-text-main),.16);background:var(--color-bg-elevated);cursor:grab;font-size:14px;line-height:1.3;touch-action:manipulation;user-select:none;-webkit-user-select:none;transition:border-color .15s,opacity .15s}
.card:hover{border-color:rgba(var(--rgb-text-main),.4)}
.card small{display:block;margin-top:5px;font-size:10px;letter-spacing:.06em;line-height:1.4;color:var(--color-text-muted)}
.card[aria-pressed="true"]{border-color:var(--color-accent);box-shadow:0 0 0 1px var(--color-accent)}
.card.lift{opacity:.35}
.card.wait{opacity:.6;border-style:dashed;cursor:progress}
.verdict{margin:auto 0 0;padding-top:8px;border-top:1px dashed rgba(var(--rgb-text-main),.2);font-size:12.5px;line-height:1.45;color:var(--color-text-sec)}
.verdict b{display:block;margin-bottom:3px;font-size:10px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:var(--color-text-muted)}
.ok .verdict b{color:var(--color-accent)}
.foot{display:flex;justify-content:space-between;align-items:center;gap:10px 20px;flex-wrap:wrap;margin-top:12px}
.status{flex:1 1 320px;min-height:1.5em;margin:0;font-size:12px;line-height:1.55;color:var(--color-text-sec)}
.status[data-kind="ok"]{color:var(--color-text-main)}
.status[data-kind="no"]{color:var(--color-support-amber)}
.cap{margin:0;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--color-text-muted)}
.ghost{position:absolute;left:0;top:0;z-index:5;pointer-events:none;margin:0;box-shadow:0 14px 30px rgba(0,0,0,.35);border-color:var(--color-accent);cursor:grabbing}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
`;

  // --------------------------------------------------------------- the moves
  function redraw(rebuild: boolean): void {
    for (const v of views) v.draw(rebuild);
  }

  function setStatus(kind: typeof status.kind, text: string): void {
    status = { kind, text };
  }

  function pick(id: string | null, L: KanbanLabels | null): void {
    const c = find(id);
    if (!c || waiting) { picked = null; target = -1; return; }
    picked = id;
    // Start on the next column, the most common move.
    target = Math.min(KANBAN_COLUMNS.length - 1, colIndex(c) + 1);
    if (L) setStatus('', `${L.ui.picked} ${c.name}.`);
  }

  function cancel(): void {
    picked = null;
    target = -1;
    if (status.kind === '') setStatus('', '');
  }

  /** Tries to move a card; returns the refused column index, if refused. */
  function move(id: string, to: number, L: KanbanLabels): number {
    const c = find(id);
    picked = null;
    target = -1;
    if (!c || waiting) return -1;
    const col = columnAt(to);
    const plan = planKanbanMove(c, col);
    if (!plan.ok) {
      setStatus('no', `${L.ui.refused}: ${L.reasons[plan.reason]} ${L.ui.stayed}`);
      return plan.reason === 'same' ? -1 : to;
    }
    waiting = id;
    setStatus('wait', `${L.ui.moveTo} ${L.columns[col]}: ${L.actions[plan.action]} ${L.ui.confirming}`);
    timer = window.setTimeout(() => {
      timer = 0;
      waiting = null;
      // The server repeats the rule on the card as it is now.
      const now = find(id);
      const again: KanbanPlan | null = now ? planKanbanMove(now, col) : null;
      if (now && again && again.ok) {
        cards = cards.map((x) => (x.id === id ? applyKanbanAction(x, again.action) : x));
        setStatus('ok', `${L.ui.moved}: ${now.name} → ${L.columns[kanbanColumn(find(id) as KanbanCard)]}. ${L.actions[again.action]}`);
      } else if (again && !again.ok) {
        setStatus('no', `${L.ui.refused}: ${L.reasons[again.reason]} ${L.ui.stayed}`);
      }
      redraw(true);
    }, CONFIRM_MS);
    return -1;
  }

  function reset(L: KanbanLabels): void {
    window.clearTimeout(timer);
    timer = 0;
    waiting = null;
    picked = null;
    target = -1;
    cards = KANBAN_CARDS.map((c) => ({ ...c }));
    setStatus('', L.ui.reset + '.');
  }

  // ------------------------------------------------------------- the element
  class SelectKanban extends HTMLElement {
    static get observedAttributes(): string[] { return ['labels']; }

    private readonly shadow: ShadowRoot;
    private L: KanbanLabels | null = null;
    private press: { id: string; x: number; y: number; pointer: number } | null = null;
    private ghost: HTMLElement | null = null;
    /** Swallows the click that ends a drag. */
    private dragged = false;

    constructor() {
      super();
      this.shadow = this.attachShadow({ mode: 'open' });
      this.shadow.addEventListener('click', (e) => this.onClick(e as MouseEvent));
      this.shadow.addEventListener('keydown', (e) => this.onKey(e as KeyboardEvent));
      this.shadow.addEventListener('pointerdown', (e) => this.onDown(e as PointerEvent));
      this.shadow.addEventListener('pointerover', (e) => this.onOver(e as PointerEvent));
    }

    connectedCallback(): void {
      views.add(this);
      this.readLabels();
      this.draw(true);
    }

    disconnectedCallback(): void {
      views.delete(this);
      this.endDrag();
    }

    attributeChangedCallback(): void {
      this.readLabels();
      if (this.isConnected) this.draw(true);
    }

    private readLabels(): void {
      const raw = this.getAttribute('labels');
      if (!raw || raw.includes('{{')) { this.L = null; return; }
      try { this.L = JSON.parse(raw) as KanbanLabels; } catch { this.L = null; }
    }

    // ------------------------------------------------------------ drawing
    /** Rebuilds the board (cards changed) or only repaints its state. */
    draw(rebuild: boolean): void {
      const L = this.L;
      if (!L) { this.shadow.innerHTML = ''; return; }
      const focused = this.focusKey();
      if (rebuild || !this.shadow.querySelector('.board')) this.build(L);
      this.paint(L);
      if (focused) this.restoreFocus(focused);
    }

    private build(L: KanbanLabels): void {
      const tags = (c: KanbanCard): string => {
        const t: string[] = [];
        if (!c.journey) t.push(L.ui.noJourney);
        else if (c.interview) t.push(L.ui.interview);
        if (c.pending > 0) t.push(L.ui.pending);
        return t.length ? `<small>${esc(t.join(' · '))}</small>` : '';
      };
      const cols = KANBAN_COLUMNS.map((col, i) => {
        const here = cards.filter((c) => kanbanColumn(c) === col);
        const items = here.map((c) =>
          `<li><button type="button" class="card" data-id="${c.id}" aria-pressed="false">${esc(c.name)}${tags(c)}</button></li>`).join('');
        return `<div class="col" data-i="${i}" aria-label="${esc(L.columns[col])}, ${here.length}">` +
          `<h6><span>${esc(L.columns[col])}</span><span class="n">${here.length}</span></h6>` +
          `<ul>${items}</ul><p class="verdict" hidden></p></div>`;
      }).join('');
      this.shadow.innerHTML = `<style>${STYLE}</style>` +
        `<div class="top"><p class="hint">${esc(L.ui.hint)}</p>` +
        `<button type="button" class="reset">${esc(L.ui.reset)}</button></div>` +
        `<div class="board" role="group" aria-label="${esc(L.ui.board)}">${cols}</div>` +
        `<div class="foot"><p class="status" role="status" aria-live="polite"></p>` +
        `<button type="button" class="cancel" hidden>${esc(L.ui.cancel)}</button>` +
        `<p class="cap">${esc(L.ui.board)}</p></div>`;
      this.ghost = null;
    }

    private paint(L: KanbanLabels): void {
      const c = find(picked);
      const board = this.shadow.querySelector('.board') as HTMLElement;
      board.classList.toggle('picking', !!c);
      this.shadow.querySelectorAll<HTMLElement>('.col').forEach((el) => {
        const i = Number(el.dataset['i']);
        const col = columnAt(i);
        const plan = c ? planKanbanMove(c, col) : null;
        el.classList.toggle('ok', !!plan && plan.ok);
        // The card's own column stays neutral: it is where the card comes from.
        el.classList.toggle('no', !!plan && !plan.ok && plan.reason !== 'same');
        el.classList.toggle('at', !!c && i === target);
        // While picking, columns are a roving set of buttons.
        if (c) {
          el.setAttribute('role', 'button');
          el.tabIndex = i === target ? 0 : -1;
          el.setAttribute('aria-label', `${L.ui.moveTo} ${L.columns[col]}`);
        } else {
          el.setAttribute('role', 'group');
          el.removeAttribute('tabindex');
          el.setAttribute('aria-label', `${L.columns[col]}, ${el.querySelectorAll('.card').length}`);
        }
        const v = el.querySelector('.verdict') as HTMLElement;
        if (plan && i === target && !(!plan.ok && plan.reason === 'same')) {
          v.hidden = false;
          v.innerHTML = plan.ok
            ? `<b>${esc(L.columns[col])}</b>${esc(L.actions[plan.action])}`
            : `<b>${esc(L.ui.refused)}</b>${esc(L.reasons[plan.reason])}`;
        } else {
          v.hidden = true;
          v.textContent = '';
        }
      });
      this.shadow.querySelectorAll<HTMLElement>('.card').forEach((el) => {
        el.setAttribute('aria-pressed', String(el.dataset['id'] === picked));
        el.classList.toggle('wait', el.dataset['id'] === waiting);
        el.classList.toggle('lift', !!this.ghost && el.dataset['id'] === picked);
      });
      const s = this.shadow.querySelector('.status') as HTMLElement;
      if (s.textContent !== status.text) s.textContent = status.text;
      s.dataset['kind'] = status.kind;
      (this.shadow.querySelector('.cancel') as HTMLElement).hidden = !c;
    }

    private focusKey(): string | null {
      const a = this.shadow.activeElement as HTMLElement | null;
      if (!a) return null;
      if (a.classList.contains('card')) return `card:${a.dataset['id']}`;
      if (a.classList.contains('col')) return 'col';
      if (a.classList.contains('reset')) return 'reset';
      if (a.classList.contains('cancel')) return picked ? 'cancel' : `card:${waiting ?? ''}`;
      return null;
    }

    private restoreFocus(key: string): void {
      let el: HTMLElement | null = null;
      if (key.startsWith('card:')) el = this.shadow.querySelector(`.card[data-id="${key.slice(5)}"]`);
      else if (key === 'col') el = picked ? this.shadow.querySelector(`.col[data-i="${target}"]`) : this.shadow.querySelector(`.card[data-id="${waiting ?? ''}"]`);
      else el = this.shadow.querySelector(`.${key}`);
      if (el && this.shadow.activeElement !== el) el.focus({ preventScroll: true });
    }

    private shake(i: number): void {
      const el = this.shadow.querySelector<HTMLElement>(`.col[data-i="${i}"]`);
      if (!el) return;
      el.classList.remove('shake');
      void el.offsetWidth;
      el.classList.add('shake');
      el.addEventListener('animationend', () => el.classList.remove('shake'), { once: true });
    }

    private moveTo(id: string, i: number): void {
      if (!this.L) return;
      const refused = move(id, i, this.L);
      redraw(false);
      // Keyboard users land back on the card they moved.
      const card = this.shadow.querySelector<HTMLElement>(`.card[data-id="${id}"]`);
      if (this.shadow.activeElement && card) card.focus({ preventScroll: true });
      if (refused >= 0) this.shake(refused);
    }

    // ------------------------------------------------------------- input
    private onClick(e: MouseEvent): void {
      const L = this.L;
      if (!L) return;
      if (this.dragged) { this.dragged = false; return; }
      const t = e.target as HTMLElement;
      if (t.closest('.reset')) { reset(L); redraw(true); return; }
      if (t.closest('.cancel')) {
        const id = picked;
        cancel();
        redraw(false);
        this.shadow.querySelector<HTMLElement>(`.card[data-id="${id}"]`)?.focus();
        return;
      }
      const card = t.closest<HTMLElement>('.card');
      const col = t.closest<HTMLElement>('.col');
      const c = find(picked);
      if (!c) {
        if (card) { pick(card.dataset['id'] as string, L); redraw(false); }
        return;
      }
      // Picking: the picked card cancels, a card in its own column takes
      // over, anywhere else in a column (cards included) means that column.
      if (card && card.dataset['id'] === picked) { cancel(); redraw(false); return; }
      if (!col) return;
      const i = Number(col.dataset['i']);
      if (card && i === colIndex(c)) { pick(card.dataset['id'] as string, L); redraw(false); return; }
      this.moveTo(c.id, i);
    }

    private onKey(e: KeyboardEvent): void {
      const L = this.L;
      if (!L) return;
      const t = e.target as HTMLElement;
      if (e.key === 'Escape' && picked) {
        const id = picked;
        cancel();
        redraw(false);
        this.shadow.querySelector<HTMLElement>(`.card[data-id="${id}"]`)?.focus();
        e.preventDefault();
        return;
      }
      if (t.classList.contains('card') && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        pick(t.dataset['id'] as string, L);
        redraw(false);
        this.shadow.querySelector<HTMLElement>(`.col[data-i="${target}"]`)?.focus();
        return;
      }
      if (t.classList.contains('col') && picked) {
        const n = KANBAN_COLUMNS.length;
        let next = target;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (target + 1) % n;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (target - 1 + n) % n;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = n - 1;
        else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.moveTo(picked, target);
          return;
        } else return;
        e.preventDefault();
        target = next;
        redraw(false);
        const el = this.shadow.querySelector<HTMLElement>(`.col[data-i="${target}"]`);
        el?.focus();
        el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }

    /** With a mouse, hovering a column while a card is picked previews it. */
    private onOver(e: PointerEvent): void {
      if (e.pointerType === 'touch' || !picked || this.ghost) return;
      const col = (e.target as HTMLElement).closest<HTMLElement>('.col');
      if (!col) return;
      const i = Number(col.dataset['i']);
      if (i !== target) { target = i; redraw(false); }
    }

    private onDown(e: PointerEvent): void {
      if (e.pointerType === 'touch' || e.button !== 0 || waiting) return;
      const card = (e.target as HTMLElement).closest<HTMLElement>('.card');
      if (!card) return;
      e.preventDefault(); // no text selection while dragging; the click still fires
      this.press = { id: card.dataset['id'] as string, x: e.clientX, y: e.clientY, pointer: e.pointerId };
      window.addEventListener('pointermove', this.onMove);
      window.addEventListener('pointerup', this.onUp);
      window.addEventListener('pointercancel', this.onCancel);
    }

    private readonly onMove = (e: PointerEvent): void => {
      const p = this.press;
      if (!p || e.pointerId !== p.pointer || !this.L) return;
      if (!this.ghost) {
        if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < DRAG_PX) return;
        const card = this.shadow.querySelector<HTMLElement>(`.card[data-id="${p.id}"]`);
        if (!card) return;
        pick(p.id, this.L);
        const g = card.cloneNode(true) as HTMLElement;
        g.classList.add('ghost');
        g.removeAttribute('data-id');
        g.setAttribute('aria-hidden', 'true');
        g.style.width = `${card.offsetWidth}px`;
        this.shadow.appendChild(g);
        this.ghost = g;
        const r = card.getBoundingClientRect();
        g.dataset['dx'] = String(p.x - r.left);
        g.dataset['dy'] = String(p.y - r.top);
        redraw(false);
      }
      e.preventDefault();
      const host = this.getBoundingClientRect();
      const g = this.ghost;
      g.style.transform = `translate(${e.clientX - host.left - Number(g.dataset['dx'])}px,${e.clientY - host.top - Number(g.dataset['dy'])}px) rotate(-1.5deg)`;
      const at = this.colAt(e.clientX, e.clientY) ?? -1;
      if (at !== target) { target = at; redraw(false); }
    };

    private readonly onUp = (e: PointerEvent): void => {
      const p = this.press;
      if (!p || e.pointerId !== p.pointer) return;
      const wasDrag = !!this.ghost;
      const i = wasDrag ? this.colAt(e.clientX, e.clientY) : null;
      this.endDrag();
      if (!wasDrag) return;
      this.dragged = true;
      // The click that follows a drag lands on whatever is under the pointer.
      window.setTimeout(() => { this.dragged = false; }, 0);
      if (i === null) { cancel(); redraw(false); return; }
      this.moveTo(p.id, i);
    };

    private readonly onCancel = (): void => {
      const dragging = !!this.ghost;
      this.endDrag();
      if (dragging) { cancel(); redraw(false); }
    };

    private endDrag(): void {
      this.press = null;
      window.removeEventListener('pointermove', this.onMove);
      window.removeEventListener('pointerup', this.onUp);
      window.removeEventListener('pointercancel', this.onCancel);
      if (this.ghost) { this.ghost.remove(); this.ghost = null; }
    }

    private colAt(x: number, y: number): number | null {
      for (const el of this.shadow.querySelectorAll<HTMLElement>('.col')) {
        const r = el.getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return Number(el.dataset['i']);
      }
      return null;
    }
  }

  customElements.define('select-kanban', SelectKanban);
})();
