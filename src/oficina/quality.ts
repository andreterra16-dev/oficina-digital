// Decides, once, how much of the workshop a device gets. Kept free of three.js
// so the small <oficina-scene> loader can run it before downloading anything.
import type { Tier } from './types';

/** `?oficina=off|low|high` overrides detection (for testing and screenshots). */
function override(): Tier | null {
  try {
    const v = new URLSearchParams(location.search).get('oficina');
    return v === 'off' || v === 'low' || v === 'high' ? v : null;
  } catch {
    return null;
  }
}

/** WebGL 2 on a real GPU: `failIfMajorPerformanceCaveat` refuses the context
 *  when the browser would fall back to software rendering (a blocklisted GPU,
 *  SwiftShader), where the workshop would crawl at a few frames a second. */
export function hasFastWebGL2(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

interface NavigatorHints {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

/** `off` for visitors who asked for less motion or for reading mode, for
 *  data-saver connections, very low-memory devices and browsers without
 *  hardware WebGL 2; `low` for phones, tablets and small CPUs; `high` otherwise. */
export function detectTier(reading: boolean): Tier {
  if (reading) return 'off';
  const forced = override();
  if (forced) return forced;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'off';
  const nav = navigator as Navigator & NavigatorHints;
  if (nav.connection?.saveData) return 'off';
  if (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) return 'off';
  if (!hasFastWebGL2()) return 'off';
  const small = window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 820;
  if (small || (navigator.hardwareConcurrency || 4) <= 4) return 'low';
  return 'high';
}
