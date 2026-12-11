// Shared by the scripts that drive a real browser (prerender, og-card) and by
// the tests: a static server over the repository and a headless browser.
//
// The browser is Edge locally (BROWSER_CHANNEL, default "msedge"); the CI sets
// BROWSER_CHANNEL= and installs Playwright's own Chromium.
import { createServer, type Server } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium, type Browser } from 'playwright-core';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml', '.mp4': 'video/mp4',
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
        const type = TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
        const body = await readFile(file);
        // Byte ranges, as a real host serves them: a <video> asks for them.
        const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
        if (range) {
          const start = Number(range[1]), end = range[2] ? Math.min(Number(range[2]), body.length - 1) : body.length - 1;
          res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${body.length}` });
          res.end(body.subarray(start, end + 1));
          return;
        }
        res.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes' });
        res.end(body);
      } catch {
        // Like Netlify: a missing address gets /404.html, with the 404 status.
        const page = await readFile(path.join(root, '404.html')).catch(() => null);
        res.writeHead(404, { 'Content-Type': page ? TYPES['.html']! : 'text/plain' });
        res.end(page ?? 'not found');
      }
    })();
  });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  return { server, url: `http://127.0.0.1:${port}/` };
}

/** A headless browser (Edge locally, Playwright's Chromium in the CI). */
export function launch(): Promise<Browser> {
  const channel = process.env['BROWSER_CHANNEL'] ?? 'msedge';
  return chromium.launch({
    headless: true,
    ...(channel ? { channel } : {}),
    // Software WebGL, so the 3D can start in a headless browser too.
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
}
