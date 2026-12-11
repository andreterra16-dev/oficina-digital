// `npm test`: the page in a real headless browser (scripts/browser.ts).
// What a visitor depends on: the page renders in both languages without
// errors, the pre-rendered snapshot is real content, the Kanban works from the
// keyboard, the project map opens one project at a time (by mouse, keyboard
// or a shared link) and loads its covers only near the section, the 3D stays
// away from those who don't get it, the farewell plays its pre-rendered clips
// (or stays still for reduced motion), the opening terminal shows once and gets
// out of the way, the command terminal runs from the keyboard, a missing
// address gets the 404 page, the page stays within its weight budget with no
// unused file in assets/, and axe finds no WCAG 2.1 A/AA violation.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Server } from 'node:http';
import type { Browser, Page } from 'playwright-core';
import { launch, root, serve } from '../scripts/browser';

let server: Server;
let url: string;
let browser: Browser;

before(async () => {
  ({ server, url } = await serve());
  browser = await launch();
});

after(async () => {
  await browser?.close();
  server?.close();
});

/** A fresh page with the given saved preferences; collects page errors. */
async function open(
  prefs: { lang?: 'pt' | 'en'; theme?: 'default' | 'alternate'; reading?: 'on' | 'off' } = {},
  query = '?oficina=off',
): Promise<{ page: Page; errors: string[]; requests: string[] }> {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors: string[] = [];
  const requests: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|net::/.test(m.text())) errors.push(m.text()); });
  page.on('request', (r) => requests.push(r.url()));
  await page.addInitScript((p) => {
    localStorage.setItem('oficina-lang', p.lang ?? 'pt');
    localStorage.setItem('oficina-theme', p.theme ?? 'default');
    localStorage.setItem('oficina-reading', p.reading ?? 'off');
  }, prefs);
  await page.goto(url + query, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => !!document.getElementById('dc-root')?.firstElementChild && !document.getElementById('pre'));
  return { page, errors, requests };
}

/** axe's WCAG 2.1 A/AA violations on the page, as "rule (count)". */
async function axeViolations(page: Page): Promise<string[]> {
  await page.addScriptTag({ path: path.join(root, 'node_modules', 'axe-core', 'axe.min.js') });
  return page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run(ctx: Document, o: object): Promise<{ violations: Array<{ id: string; nodes: unknown[] }> }> } }).axe;
    const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return r.violations.map((v) => `${v.id} (${v.nodes.length})`);
  });
}

describe('the page', () => {
  for (const lang of ['pt', 'en'] as const) {
    test(`renders in ${lang} without errors`, async () => {
      const { page, errors } = await open({ lang });
      const text = await page.locator('#topo').innerText();
      // innerText is what is drawn: the titles are set in capitals.
      assert.match(text, /André Ricco Terra/i);
      assert.match(text, lang === 'pt' ? /ETAPA 01/ : /STAGE 01/);
      assert.equal(await page.evaluate(() => document.documentElement.lang), lang === 'pt' ? 'pt-BR' : 'en');
      for (const id of ['topo', 'corte', 'ia', 'projetos', 'sobre', 'contato', 'select-caso', 'por-dentro']) {
        assert.ok(await page.locator(`#${id}`).count(), `#${id} is missing`);
      }
      const raw = await page.evaluate(() => document.getElementById('dc-root')!.innerText.includes('{{'));
      assert.equal(raw, false, 'un-interpolated {{ }} on the page');
      assert.deepEqual(errors, []);
      await page.context().close();
    });
  }
});

