// <fim-expediente></fim-expediente>, inside #contato.
//
// "Fim do expediente": as the contact section comes up, the workshop's day
// ends — the section's lights dim to a warm tone and a pendant lamp comes on
// over the character (who already waves goodbye there). This element only
// measures: it writes `--expediente` (0 → 1) on <html> from how far #contato
// has come into view, and the page's CSS does the rest (#contato-luz). On
// <html> because the DC runtime owns the section's own `style`.
//
// Reading mode keeps the plain page: `--expediente` stays 0.
//
// Compiled standalone (esbuild IIFE), loaded by a plain <script src>.
(function () {
  if (window.customElements && customElements.get('fim-expediente')) return;
  const root = document.documentElement;

  class FimExpediente extends HTMLElement {
    private raf = 0;
    private shown = -1;
    private readonly onScroll = (): void => {
      if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.update(); });
    };

    connectedCallback(): void {
      window.addEventListener('scroll', this.onScroll, { passive: true });
      window.addEventListener('resize', this.onScroll);
      this.update();
    }

    disconnectedCallback(): void {
      window.removeEventListener('scroll', this.onScroll);
      window.removeEventListener('resize', this.onScroll);
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }

    private update(): void {
      const section = this.closest('section');
      if (!section) return;
      let k = 0;
      if (root.getAttribute('data-reading') !== 'on') {
        // 0 while the section's top is below the viewport; 1 once it has
        // risen to a quarter of the way down.
        const vh = window.innerHeight;
        k = Math.min(1, Math.max(0, (vh - section.getBoundingClientRect().top) / (vh * 0.75)));
      }
      if (Math.abs(k - this.shown) < 0.003) return;
      this.shown = k;
      root.style.setProperty('--expediente', k.toFixed(3));
    }
  }
  customElements.define('fim-expediente', FimExpediente);

  // Reading mode switched on/off: re-measure (the element may be off screen).
  new MutationObserver(() => window.dispatchEvent(new Event('scroll'))).observe(root, { attributes: true, attributeFilter: ['data-reading'] });
})();
