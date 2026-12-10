// Shared types of the workshop scene ("A Oficina"). See docs/oficina-3d.md.

/** How much of the experience a device gets — decided once, up front, by
 *  quality.ts. `off` never downloads any of it. */
export type Tier = 'off' | 'low' | 'high';

export type Lang = 'pt' | 'en';

/** `assets/3d/oficina/oficina.json`, written by scripts/blender/oficina.py.
 *  Positions are three.js world coordinates (metres, Y up). */
export interface Manifest {
  lightMap: { file: string; size: number; scale: number };
  benchTop: [number, number, number];
  benchSize: [number, number];
  lamps: [number, number, number][];
  laserTable: [number, number, number];
  pressBrake: [number, number, number];
  sign: [number, number, number];
}

/** The page's theme, as linear-space RGB triples (three.js `Color` input). */
export interface Palette {
  theme: 'default' | 'alternate';
  /** Page background — the scene's fog and clear colour, so the room melts into the page. */
  bg: [number, number, number];
  /** Theme accent: the laser, the neon sign, the screen's prompt. */
  accent: [number, number, number];
  /** Tube light colour (warm white in Warm Forge, cold white in Cold Steel). */
  lamp: [number, number, number];
  /** Ambient (window) light colour. */
  ambient: [number, number, number];
  /** The skill branches' colours (`--color-branch-*`), for the pegboard tools. */
  branches: Record<'ia' | 'web' | 'dados', [number, number, number]>;
}

export interface StageOptions {
  canvas: HTMLCanvasElement;
  tier: Exclude<Tier, 'off'>;
  /** Folder holding oficina.glb / oficina.json / the light map, with a trailing slash. */
  assets: string;
  lang: Lang;
  palette: Palette;
}

/** The renderer half of <oficina-scene>, loaded on demand (oficina-stage.ts). */
export interface OficinaStage {
  /** `hero` ∈ [0, 1]: how far the hero has scrolled toward the cut-and-bend
   *  section. `story` ∈ [0, 1]: progress through that section. */
  setScroll(hero: number, story: number): void;
  /** Normalised pointer in [-1, 1] on both axes. */
  setPointer(x: number, y: number): void;
  /** Plays the "workshop switches on" sequence (once). */
  switchOn(): void;
  setPalette(p: Palette): void;
  setLang(lang: Lang): void;
  /** Advances and draws one frame. */
  frame(now: number): void;
  resize(): void;
  onLost(cb: () => void): void;
  dispose(): void;
}