describe('the pre-rendered snapshot', () => {
  test('is real content, inert, and in index.html', async () => {
    const html = await readFile(path.join(root, 'index.html'), 'utf8');
    const start = html.indexOf('<div id="pre">');
    assert.ok(start > 0, 'no snapshot in index.html');
    const snapshot = html.slice(start, html.indexOf('<x-dc>'));
    assert.match(snapshot, /André Ricco Terra/);
    assert.match(snapshot, /Salomão Select/);
    assert.ok(!snapshot.includes('{{'), 'templates in the snapshot');
    assert.ok(!/<script/.test(snapshot), 'scripts in the snapshot');
    // No live custom elements (they would boot twice).
    assert.ok(!/<(oficina-scene|character-3d|select-kanban|triagem-linha|git-flow)[\s>]/.test(snapshot));
  });

  test('is what a visitor without JavaScript sees', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'load' });
    assert.match(await page.locator('#pre').innerText(), /Oficina Digital/i);
    assert.equal(await page.locator('x-dc').evaluate((el) => getComputedStyle(el).display), 'none');
    await ctx.close();
  });

  test('is never shown to visitors who saved English', async () => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.addInitScript(() => localStorage.setItem('oficina-lang', 'en'));
    await page.route('**/support.js', (r) => r.abort()); // freeze the moment before the runtime
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('#pre').evaluate((el) => getComputedStyle(el).display), 'none');
    await ctx.close();
  });
});

describe('previews and search', () => {
  test('the static <head> carries title, description, card and canonical', async () => {
    const html = await readFile(path.join(root, 'index.html'), 'utf8');
    const head = html.slice(0, html.indexOf('</head>'));
    assert.equal((head.match(/<meta name="viewport"/g) ?? []).length, 1);
    assert.match(head, /<title>André Ricco Terra · Oficina Digital<\/title>/);
    assert.match(head, /<meta name="description" content="[^"]{40,}">/);
    assert.match(head, /<meta property="og:image" content="https:\/\/[^"]+\/assets\/og-card\.jpg">/);
    assert.match(head, /<link rel="canonical" href="https:\/\/[^"]+">/);
    const ld = JSON.parse(head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]!) as { '@type': string };
    assert.equal(ld['@type'], 'Person');
    for (const f of ['robots.txt', 'sitemap.xml', 'assets/og-card.jpg']) await readFile(path.join(root, f));
  });
});

describe('the project map', () => {
  /** Ids of the panels a visitor can see. */
  const shown = (page: Page): Promise<string[]> =>
    page.$$eval('#projeto-paineis .pp', (els) => els.filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.id));

  test('shows each project once, with Salomão Select open and its case under it', async () => {
    const { page, errors } = await open();
    assert.equal(await page.locator('#mapa .pm-node').count(), 6);
    // Salomão Select is the hub; the other five hang from the bus beside it.
    assert.equal(await page.locator('#mapa .pm-hub [data-project]').getAttribute('data-project'), 'select');
    assert.equal(await page.locator('#mapa .pm-nodes .pm-node').count(), 5);
    const titles = await page.$$eval('#projetos h3', (els) => els.map((e) => e.textContent?.trim() ?? ''));
    assert.equal(new Set(titles).size, titles.length, `a title repeats: ${titles.join(' | ')}`);
    assert.deepEqual(await shown(page), ['projeto-select']);
    assert.equal(await page.locator('[data-project="select"]').getAttribute('aria-expanded'), 'true');
    assert.ok(await page.locator('#select-caso').isVisible());
    assert.deepEqual(errors, []);
    await page.context().close();
  });

  test('opens another project from the keyboard, and closes the Select case', async () => {
    const { page, errors } = await open();
    await page.locator('[data-project="hiring"]').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    assert.deepEqual(await shown(page), ['projeto-hiring']);
    assert.equal(await page.locator('[data-project="hiring"]').getAttribute('aria-expanded'), 'true');
    assert.equal(await page.locator('[data-project="select"]').getAttribute('aria-expanded'), 'false');
    assert.equal(await page.evaluate(() => location.hash), '#projeto-hiring');
    assert.equal(await page.locator('#select-caso').isVisible(), false);
    assert.deepEqual(errors, []);
    await page.context().close();
  });

  test('a shared link opens its project', async () => {
    const { page, errors } = await open({}, '?oficina=off#projeto-frutos-lp');
    assert.deepEqual(await shown(page), ['projeto-frutos-lp']);
    assert.deepEqual(errors, []);
    await page.context().close();
  });

  test('loads the covers only once the visitor gets near the section', async () => {
    const { page, requests, errors } = await open();
    const covers = (): string[] => requests.filter((u) => /\/assets\/(cover-|screenshot-)/.test(u));
    assert.deepEqual(covers(), [], 'covers requested at the top of the page');
    await page.locator('#mapa').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.documentElement.hasAttribute('data-projetos-near'));
    await page.waitForTimeout(300);
    assert.ok(covers().length >= 6, `covers after scrolling: ${covers().length}`);
    assert.deepEqual(errors, []);
    await page.context().close();
  });

  test('without JavaScript every project is readable', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'load' });
    const visible = await page.$$eval('#pre .pp', (els) => els.filter((e) => getComputedStyle(e).display !== 'none').length);
    assert.equal(visible, 6);
    await ctx.close();
  });
});

