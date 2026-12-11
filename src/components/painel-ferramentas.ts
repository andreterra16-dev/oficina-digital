// <painel-ferramentas assets="./assets/3d/oficina/" sel="llm" nonce="3"></painel-ferramentas>
//
// The AI Workbench's 3D pegboard: each skill of the terminal is a tool on the
// board (see src/oficina/ferramentas.ts). It mirrors the page's selection —
// `sel` is the selected skill id, `nonce` bumps on every click, so clicking the
// same command again replays the lift — and clicking a tool dispatches
// `oficina-skill` ({ detail: { id } }), which the page's logic handles exactly
// like a click on the terminal's command.
//
// The terminal is the real interface; this is an extra. Lifecycle (when it
// loads, `<html data-painel>`, reading mode, the canvas hand-over) is shared
// with the other in-flow scenes: see src/oficina/lazy-stage.ts.
//
// Compiled standalone (esbuild IIFE), loaded by a plain <script src>.
import { clean, defineLazyStage } from '../oficina/lazy-stage';
import type { Painel } from '../oficina/ferramentas';

let sel = '';
let nonce = '';
let labels = '';

/** The `labels` attribute: JSON, skill id → the name on its tag. */
function parseLabels(json: string): Record<string, string> {
  try {
    const v: unknown = JSON.parse(json);
    if (!v || typeof v !== 'object') return {};
    return Object.fromEntries(Object.entries(v as Record<string, unknown>).filter((e): e is [string, string] => typeof e[1] === 'string'));
  } catch {
    return {};
  }
}

defineLazyStage<Painel>({
  tag: 'painel-ferramentas',
  stateAttr: 'data-painel',
  module: 'ferramentas-stage.js',
  create: async (url, init) => ((await import(/* @vite-ignore */ url)) as typeof import('./ferramentas-stage')).createPainel(init),
  event: 'oficina-skill',
  label: 'painel-ferramentas',
  observed: ['sel', 'nonce', 'labels'],
  sync(painel, el, changed) {
    const s = clean(el.getAttribute('sel'));
    const n = clean(el.getAttribute('nonce'));
    // A new nonce on a live element is a click: replay the lift even when the
    // command was already selected. On connect (a re-created element) it isn't.
    const replay = changed === 'nonce' && !!n && n !== nonce;
    if (s) sel = s;
    if (n) nonce = n;
    const l = el.getAttribute('labels') ?? '';
    if (l !== labels || changed === null) { labels = l; painel?.setLabels(parseLabels(l)); }
    painel?.select(sel, replay);
  },
});
