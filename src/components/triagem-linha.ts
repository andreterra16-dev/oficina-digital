// <triagem-linha assets="./assets/3d/oficina/" labels='["…","…","…","…"]'></triagem-linha>
//
// The screening line of the Salomão Select case (#select-caso): made-up
// résumés ride the Projects section's conveyor through the screening's
// stations (see src/oficina/triagem.ts). `labels` is the four station names
// as JSON, so the plates follow the page's language. Nothing to click: the
// station list under the scene is the real content; this is an extra.
//
// Lifecycle (`<html data-triagem>`, loading only when near, reading mode,
// the canvas hand-over) is shared with the other in-flow scenes: see
// src/oficina/lazy-stage.ts. Inside a closed <details> the element never
// comes near the viewport, so nothing downloads until the case is opened.
//
// Compiled standalone (esbuild IIFE), loaded by a plain <script src>.
import { clean, defineLazyStage } from '../oficina/lazy-stage';
import type { Triagem } from '../oficina/triagem';

function parseLabels(raw: string): string[] | null {
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.map((s) => String(s)) : null;
  } catch {
    return null;
  }
}

defineLazyStage<Triagem>({
  tag: 'triagem-linha',
  stateAttr: 'data-triagem',
  module: 'triagem-stage.js',
  create: async (url, init) => ((await import(/* @vite-ignore */ url)) as typeof import('./triagem-stage')).createTriagem(init),
  event: 'select-triagem',
  label: 'triagem-linha',
  observed: ['labels'],
  sync(triagem, el) {
    const labels = parseLabels(clean(el.getAttribute('labels')));
    if (triagem && labels) triagem.setLabels(labels);
  },
  beforeFrame(triagem, el) {
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    triagem.setScroll(Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))));
  },
});