describe('the Kanban (keyboard)', () => {
  test('refuses a move against the rules and accepts one that fits', async () => {
    const { page, errors } = await open();
    await page.locator('#select-caso > summary').click();
    const k = page.locator('select-kanban');
    const colOf = (id: string): Promise<string | undefined> =>
      k.locator(`.card[data-id="${id}"]`).evaluate((el) => (el.closest('.col') as HTMLElement).dataset['i']);
    const status = (): Promise<string> => k.locator('.status').innerText();

    // Ana (Banco) → Triagem: the column comes from the rules, not from a drop.
    await k.locator('.card[data-id="c1"]').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    assert.equal(await colOf('c1'), '0');
    assert.match(await status(), /Recusado/);

    // Carla (Triagem, journey with interview) → Entrevista: confirmed after the "server".
    await k.locator('.card[data-id="c3"]').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    assert.match(await status(), /confirmando/);
    await page.waitForTimeout(600);
    assert.equal(await colOf('c3'), '2');
    assert.match(await status(), /Movido/);

    await k.locator('.reset').click();
    assert.equal(await colOf('c3'), '1');
    assert.deepEqual(errors, []);
    await page.context().close();
  });
});

describe('the 3D only for those who get it', () => {
  const WEBGL = /(oficina-stage|ferramentas-stage|triagem-stage|three-stage)\.js|\.glb$/;

  test('reading mode downloads no 3D', async () => {
    const { page, requests } = await open({ reading: 'on' }, '?oficina=high');
    await page.mouse.wheel(0, 4000);
    await page.waitForTimeout(800);
    assert.deepEqual(requests.filter((u) => WEBGL.test(u)), []);
    await page.context().close();
  });

  test('the closed case downloads nothing of the screening line', async () => {
    const { page, requests } = await open({}, '?oficina=high');
    await page.locator('#select-caso > summary').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    assert.equal(requests.filter((u) => u.includes('triagem-stage')).length, 0);
    await page.context().close();
  });

  test('the farewell stays still for reduced motion, with no video', async () => {
    const { page, requests } = await open();
    await page.locator('#contato').scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    const el = page.locator('aceno-despedida');
    assert.equal(await el.getAttribute('data-state'), null);
    assert.ok(await el.locator('img').isVisible(), 'the still is shown');
    assert.deepEqual(requests.filter((u) => /\.mp4$|three-stage/.test(u)), []);
    await page.context().close();
  });
});

