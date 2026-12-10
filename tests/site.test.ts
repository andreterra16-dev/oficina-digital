// `npm test`: the page in a real headless browser (scripts/browser.ts).
// What a visitor depends on: the page renders in both languages without
// errors, the pre-rendered snapshot is real content, the Kanban works from the
// keyboard, the project map opens one project at a time (by mouse, keyboard
// or a shared link), the 3D stays away from those who don't get it, and axe
// finds no WCAG 2.1 A/AA violation.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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

describe('the page', () => {
  for (const lang of ['pt', 'en'] as const) {
    test(`renders in ${lang} without errors`, async () => {
      const { page, errors } = await open({ lang });
      const text = await page.locator('#topo').innerText();
      assert.match(text, /André Ricco Terra/);
      assert.match(text, lang === 'pt' ? /ETAPA 01/ : /STAGE 01/);
      assert.equal(await page.evaluate(() => document.documentElement.lang), lang === 'pt' ? 'pt-BR' : 'en');
      for (const id of ['topo', 'corte', 'ia', 'projetos', 'sobre', 'contato', 'select-caso']) {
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
    assert.match(await page.locator('#pre').innerText(), /Oficina Digital/);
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
});

describe('accessibility (axe, WCAG 2.1 A/AA)', () => {
  for (const [lang, theme] of [['pt', 'default'], ['en', 'alternate']] as const) {
    test(`no violations (${lang}, ${theme} theme)`, async () => {
      const { page } = await open({ lang, theme });
      await page.locator('#select-caso > summary').click();
      await page.waitForTimeout(300);
      await page.addScriptTag({ path: path.join(root, 'node_modules', 'axe-core', 'axe.min.js') });
      const violations = await page.evaluate(async () => {
        const axe = (window as unknown as { axe: { run(ctx: Document, o: object): Promise<{ violations: Array<{ id: string; nodes: unknown[] }> }> } }).axe;
        const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
        return r.violations.map((v) => `${v.id} (${v.nodes.length})`);
      });
      assert.deepEqual(violations, []);
      await page.context().close();
    });
  }
});
