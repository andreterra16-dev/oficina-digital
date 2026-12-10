// Pre-renders the page: `npm run prerender` (writes prerender/pt.html) or
// `npm run prerender:check` (fails if that file no longer matches the page).
//
// The DC runtime builds the whole page in the browser, from templates
// (`{{ t.… }}`), so until React has rendered there is nothing to read: a slow
// connection sees a blank page, and anything that doesn't run JavaScript sees
// the templates. This script renders the page once in a headless browser
// (Portuguese, default theme, reduced motion, no 3D) and keeps the result as a
// static snapshot, which the build puts in front of the runtime in
// index.html (see scripts/build.ts): visible from the first paint, removed the
// moment the runtime renders.
//
// The snapshot must stay inert, so the runtime can't trip over it:
//   • custom elements become plain <div data-pre-tag="…">, their shadow
//     content kept as declarative shadow DOM (<template shadowrootmode>), so
//     they look the same but never boot;
//   • light-DOM ids become data-pre-id (the elements look elements up by id
//     while they mount: #boot-overlay, #corte…);
//   • the page's CSS rules that name those tags or ids are copied, rewritten
//     for the attributes, into the snapshot's own <style>.
// Scripts and comments are dropped.
//
// Needs a browser: Edge locally (PRERENDER_CHANNEL, default "msedge"); the CI
// sets PRERENDER_CHANNEL= and installs Playwright's Chromium. The hosting
// build doesn't run this: the snapshot is committed.
import { createServer, type Server } from 'node:http';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
export const SNAPSHOT = path.join(root, 'prerender', 'pt.html');

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

/** A static server over the repository, on a free port. */
export async function serve(): Promise<{ server: Server; url: string }> {
  const server = createServer((req, res) => {
    void (async () => {
      try {
        let p = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
        if (p.endsWith('/')) p += 'index.html';
        const file = path.join(root, p);
        if (!file.startsWith(root)) throw new Error('outside');
        await stat(file);
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream' });
        res.end(await readFile(file));
      } catch {
        res.writeHead(404);
        res.end('not found');
      }
    })();
  });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  return { server, url: `http://127.0.0.1:${port}/` };
}