describe('the farewell video', () => {
  test('plays the current theme\'s clips, over the still, and waves', async () => {
    // Full motion this time (the other tests run with reduced motion).
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const videos: string[] = [];
    page.on('request', (r) => { if (r.url().endsWith('.mp4')) videos.push(new URL(r.url()).pathname.split('/').pop()!); });
    await page.addInitScript(() => localStorage.setItem('oficina-theme', 'alternate'));
    await page.goto(url + '?oficina=off', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      (window as unknown as { waves: number }).waves = 0;
      document.addEventListener('character-wave', () => { (window as unknown as { waves: number }).waves++; });
    });
    await page.locator('#contato').scrollIntoViewIfNeeded();
    const el = page.locator('aceno-despedida');
    await page.waitForFunction(() => document.querySelector('aceno-despedida')?.getAttribute('data-state') === 'live', null, { timeout: 15000 });
    await page.waitForFunction(() => (window as unknown as { waves: number }).waves > 0, null, { timeout: 15000 });
    // Only the alternate theme's pair, in one codec.
    const names = [...new Set(videos)].sort();
    assert.equal(names.length, 2, names.join(', '));
    assert.ok(names.every((n) => n.startsWith('aco-')), names.join(', '));
    assert.equal(await el.getAttribute('data-state'), 'live');
    await ctx.close();
  });
});

describe('the opening terminal', () => {
  /** A full-motion page, on its first load of the session. */
  async function fresh(hash = ''): Promise<Page> {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(url + '?oficina=off' + hash, { waitUntil: 'commit' });
    return page;
  }
  const state = (page: Page): Promise<string | null> => page.evaluate(() => document.documentElement.getAttribute('data-abertura'));

  test('shows once per session, then lifts by itself', async () => {
    const page = await fresh();
    await page.waitForSelector('#abertura', { state: 'visible' });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-abertura') === 'off', null, { timeout: 5000 });
    assert.equal(await page.locator('#abertura').isVisible(), false);
    await page.reload({ waitUntil: 'commit' });
    await page.waitForSelector('#abertura', { state: 'attached' });
    assert.equal(await state(page), 'off');
    await page.context().close();
  });

  test('a key lifts it at once', async () => {
    const page = await fresh();
    await page.waitForSelector('#abertura', { state: 'visible' });
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(() => document.documentElement.getAttribute('data-abertura') === 'off', null, { timeout: 900 });
    await page.context().close();
  });

  test('stays out of shared links and reduced motion', async () => {
    const page = await fresh('#projeto-select');
    await page.waitForSelector('#abertura', { state: 'attached' });
    assert.equal(await state(page), 'off');
    await page.context().close();
    const { page: calm } = await open();
    assert.equal(await calm.locator('#abertura').isVisible(), false);
    await calm.context().close();
  });
});

describe('the command terminal', () => {
  const isOpen = (page: Page): Promise<boolean> =>
    page.evaluate(() => !!document.querySelector('terminal-comandos')?.shadowRoot?.querySelector('dialog')?.open);
  /** Opens the terminal, types `q` and runs the best match. */
  async function run(page: Page, q: string): Promise<void> {
    await page.keyboard.press('Control+k');
    await page.keyboard.type(q);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
  }

  test('opens from the keyboard, finds by name, and runs', async () => {
    const { page, errors } = await open();
    await page.keyboard.press('/');
    assert.ok(await isOpen(page), '"/" did not open it');
    assert.deepEqual(await axeViolations(page), []);
    await page.keyboard.press('Escape');
    assert.equal(await isOpen(page), false);

    await run(page, 'hiring');
    assert.equal(await page.evaluate(() => location.hash), '#projeto-hiring');
    assert.ok(await page.locator('#projeto-hiring').isVisible());

    await run(page, 'tema');
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-theme')), 'alternate');

    await run(page, 'react');
    assert.match(await page.locator('#ia-command-doc').innerText(), /React/);

    await run(page, 'sobre');
    assert.equal(await page.evaluate(() => document.activeElement?.closest('section')?.id), 'sobre');
    assert.deepEqual(errors, []);
    await page.context().close();
  });

  test('the header button opens it too', async () => {
    const { page } = await open();
    await page.locator('header [data-cmd-open]').click();
    assert.ok(await isOpen(page));
    await page.context().close();
  });
});

