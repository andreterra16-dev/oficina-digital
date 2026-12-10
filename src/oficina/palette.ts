// Reads the scene's colours from the page's own CSS custom properties, so the
// workshop always matches the active theme (Warm Forge / Cold Steel) without a
// second copy of the palette living here.
import type { Palette } from './types';

/** sRGB 0–255 → linear 0–1 (what three.js lighting maths expects). */
function toLinear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/** Parses `#rrggbb` or `r, g, b` (the page's `--rgb-*` form). */
function parseColor(raw: string, fallback: [number, number, number]): [number, number, number] {
  const v = raw.trim();
  const hex = /^#([0-9a-f]{6})$/i.exec(v);
  if (hex?.[1]) {
    const n = parseInt(hex[1], 16);
    return [toLinear((n >> 16) & 255), toLinear((n >> 8) & 255), toLinear(n & 255)];
  }
  const parts = v.split(',').map((s) => parseFloat(s));
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return [toLinear(parts[0]!), toLinear(parts[1]!), toLinear(parts[2]!)];
  }
  return fallback;
}

export function readPalette(): Palette {
  const root = document.documentElement;
  const css = getComputedStyle(root);
  const theme = root.getAttribute('data-theme') === 'alternate' ? 'alternate' : 'default';
  return {
    theme,
    bg: parseColor(css.getPropertyValue('--color-bg-base'), [0.011, 0.01, 0.009]),
    accent: parseColor(css.getPropertyValue('--color-accent'), [0.78, 0.12, 0.03]),
    // Light colours are part of the theme's mood, not of its CSS tokens.
    lamp: theme === 'alternate' ? [0.72, 0.86, 1.0] : [1.0, 0.8, 0.58],
    ambient: theme === 'alternate' ? [0.32, 0.45, 0.75] : [0.5, 0.45, 0.42],
    branches: {
      ia: parseColor(css.getPropertyValue('--color-branch-ia'), [0.78, 0.12, 0.03]),
      web: parseColor(css.getPropertyValue('--color-branch-web'), [0.75, 0.38, 0.06]),
      dados: parseColor(css.getPropertyValue('--color-branch-dados'), [0.21, 0.26, 0.28]),
    },
  };
}
