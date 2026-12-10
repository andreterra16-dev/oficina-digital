// The folded monitor's screen: a terminal drawn into a canvas texture, typed
// out as the timeline's `boot` advances. Its background is the page's own
// background colour, so when the camera dives into it the screen *becomes*
// the page, and the AI Workbench section below takes over seamlessly.
import {
  BoxGeometry,
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import { BEZEL, SCREEN } from './sheet';
import type { Lang } from './types';

const W = 1024, H = Math.round((W * SCREEN.height) / SCREEN.width);

const LINES: Record<Lang, readonly string[]> = {
  pt: [
    '$ ./oficina --dobrar chapa.stp',
    '> corte ............................ OK',
    '> dobras 5/5 ....................... OK',
    '> tolerância ± 0,5 mm .............. OK',
    '$ ./bancada-ia --abrir',
  ],
  en: [
    '$ ./workshop --bend sheet.stp',
    '> cut .............................. OK',
    '> bends 5/5 ........................ OK',
    '> tolerance ± 0.5 mm ............... OK',
    '$ ./ai-workbench --open',
  ],
};

/** sRGB hex from a linear triple. */
function css([r, g, b]: [number, number, number]): string {
  const enc = (c: number): number => Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055));
  return `rgb(${enc(r)},${enc(g)},${enc(b)})`;
}

export class Screen {
  /** The display module, mounted on the screen panel's face: bezel + image. */
  readonly group = new Group();
  private readonly mesh: Mesh;
  private readonly bezel: Mesh;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly texture: CanvasTexture;
  private key = '';
  private fontReady = false;

  constructor() {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d')!;
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.anisotropy = 4;
    const geo = new PlaneGeometry(SCREEN.width, SCREEN.height);
    geo.rotateX(-Math.PI / 2); // lie on the panel's face (+y), top edge toward -z
    this.mesh = new Mesh(geo, new MeshBasicMaterial({ map: this.texture, toneMapped: false, transparent: true, opacity: 0 }));
    this.mesh.position.y = 0.0042; // just above the bezel's glass
    // Dark glass with a bezel: it fades in first (the display is mounted),
    // then the image lights up inside it.
    const bezelGeo = new BoxGeometry(BEZEL.width, 0.004, BEZEL.height);
    bezelGeo.translate(0, 0.002, 0);
    this.bezel = new Mesh(bezelGeo, new MeshStandardMaterial({ color: 0x0a0b0d, metalness: 0.1, roughness: 0.38, transparent: true, opacity: 0 }));
    this.group.add(this.bezel, this.mesh);
    this.group.visible = false;
    // The page's mono font is loaded by its stylesheet; redraw once it's ready.
    void document.fonts?.load('500 28px "JetBrains Mono"').then(() => { this.fontReady = true; this.key = ''; });
  }

  /** `boot` ∈ [0, 1]: 0 = dark glass, then the screen lights up and types. */
  draw(boot: number, lang: Lang, bg: [number, number, number], accent: [number, number, number], fg: string): void {
    const mat = this.mesh.material as MeshBasicMaterial;
    const glass = Math.min(1, boot * 10);
    (this.bezel.material as MeshStandardMaterial).opacity = glass;
    mat.opacity = Math.min(1, Math.max(0, boot - 0.06) * 5);
    this.group.visible = boot > 0;
    const lines = LINES[lang];
    const total = lines.reduce((n, l) => n + l.length, 0);
    const chars = Math.floor(Math.max(0, (boot - 0.15) / 0.75) * total);
    const key = `${chars}|${lang}|${bg.join()}|${accent.join()}|${this.fontReady}`;
    if (key === this.key) return;
    this.key = key;

    const g = this.ctx;
    g.fillStyle = css(bg);
    g.fillRect(0, 0, W, H);
    // Title bar, in the same spirit as the Bancada de IA terminal below.
    g.fillStyle = css(accent);
    g.globalAlpha = 0.16;
    g.fillRect(0, 0, W, 54);
    g.globalAlpha = 1;
    g.fillRect(0, 52, W, 3);
    g.font = '500 22px "JetBrains Mono", ui-monospace, monospace';
    g.textBaseline = 'middle';
    g.fillText('root@oficina-digital:~', 28, 28);

    g.font = '500 30px "JetBrains Mono", ui-monospace, monospace';
    g.textBaseline = 'alphabetic';
    const LINE_H = 52, X0 = 28, Y0 = 120;
    let left = chars, y = Y0;
    // Where the block cursor goes: right after the last typed character.
    let cursorX = X0, cursorY = Y0;
    for (const line of lines) {
      if (left <= 0) break;
      const shown = line.slice(0, left);
      left -= shown.length;
      g.fillStyle = line.startsWith('$') ? css(accent) : fg;
      g.fillText(shown, X0, y);
      if (shown.endsWith('OK')) {
        g.fillStyle = css(accent);
        g.fillText('OK', X0 + g.measureText(shown.slice(0, -2)).width, y);
      }
      cursorX = X0 + g.measureText(shown).width + 6;
      cursorY = y;
      // A fully typed line moves the cursor to the start of the next one.
      if (shown.length === line.length) { cursorX = X0; cursorY = y + LINE_H; }
      y += LINE_H;
    }
    if (boot > 0.1) {
      g.fillStyle = css(accent);
      g.fillRect(cursorX, cursorY - 26, 16, 32);
    }
    this.texture.needsUpdate = true;
  }

  dispose(): void {
    for (const m of [this.mesh, this.bezel]) {
      m.geometry.dispose();
      (m.material as MeshBasicMaterial).dispose();
    }
    this.texture.dispose();
  }
}
