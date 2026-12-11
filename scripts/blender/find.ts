// Finds the Blender executable for the asset scripts (scripts/blender/run.ts,
// scripts/despedida/run.ts): $BLENDER, then PATH, then the default Windows
// install folder (newest version first).
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

export function findBlender(): string {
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