/** Runs in the page: the inert snapshot of #dc-root and its CSS. */
function serialize(): { html: string; css: string } {
  const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
  const RAW = new Set(['style', 'textarea']);
  const tags = new Set<string>();
  const ids = new Set<string>();
  const escText = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/ /g, '&nbsp;');
  const escAttr = (s: string): string => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/ /g, '&nbsp;');
  const isCustom = (el: Element): boolean => el.localName.includes('-') && !!customElements.get(el.localName);

  const children = (node: Node, inShadow: boolean): string => {
    let s = '';
    node.childNodes.forEach((c) => { s += out(c, inShadow); });
    return s;
  };
  const out = (node: Node, inShadow: boolean): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      const parent = node.parentElement?.localName ?? '';
      return RAW.has(parent) ? (node.textContent ?? '') : escText(node.textContent ?? '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const el = node as Element;
    const tag = el.localName;
    if (tag === 'script' || tag === 'noscript' || tag === 'template') return '';
    const custom = isCustom(el);
    if (custom) tags.add(tag);
    const name = custom ? 'div' : tag;
    let attrs = custom ? ` data-pre-tag="${tag}"` : '';
    // SVG ids stay: gradients and clips point at them with url(#…).
    const svg = el.namespaceURI === 'http://www.w3.org/2000/svg';
    for (const a of Array.from(el.attributes)) {
      if (a.name === 'id' && !inShadow && !svg) {
        ids.add(a.value);
        attrs += ` data-pre-id="${escAttr(a.value)}"`;
      } else if (!a.name.startsWith('on')) {
        attrs += ` ${a.name}="${escAttr(a.value)}"`;
      }
    }
    // Below the hero, images wait until scrolled to: on a slow connection
    // they would otherwise compete with the runtime's scripts.
    if (tag === 'img' && !el.closest('#topo') && !el.hasAttribute('loading')) attrs += ' loading="lazy"';
    if (VOID.has(name)) return `<${name}${attrs}>`;
    const shadow = custom && el.shadowRoot ? `<template shadowrootmode="open">${children(el.shadowRoot, true)}</template>` : '';
    // <pixel-reveal> paints its image on a canvas, empty in a snapshot: its
    // end state is the image itself, contain-fit (the hero portrait).
    if (tag === 'pixel-reveal' && el.getAttribute('src')) {
      const lazy = el.closest('#topo') ? ' fetchpriority="high"' : ' loading="lazy"';
      const img = `<img src="${escAttr(el.getAttribute('src') ?? '')}" alt=""${lazy} decoding="async" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain">`;
      return `<${name}${attrs}>${img}</${name}>`;
    }
    return `<${name}${attrs}>${shadow}${children(el, inShadow)}</${name}>`;
  };

  const host = document.getElementById('dc-root');
  if (!host) throw new Error('#dc-root not found');
  const html = children(host, false).replace(/<!--[\s\S]*?-->/g, '');

  // The page's rules that name a snapshot tag or id, rewritten for it.
  const tagList = [...tags].sort((a, b) => b.length - a.length);
  const reTag = tagList.length ? new RegExp(`(^|[\\s>+~(,])(${tagList.join('|')})(?=$|[\\s>+~:.\\[#),])`, 'g') : null;
  const rewrite = (sel: string): string => {
    let s = sel.replace(/#([A-Za-z][\w-]*)/g, (m, id: string) => (ids.has(id) ? `[data-pre-id="${id}"]` : m));
    if (reTag) s = s.replace(reTag, (_m, pre: string, t: string) => `${pre}[data-pre-tag="${t}"]`);
    return s;
  };
  const rules: string[] = [];
  const walk = (list: CSSRuleList, wrap: string[]): void => {
    for (const r of Array.from(list)) {
      if (r instanceof CSSStyleRule) {
        const s = rewrite(r.selectorText);
        if (s !== r.selectorText) rules.push(wrap.reduceRight((inner, w) => `${w}{${inner}}`, `${s}{${r.style.cssText}}`));
      } else if (r instanceof CSSMediaRule) walk(r.cssRules, [...wrap, `@media ${r.conditionText}`]);
      else if (r instanceof CSSSupportsRule) walk(r.cssRules, [...wrap, `@supports ${r.conditionText}`]);
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    if (sheet.href) continue; // the page's own <style>s only (not Google Fonts)
    try { walk(sheet.cssRules, []); } catch { /* unreadable sheet */ }
  }
  return { html, css: rules.join('\n') };
}

/** Renders the page and returns the snapshot file's content. */
export async function render(url: string): Promise<string> {
  const channel = process.env['PRERENDER_CHANNEL'] ?? 'msedge';
  const browser = await chromium.launch({ headless: true, ...(channel ? { channel } : {}) });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      // tsx (esbuild keepNames) wraps functions in __name(); `serialize` runs
      // in the page, where that helper doesn't exist.
      (globalThis as unknown as { __name: (f: unknown) => unknown }).__name = (f) => f;
      localStorage.setItem('oficina-lang', 'pt');
      localStorage.setItem('oficina-theme', 'default');
      localStorage.setItem('oficina-reading', 'off');
    });
    await page.goto(`${url}?oficina=off&prerender`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !!document.getElementById('dc-root')?.firstElementChild);
    // Bring everything into view once (counters, reveals), then back to the top.
    await page.evaluate(async () => {
      const step = Math.round(innerHeight * 0.8);
      for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
        scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
      scrollTo(0, 0);
    });
    await page.waitForTimeout(1500);
    if (errors.length) throw new Error(`page errors while pre-rendering:\n${errors.join('\n')}`);
    const { html, css } = await page.evaluate(serialize);
    return '<!-- GENERATED by `npm run prerender` — do not edit by hand. -->\n' +
      `<style id="pre-css">\n${css}\n</style>\n<div id="pre">${html}</div>\n`;
  } finally {
    await browser.close();
  }
}

/** What a reader sees: the text, without markup or spacing differences. */
export function textOf(snapshot: string): string {
  return snapshot
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<template[\s\S]*?<\/template>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function main(): Promise<void> {
  const check = process.argv.includes('--check');
  const { server, url } = await serve();
  try {
    const fresh = await render(url);
    if (check) {
      const committed = await readFile(SNAPSHOT, 'utf8').catch(() => '');
      if (textOf(committed) !== textOf(fresh)) {
        console.error('prerender/pt.html is out of date: run `npm run prerender` and commit the result.');
        process.exitCode = 1;
        return;
      }
      console.log('prerender/pt.html matches the page.');
      return;
    }
    await mkdir(path.dirname(SNAPSHOT), { recursive: true });
    await writeFile(SNAPSHOT, fresh, 'utf8');
    console.log(`prerender/pt.html  (${fresh.length.toLocaleString()} bytes)`);
  } finally {
    server.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  });
}
