// `npm run assets:despedida` — rebuilds the farewell animation of the contact
// section (<aceno-despedida>, docs/3d-character.md) in four steps:
//
//   1. recorte.py   cuts the figure out of its backdrop and writes one weight map
//                   per bone (Python with pillow, numpy and scipy; $PYTHON or python)
//   2. boneco.py    skins the figure to a skeleton in Blender, animates it and
//                   renders two clips, idle and wave, on a transparent backdrop
//   3. the disc     screenshots the page's own disc behind the portrait, once per
//                   theme, at the size the clips are rendered
//   4. ffmpeg       lays each clip over each disc and encodes it twice: AV1 (small;
//                   most browsers) and H.264 (everything else) ($FFMPEG or ffmpeg)
//
// Not part of `npm run build`: the videos in assets/despedida/ are committed and
// only need rebuilding when the illustration or the motion changes. Run
// `npm run build` first, so step 3 sees the current page.
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { findBlender } from '../blender/find';
import { launch, root, serve } from '../browser';

const HERE = path.join(root, 'scripts', 'despedida');
const BUILD = path.join(HERE, '.build');
const OUT = path.join(root, 'assets', 'despedida');
const SIZE = 768;
const FPS = 30;

/** The page's themes, and the name each one's videos carry. */
const THEMES = [
  { theme: 'default', name: 'forja' },
  { theme: 'alternate', name: 'aco' },
] as const;
const CLIPS = [
  { clip: 'idle', name: 'respira' },
  { clip: 'wave', name: 'aceno' },
] as const;

function run(cmd: string, args: string[]): void {
  console.log(`> ${path.basename(cmd)} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`${cmd} failed (${r.status ?? r.signal})`);
}

async function discs(): Promise<void> {
  const { server, url } = await serve();
  const browser = await launch();
  try {
    for (const { theme, name } of THEMES) {
      // At 1440px wide the portrait is its full 360 CSS px; the device scale
      // makes the screenshot exactly SIZE px.
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: SIZE / 360, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await page.addInitScript((t) => {
        localStorage.setItem('oficina-theme', t);
        localStorage.setItem('oficina-reading', 'on');
      }, theme);
      await page.goto(url + '?oficina=off', { waitUntil: 'networkidle' });
      // The disc alone: its own background, as the page computes it for this
      // theme, on a copy pinned to the top-left corner with everything else
      // hidden (the rings, the floating shapes and the label that overlap the
      // portrait on the page must not end up baked into the video).
      const width = await page.locator('.contact-portrait').evaluate((el) => {
        const cs = getComputedStyle(el);
        const copy = document.createElement('div');
        copy.style.cssText = `position:fixed;left:0;top:0;width:360px;height:360px;z-index:2147483647;visibility:visible;border-radius:50%;background-color:${cs.backgroundColor};background-image:${cs.backgroundImage};box-shadow:${cs.boxShadow.split(/,(?![^(]*\))/).filter((x) => x.includes('inset')).join(',')}`;
        document.body.style.visibility = 'hidden';
        document.body.append(copy);
        return el.getBoundingClientRect().width;
      });
      if (Math.round(width) !== 360) throw new Error(`the portrait is ${width}px wide on the page, expected 360`);
      await page.screenshot({ path: path.join(BUILD, `disco-${name}.png`), clip: { x: 0, y: 0, width: 360, height: 360 }, animations: 'disabled' });
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}

function encode(): void {
  const ffmpeg = process.env['FFMPEG'] ?? 'ffmpeg';
  mkdirSync(OUT, { recursive: true });
  for (const { name: theme } of THEMES) {
    for (const { clip, name } of CLIPS) {
      const input = ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(BUILD, 'quadros', `${clip}_%04d.png`), '-i', path.join(BUILD, `disco-${theme}.png`), '-r', String(FPS)];
      // The figure over the disc; BT.709 tagged so browsers convert colours back exactly.
      const filter = ['-filter_complex', `[1][0]overlay=format=rgb:eof_action=repeat,scale=${SIZE}:${SIZE}:out_color_matrix=bt709,format=yuv420p`, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-an', '-frames:v', String(FPS * 4)];
      const base = path.join(OUT, `${theme}-${name}`);
      // A keyframe at the start is all the page needs: clips only ever play from 0.
      run(ffmpeg, [...input, ...filter, '-c:v', 'libsvtav1', '-preset', '4', '-crf', '34', '-g', '300', '-movflags', '+faststart', `${base}.av1.mp4`]);
      run(ffmpeg, [...input, ...filter, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '22', '-profile:v', 'high', '-tune', 'animation', '-g', '300', '-movflags', '+faststart', `${base}.h264.mp4`]);
    }
  }
}

// `-- --encode` re-encodes the frames already rendered (steps 3-4 only).
const args = process.argv.slice(2);
if (!args.includes('--encode')) {
  const python = process.env['PYTHON'] ?? 'python';
  mkdirSync(BUILD, { recursive: true });
  run(python, [path.join(HERE, 'recorte.py')]);
  rmSync(path.join(BUILD, 'quadros'), { recursive: true, force: true });
  run(findBlender(), ['--background', '--factory-startup', '--python', path.join(HERE, 'boneco.py'), '--', '--build', BUILD, '--size', String(SIZE), ...args]);
}
await discs();
encode();
console.log(`videos written to ${path.relative(root, OUT)}`);
