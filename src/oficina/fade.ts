// The theme switching live: colours that ease to the new theme's values over
// the same 0.8 s the workshop scene uses (stage.ts), instead of snapping.
import { Color } from 'three';

const DURATION = 0.8;

export class ColorFade {
  private readonly entries = new Map<Color, { from: Color; to: Color }>();
  private t = 1;

  /** Sends `color` toward `target` (copied). `instant` for the first paint. */
  set(color: Color, target: Color, instant = false): void {
    if (instant) {
      color.copy(target);
      this.entries.delete(color);
      return;
    }
    this.entries.set(color, { from: color.clone(), to: target.clone() });
    this.t = 0;
  }

  /** Advances the fade; call once per frame. */
  step(dt: number): void {
    if (this.t >= 1) return;
    this.t = Math.min(1, this.t + dt / DURATION);
    const k = this.t * this.t * (3 - 2 * this.t); // smoothstep, like power2.inOut
    for (const [color, { from, to }] of this.entries) color.lerpColors(from, to, k);
    if (this.t >= 1) this.entries.clear();
  }
}