describe('the 404 page', () => {
  test('answers a missing address, in the terminal, with working links', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const res = await page.goto(url + 'nao-existe/<b>x</b>', { waitUntil: 'load' });
    assert.equal(res?.status(), 404);
    assert.match(await page.locator('h1').innerText(), /nao-existe\/<b>x<\/b>/);
    assert.equal(await page.locator('h1 b').count(), 0, 'the address was drawn as markup');
    const targets = await page.$$eval('main a', (as) => as.map((a) => a.getAttribute('href') ?? ''));
    const ids = targets.filter((h) => h.startsWith('/#')).map((h) => h.slice(2));
    assert.ok(ids.length >= 5);
    const { page: home } = await open();
    for (const id of ids) assert.ok(await home.locator(`#${id}`).count(), `#${id} is missing on the page`);
    await home.context().close();
    assert.deepEqual(await axeViolations(page), []);
    await ctx.close();
  });
});

describe('weight', () => {
  /** Every file under assets/, relative to the repository root. */
  async function assetFiles(dir = 'assets'): Promise<string[]> {
    const out: string[] = [];
    for (const e of await readdir(path.join(root, dir), { withFileTypes: true })) {
      const rel = dir + '/' + e.name;
      if (e.isDirectory()) out.push(...(await assetFiles(rel)));
      else if (!e.name.endsWith('.md')) out.push(rel);
    }
    return out;
  }
  /** The text of the sources that may name an asset: the page, the README,
   *  the code, the build scripts, the docs and the asset manifests. */
  async function sources(): Promise<string> {
    const files = ['Portfolio Andre Ricco.dc.html', 'README.md'];
    for (const dir of ['src', 'scripts', 'docs']) {
      for (const e of await readdir(path.join(root, dir), { recursive: true, withFileTypes: true })) {
        if (e.isFile()) files.push(path.relative(root, path.join(e.parentPath, e.name)));
      }
    }
    for (const f of await assetFiles()) if (f.endsWith('.json')) files.push(f);
    return (await Promise.all(files.map((f) => readFile(path.join(root, f), 'utf8')))).join('\n');
  }

  test('every file in assets/ is used', async () => {
    const text = await sources();
    const unused = (await assetFiles()).filter((f) => !text.includes(path.basename(f)));
    assert.deepEqual(unused, []);
  });

  test('the first screen stays within its budget', async () => {
    // Desktop, reduced motion, no 3D: what every visitor downloads before scrolling.
    const { page, errors } = await open();
    const entries = await page.evaluate(() => (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).map((e) => ({ name: e.name, size: e.encodedBodySize })));
    const local = entries.filter((e) => e.name.startsWith(new URL(url).origin));
    const media = local.filter((e) => /\.(webp|png|jpe?g|svg|woff2|glb)$/.test(new URL(e.name).pathname));
    const mediaKB = Math.round(media.reduce((n, e) => n + e.size, 0) / 1024);
    // Measured at 34 requests and 270 KB of images and fonts (December 2026);
    // the project covers and the lower portraits load only when near.
    assert.ok(entries.length <= 36, `requests: ${entries.length}`);
    assert.ok(mediaKB <= 300, `images and fonts: ${mediaKB} KB`);
    assert.deepEqual(errors, []);
    await page.context().close();
  });
});

describe('accessibility (axe, WCAG 2.1 A/AA)', () => {
  for (const [lang, theme] of [['pt', 'default'], ['en', 'alternate']] as const) {
    test(`no violations (${lang}, ${theme} theme)`, async () => {
      const { page } = await open({ lang, theme });
      await page.locator('#select-caso > summary').click();
      await page.waitForTimeout(300);
      assert.deepEqual(await axeViolations(page), []);
      await page.context().close();
    });
  }
});
