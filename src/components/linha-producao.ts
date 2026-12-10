// <linha-producao assets="./assets/3d/oficina/" items='[…]'></linha-producao>
//
// The Projects section's production line: every project rides a conveyor as
// a part in its own colour, entering the inspection gate as a blueprint and
// leaving it as the finished part with its cover printed on top (see
// src/oficina/linha.ts). `items` is the page's project list as JSON
// (LinhaItem[]); clicking a part dispatches `oficina-project`
// ({ detail: { id } }), which the page's logic handles like a click on the
// project's card. The belt runs faster as the page scrolls past it.
//
// The cards stay the real interface; this is an extra. Lifecycle (when it
// loads, `<html data-linha>`, reading mode, the canvas hand-over) is shared
// with the other in-flow scenes: see src/oficina/lazy-stage.ts.
//
// Compiled standalone (esbuild IIFE), loaded by a plain <script src>.
import { clean, defineLazyStage } from '../oficina/lazy-stage';
import type { Linha, LinhaItem } from '../oficina/linha';

function parseItems(raw: string): LinhaItem[] | null {
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? (v as LinhaItem[]).filter((it) => it && typeof it.id === 'string') : null;
  } catch {
    return null;
  }
}

defineLazyStage<Linha>({
  tag: 'linha-producao',
  stateAttr: 'data-linha',
  module: 'linha-stage.js',
  create: async (url, init) => ((await import(/* @vite-ignore */ url)) as typeof import('./linha-stage')).createLinha(init),
  event: 'oficina-project',
  label: 'linha-producao',
  observed: ['items'],
  sync(linha, el) {
    const items = parseItems(clean(el.getAttribute('items')));
    if (linha && items) linha.setItems(items);
  },
  beforeFrame(linha, el) {
    // 0 when the element's top enters the viewport's bottom, 1 when its
    // bottom leaves the top.
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    linha.setScroll(Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))));
  },
});
