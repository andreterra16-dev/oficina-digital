// <aceno-despedida src="./assets/despedida/">
//   <img src="./assets/despedida/parado.webp" alt="">   ← the still, slotted
// </aceno-despedida>
//
// The farewell in the contact section: the character breathing and, now and
// then, waving goodbye. Both clips are pre-rendered in Blender
// (scripts/despedida/, `npm run assets:despedida`) at the size the page shows
// them, over the page's own disc for each theme, so the browser only plays
// frames back: nothing is resampled or deformed on the visitor's machine,
// which is what kept the earlier real-time version soft.
//
//   • Files: `<theme>-respira` (a 4 s loop) and `<theme>-aceno` (4 s, the wave),
//     in AV1 where the browser decodes it and H.264 elsewhere; `forja` is the
//     default theme, `aco` the alternate one. Only the current theme's pair is
//     downloaded, and only once the section is within a screen of the viewport.
//   • The wave starts and ends on the loop's first frame, so cutting from one
//     clip to the other never jumps. It plays when the video first shows, when
//     the section comes back into view after a while, and when the pointer
//     reaches the portrait; one at a time. Each wave dispatches a bubbling
//     `character-wave` event (the <zdog-orbit> beside it answers with a pulse).
//   • The slotted still has the clips' exact framing; it is all anyone sees
//     with reduced motion, in reading mode, without JavaScript, or if a video
//     cannot play (autoplay refused, decoding error). The videos fade in over
//     it once the first frame is actually playing.
//   • Nothing plays off screen or in a background tab.
//
// Compiled standalone (esbuild, --bundle --format=iife) and loaded via a plain
// <script src="./components/aceno-despedida.js"> tag. Everything it adds lives
// in a shadow root (the DC runtime adopts light-DOM children into React).
(function () {
  if (window.customElements && customElements.get('aceno-despedida')) return;

  const AV1 = 'video/mp4; codecs="av01.0.05M.08"';
  /** How long the section must have been away for its return to earn a wave. */
  const AGAIN_MS = 1500;

  const CSS = `
:host{display:block;position:relative}
slot{display:block;width:100%;height:100%}
video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;opacity:0;pointer-events:none}
:host([data-state="live"]) .respira{opacity:1;transition:opacity .5s ease}
:host([data-state="live"]) slot{visibility:hidden;transition:visibility 0s .5s}
.aceno.on{opacity:1}`;

  const quiet = (): boolean =>
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.getAttribute('data-reading') === 'on';
  const themeName = (): string => (document.documentElement.getAttribute('data-theme') === 'alternate' ? 'aco' : 'forja');

  class AcenoDespedida extends HTMLElement {
    private _respira: HTMLVideoElement | null = null;
    private _aceno: HTMLVideoElement | null = null;
    private _near: IntersectionObserver | null = null;
    private _seen: IntersectionObserver | null = null;
    private _attrs: MutationObserver | null = null;
    private _visible = false;
    private _loaded = '';
    private _waving = false;
    private _waved = false;
    /** A wave asked for while the video could not show it yet (the first one). */
    private _wantWave = true;
    private _leftAt = 0;

    connectedCallback(): void {
      const sr = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
      if (!this._respira) {
        const st = document.createElement('style');
        st.textContent = CSS;
        const make = (cls: string, loop: boolean): HTMLVideoElement => {
          const v = document.createElement('video');
          v.className = cls;
          v.muted = true;
          v.loop = loop;
          v.playsInline = true;
          v.preload = 'none';
          v.setAttribute('aria-hidden', 'true');
          v.addEventListener('error', () => this._fallBack());
          return v;
        };
        this._respira = make('respira', true);
        // Live from the moment the loop really moves (first load, a new theme,
        // back from reading mode); until then the still stays up.
        this._respira.addEventListener('playing', () => {
          if (this.getAttribute('data-state') === 'slot' || quiet()) return;
          this.setAttribute('data-state', 'live');
          this._sync();
        });
        this._aceno = make('aceno', false);
        this._aceno.addEventListener('ended', this._waveEnded);
        sr.append(st, document.createElement('slot'), this._respira, this._aceno);
      }
      // Load a screen ahead; play only while on screen.
      this._near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) this._load(); }, { rootMargin: '100% 0px' });
      this._near.observe(this);
      this._seen = new IntersectionObserver((es) => {
        for (const e of es) {
          if (e.isIntersecting && !this._visible && this._waved && performance.now() - this._leftAt > AGAIN_MS) this._wantWave = true;
          if (!e.isIntersecting && this._visible) this._leftAt = performance.now();
          this._visible = e.isIntersecting;
        }
        this._sync();
      });
      this._seen.observe(this);
      // Theme and reading mode live on <html> and change at any time.
      this._attrs = new MutationObserver(() => { this._load(); this._sync(); });
      this._attrs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-reading'] });
      this.addEventListener('pointerenter', this._onEnter);
      document.addEventListener('visibilitychange', this._sync);
    }

    disconnectedCallback(): void {
      this._near?.disconnect();
      this._seen?.disconnect();
      this._attrs?.disconnect();
      this.removeEventListener('pointerenter', this._onEnter);
      document.removeEventListener('visibilitychange', this._sync);
      this._respira?.pause();
      this._aceno?.pause();
    }

    /** Points both videos at the current theme's clips (once per theme). */
    private _load(): void {
      const v = this._respira, a = this._aceno;
      const base = this.getAttribute('src');
      if (!v || !a || !base || quiet() || this.getAttribute('data-state') === 'slot') return;
      const theme = themeName();
      if (this._loaded === theme || (!this._loaded && !this._nearNow())) return;
      const ext = v.canPlayType(AV1) ? 'av1' : 'h264';
      this._loaded = theme;
      this.removeAttribute('data-state'); // the still, until the new clip plays
      this._stopWave();
      v.preload = a.preload = 'auto';
      v.src = `${base}${theme}-respira.${ext}.mp4`;
      a.src = `${base}${theme}-aceno.${ext}.mp4`;
      this._sync();
    }

    /** Within a screen of the viewport (the near observer's own rule). */
    private _nearNow(): boolean {
      const r = this.getBoundingClientRect();
      return r.bottom > -window.innerHeight && r.top < window.innerHeight * 2;
    }

    private _sync = (): void => {
      const v = this._respira, a = this._aceno;
      if (!v || !a) return;
      const play = this._visible && !document.hidden && !quiet() && !!this._loaded;
      if (!play) {
        v.pause();
        this._stopWave();
        if (quiet() && this.getAttribute('data-state') === 'live') this.removeAttribute('data-state');
        return;
      }
      if (this._waving) return;
      if (v.paused) v.play().catch(() => this._fallBack());
      if (this._wantWave && this.getAttribute('data-state') === 'live') this._wave();
    };

    private _onEnter = (): void => {
      if (this.getAttribute('data-state') === 'live') this._wave();
    };

    private _wave(): void {
      const v = this._respira, a = this._aceno;
      if (!v || !a || this._waving) return;
      this._waving = true;
      this._wantWave = false;
      this._waved = true;
      a.currentTime = 0;
      a.addEventListener('playing', () => {
        if (!this._waving) return;
        a.classList.add('on');
        // The wave ends on the loop's first frame: hold the loop there.
        v.pause();
        v.currentTime = 0;
      }, { once: true });
      a.play().then(() => this.dispatchEvent(new CustomEvent('character-wave', { bubbles: true }))).catch(() => this._stopWave());
    }

    private _waveEnded = (): void => {
      const v = this._respira, a = this._aceno;
      if (!v || !a) return;
      this._waving = false;
      // Both clips now show the same frame; hide the wave once the loop is moving.
      v.addEventListener('playing', () => a.classList.remove('on'), { once: true });
      if (this._visible && !document.hidden && !quiet()) v.play().catch(() => this._fallBack());
      else a.classList.remove('on');
    };

    private _stopWave(): void {
      if (!this._waving) return;
      this._waving = false;
      this._aceno?.pause();
      this._aceno?.classList.remove('on');
    }

    /** No video after all: the still, for good. */
    private _fallBack(): void {
      this.setAttribute('data-state', 'slot');
      this._stopWave();
      this._respira?.pause();
    }
  }
  customElements.define('aceno-despedida', AcenoDespedida);
})();
