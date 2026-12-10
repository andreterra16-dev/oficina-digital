// `tsx scripts/blender/run.ts <script> [-- extra args]`, behind the npm scripts
//   npm run assets:oficina      [-- --size 1024 --samples 256 ...]  (the room)
//   npm run assets:ferramentas                                       (the pegboard tools)
//
// Runs scripts/blender/<script>.py in a headless Blender to rebuild the
// workshop assets in assets/3d/oficina/. Not part of `npm run build` (the
// deploy host has no Blender): the outputs are committed, and only need
// rebuilding when a .py changes. Finds Blender via $BLENDER, then PATH, then
// the default Windows install folder (newest version first).
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function findBlender(): string {
  const env = process.env['BLENDER'];
  if (env) return env;
  const probe = spawnSync('blender', ['--version'], { stdio: 'ignore', shell: false });
  if (probe.status === 0) return 'blender';
  const base = 'C:\\Program Files\\Blender Foundation';
  if (existsSync(base)) {
    const versions = readdirSync(base).filter((d) => d.startsWith('Blender')).sort().reverse();
    for (const v of versions) {
      const exe = path.join(base, v, 'blender.exe');
      if (existsSync(exe)) return exe;
    }
  }
  throw new Error('Blender not found: install it, put it on PATH, or set BLENDER=<path to blender executable>.');
}

const [script, ...extra] = process.argv.slice(2);
const file = script ? path.join(root, 'scripts', 'blender', `${script}.py`) : '';
if (!script || !/^[a-z0-9-]+$/.test(script) || !existsSync(file)) {
  throw new Error(`usage: run.ts <script> — one of scripts/blender/*.py (got "${script ?? ''}")`);
}
const blender = findBlender();
const args = ['--background', '--factory-startup', '--python', file, '--', '--out', path.join(root, 'assets', '3d', 'oficina'), ...extra];
console.log(`[${script}] ${blender} ${args.join(' ')}`);
const run = spawnSync(blender, args, { cwd: root, stdio: 'inherit' });
process.exitCode = run.status ?? 1;
