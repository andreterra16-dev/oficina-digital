// `npm run og-card`: the link-preview image (og:image / twitter:image),
// assets/og-card.jpg, 1200×630 — the top of the page itself, in Portuguese and
// the default theme, captured in a headless browser (same setup as
// scripts/prerender.ts). Re-run it when the hero changes.
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { serve } from './prerender';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'assets', 'og-card.jpg');

async function main(): Promise<void> {
  const { server, url } = await serve();
  const channel = process.env['PRERENDER_CHANNEL'] ?? 'msedge';
  const browser = await chromium.launch({ headless: true, ...(channel ? { channel } : {}) });
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await page.addInitScript(() => {
      localStorage.setItem('oficina-lang', 'pt');
      localStorage.setItem('oficina-theme', 'default');
    });
    await page.goto(`${url}?oficina=off`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !!document.getElementById('dc-root')?.firstElementChild && document.fonts.status === 'loaded');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: OUT, type: 'jpeg', quality: 86 });
    console.log(`assets/og-card.jpg  (1200×630)`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
