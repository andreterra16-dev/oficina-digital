/// <reference path="../types/dc-runtime.d.ts" />
import { BRANCH } from '../data/branch';
import { PROJECTS, STATS_COUNTED_ON } from '../data/projects';
import { PEGBOARD, SKILLS, STACK_MATCH } from '../data/skills';
import { updateFavicon } from './favicon';
import { logoMark } from './logo-mark';
import { whatsAppLink } from './whatsapp';
import { TRANSLATIONS } from '../data/translations';
import { pranchetaLabels } from '../data/prancheta';
import { REVISAO } from '../data/revisao';
import { selectCaseView, type SelectCaseView } from '../data/select-caso';
import { comandosView } from '../data/comandos';
import type {
  ComponentProps,
  ComponentState,
  Project,
  ProjectMapView,
  ProjectNodeView,
  ProjectPanelView,
  SelectionView,
  Skill,
  TerminalCommandGroup,
} from '../types/domain';
// Type-only import: erased entirely at compile time (no runtime `import`
// statement survives), so this doesn't conflict with the ambient `React`
// *value* declared in dc-runtime.d.ts (used for React.createElement /
// React.createRef calls below) — this import only brings in the names
// needed for *type* positions like `RefObject<...>` and `MouseEvent`,
// which a bare `declare const React: typeof import('react')` value
// doesn't expose as a namespace.
import type { ChangeEvent, KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, ReactElement, RefObject, SyntheticEvent } from 'react';

/** Finds the nearest ancestor (inclusive) of the click target matching `selector`. */
function closestFromTarget(ev: SyntheticEvent, selector: string): HTMLElement | null {
  const target = ev.target as HTMLElement | null;
  return target ? target.closest<HTMLElement>(selector) : null;
}

const LANG_STORAGE_KEY = 'oficina-lang';
const THEME_STORAGE_KEY = 'oficina-theme';
/** Also read by the inline <head> script in the .dc.html, before any element
 *  connects — keep the two in step. */
const READING_STORAGE_KEY = 'oficina-reading';

function loadReading(): boolean {
  try {
    return localStorage.getItem(READING_STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

function loadLang(): 'pt' | 'en' {
  try {
    const val = localStorage.getItem(LANG_STORAGE_KEY);
    return val === 'en' ? 'en' : 'pt';
  } catch {
    return 'pt';
  }
}

/** A project's panel is `#projeto-<id>`: the link to share it. */
const PROJECT_HASH = /^#projeto-([a-z0-9-]+)$/;
const DEFAULT_PROJECT = (PROJECTS.find((p) => p.highlight) ?? PROJECTS[0]).id;

/** The project named by the page's address (`#projeto-<id>`), if any. */
function projectFromHash(): string | null {
  const m = PROJECT_HASH.exec(location.hash);
  const id = m?.[1];
  return id && PROJECTS.some((p) => p.id === id) ? id : null;
}

function loadTheme(): 'default' | 'alternate' {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    return val === 'alternate' ? 'alternate' : 'default';
  } catch {
    return 'default';
  }
}

/** The flat object `renderVals()` hands to the `.dc.html` template — every
 *  `{{ name }}` interpolation and `sc-for`/`sc-if` in the template must have
 *  a matching key here. */
interface RenderVals {
  heroPixelSize: number;
  /** The Bancada de IA terminal's `$ help` command list, grouped by branch —
   *  see `terminalCommandGroups()`. */
  terminalCommands: readonly TerminalCommandGroup[];
  /** Active language code, handed to `<git-flow lang>` — the element renders
   *  its own copy from `src/data/github-flow.ts`, so it only needs to know which one. */
  langCode: 'pt' | 'en';
  /** Replays `<pixel-sprite>`'s assembly on every skill click — see `ComponentState.skillNonce`. */
  skillNonce: number;
  sel: SelectionView;
  /** True once the Bancada de IA terminal query is long enough to be a
   *  real attempt (≥2 normalized chars) and still matches no skill. */
  terminalNotFound: boolean;
  handleTerminalInput: (ev: ChangeEvent<HTMLInputElement>) => void;
  handleTerminalKeyDown: (ev: ReactKeyboardEvent<HTMLInputElement>) => void;
  terminalQuery: string;
  logoMarkHeader: ReactElement;
  logoMarkFooter: ReactElement;
  logoMarkStamp: ReactElement;
  /** The project map: the project in evidence and the nodes around it. */
  projectMap: ProjectMapView;
  /** Every project's detail panel (only the open one shows). */
  projectPanels: readonly ProjectPanelView[];
  /** `data-open` of Salomão Select's case, inside: shown under its panel. */
  selectOpen: 'true' | 'false';
  /** "Counted in the repository on …" under the figures. */
  statsNote: string;
  /** The footer's title block: the page's revision (src/data/revisao.ts). */
  revisao: { numero: string; data: string; iso: string; href: string; label: string };
  /** The pegboard's tag names, as JSON (<painel-ferramentas labels>). */
  painelLabels: string;
  /** The command terminal's labels and commands, as JSON (<terminal-comandos labels>). */
  comandos: string;
  /** The about section's drawing sheet labels, as JSON (<prancheta-trajetoria labels>). */
  pranchetaLabels: string;
  /** Salomão Select's case, inside (#select-caso), in the active language. */
  selectCase: SelectCaseView;
  pickProject: (ev: ReactMouseEvent) => void;
  pickSkill: (ev: ReactMouseEvent) => void;
  heroChar: RefObject<HTMLDivElement>;
  avatar: RefObject<HTMLDivElement>;
  chip1: RefObject<HTMLDivElement>;
  chip2: RefObject<HTMLDivElement>;
  chip3: RefObject<HTMLDivElement>;
  railFill: RefObject<HTMLDivElement>;
  railPct: RefObject<HTMLDivElement>;
  headerName: RefObject<HTMLSpanElement>;
  // i18n and theme props
  t: Record<string, string>;
  currentLangLabel: string;
  currentThemeIcon: string;
  toggleLang: () => void;
  toggleTheme: () => void;
  toggleReading: () => void;
  /** `aria-pressed` of the reading-mode button: "true" while reading mode is on. */
  readingOn: 'true' | 'false';
  /** The button's status dot: lit (accent) while the 3D experience is on. */
  readingDotStyle: string;
  /** wa.me deep links pre-filled with the active language's message —
   *  computed here (not left as static hrefs in the `.dc.html`) so they
   *  actually change with `lang`. */
  contactWaLink: string;
}

/** Lowercases and strips diacritics, so "aç" and "rag" both match "RAG &
 *  Embeddings" regardless of accent/case — visitors typing a skill name
 *  into the Bancada de IA terminal shouldn't need exact capitalization. */
function normalizeQuery(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/** Finds the `Skill` a typed terminal query names, by `id` or by its
 *  localized `label` (both substring matches) — or `undefined` when the
 *  query is too short to be meaningful (< 2 normalized characters) or
 *  matches nothing. Shared by `renderVals()` (to pick `sel`) and the
 *  "not found" hint it derives alongside it. */
function matchSkill(query: string, lang: 'pt' | 'en'): Skill | undefined {
  const q = normalizeQuery(query);
  if (q.length < 2) return undefined;
  return SKILLS.find((s) => normalizeQuery(s.id).includes(q) || normalizeQuery(s.label[lang]).includes(q));
}

/** Tab-completion for the terminal input: a stricter, *prefix*-only match
 *  (unlike `matchSkill`'s "anywhere" substring — the same distinction a real
 *  shell's Tab-completion makes vs. its history search), so completing
 *  "reac" always resolves toward "React" and never toward some other skill
 *  that merely *contains* "reac" somewhere. Prefers the localized label
 *  (what a visitor is actually typing — words, not internal ids like `pg`
 *  or `ux`) and falls back to the `id` only when nothing matches by label
 *  — id-only completion still matters for the handful of skills whose id
 *  isn't a prefix of its own label (`pg` → "PostgreSQL", `ux` → "UI de
 *  produto"). Returns the text to complete *to*, or `undefined` once the
 *  query already spells that out in full (nothing left to complete). */
function completeSkillQuery(query: string, lang: 'pt' | 'en'): string | undefined {
  const q = normalizeQuery(query);
  if (q.length < 1) return undefined;
  const byLabel = SKILLS.find((s) => normalizeQuery(s.label[lang]).startsWith(q));
  if (byLabel) return normalizeQuery(byLabel.label[lang]) !== q ? byLabel.label[lang] : undefined;
  const byId = SKILLS.find((s) => normalizeQuery(s.id).startsWith(q));
  return byId && byId.id !== q ? byId.id : undefined;
}

/** Renders a 0–100 level as a 10-block ASCII bar (`'████████░░'`) — real
 *  terminal output (htop, a progress bar in a CI log) prints characters,
 *  never a CSS gradient div, so the Bancada de IA terminal panel does too. */
function asciiLevelBar(lvl: number): string {
  const filled = Math.max(0, Math.min(10, Math.round((lvl / 100) * 10)));
  return '█'.repeat(filled) + '░'.repeat(10 - filled);
}

/** A project's inline custom properties: its color, and its cover as
 *  `--cover`. The cover is a CSS background, not an `<img src>` (inside the
 *  raw template that would be fetched with its literal `{{ … }}` text), and
 *  the page's CSS paints it only once the visitor gets near the projects
 *  (`<html data-projetos-near>`), so it never competes with the top of the page. */
function projectStyle(p: Project): string {
  return '--pc:' + p.color + ';--pc-rgb:' + p.colorRgb + ';--cover:url(' + p.cover + ')';
}

/** The projects on this page whose stack uses a skill (see `STACK_MATCH`),
 *  in map order, joined for the terminal's "where I use it" line. */
function usedIn(skillId: string): string {
  const re = STACK_MATCH[skillId];
  if (!re) return '';
  return PROJECTS.filter((p) => p.stack.some((s) => re.test(s))).map((p) => p.title).join(' · ');
}

/** Distance, in screens, from the projects section at which its covers load. */
const PROJECTS_NEAR_SCREENS = 1.5;

class Component extends DCLogic<ComponentProps, ComponentState> {
  override state: ComponentState = {
    skill: 'ia',
    terminalQuery: '',
    skillNonce: 0,
    skillFrom: 'terminal',
    project: projectFromHash() ?? DEFAULT_PROJECT,
    lang: loadLang(),
    theme: loadTheme(),
    reading: loadReading(),
  };

  readonly heroChar: RefObject<HTMLDivElement>;
  readonly avatar: RefObject<HTMLDivElement>;
  readonly chip1: RefObject<HTMLDivElement>;
  readonly chip2: RefObject<HTMLDivElement>;
  readonly chip3: RefObject<HTMLDivElement>;
  readonly railFill: RefObject<HTMLDivElement>;
  readonly railPct: RefObject<HTMLDivElement>;
  /** The "André Ricco Terra · " lead-in inside the header wordmark — hidden
   *  while the hero's own big name heading is in view (see `tick()` below)
   *  so the name isn't shown twice on screen at once; fades in once the
   *  visitor scrolls far enough that the hero's version has scrolled out. */
  readonly headerName: RefObject<HTMLSpanElement>;

  /** rAF handle for the throttled scroll handler — 0 when idle. */
  private _raf = 0;
  // Only handlers `componentWillUnmount` needs to `removeEventListener` are
  // kept as fields; `tick` (rAF-scheduled, never removed directly) stays a
  // local closure inside `componentDidMount`.
  private _move: ((ev: MouseEvent) => void) | null = null;
  private _scroll: (() => void) | null = null;
  private _toolPick: ((ev: Event) => void) | null = null;
  private _command: ((ev: Event) => void) | null = null;
  private _hashChange: (() => void) | null = null;
  private _nearProjects: (() => void) | null = null;

  constructor(props: ComponentProps) {
    super(props);
    this.heroChar = React.createRef<HTMLDivElement>();
    this.avatar = React.createRef<HTMLDivElement>();
    this.chip1 = React.createRef<HTMLDivElement>();
    this.chip2 = React.createRef<HTMLDivElement>();
    this.chip3 = React.createRef<HTMLDivElement>();
    this.railFill = React.createRef<HTMLDivElement>();
    this.railPct = React.createRef<HTMLDivElement>();
    this.headerName = React.createRef<HTMLSpanElement>();
  }

  override componentDidMount(): void {
    // Apply initial theme to documentElement
    document.documentElement.setAttribute('data-theme', this.state.theme);
    updateFavicon(this.state.theme);
    this._applyLang();

    this._move = (ev: MouseEvent): void => {
      const dx = (ev.clientX / window.innerWidth - 0.5), dy = (ev.clientY / window.innerHeight - 0.5);
      if (this.heroChar.current) {
        this.heroChar.current.style.transform = 'translate3d(' + (dx * -30) + 'px,' + (dy * -14) + 'px,0)';
      }
      ([[this.chip1, 42], [this.chip2, -34], [this.chip3, 26]] as const).forEach(([r, k]) => {
        if (r.current) r.current.style.translate = (dx * k) + 'px ' + (dy * k * .5) + 'px';
      });
    };
    window.addEventListener('mousemove', this._move, { passive: true });

    const tick = (): void => {
      this._raf = 0;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(100, Math.round((window.scrollY / max) * 100)));
      if (this.railFill.current) this.railFill.current.style.height = pct + '%';
      if (this.railPct.current) this.railPct.current.textContent = String(pct).padStart(2, '0') + '%';
      // The header name fades in once the hero's big name heading has
      // scrolled out (~85% of a screen).
      if (this.headerName.current) this.headerName.current.style.opacity = window.scrollY > window.innerHeight * .85 ? '1' : '0';
    };
    this._scroll = (): void => {
      if (!this._raf) this._raf = requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', this._scroll, { passive: true });
    tick();

    // A tool clicked on the 3D pegboard (<painel-ferramentas>) selects its
    // skill exactly like a click on the terminal's command chip.
    // The command terminal (<terminal-comandos>) picks one the same way and is
    // answered in the terminal, brought into view wherever the visitor is.
    this._toolPick = (ev: Event): void => {
      const d = (ev as CustomEvent<{ id?: unknown; from?: unknown }>).detail;
      const id = d?.id;
      if (typeof id !== 'string' || !SKILLS.some((s) => s.id === id)) return;
      if (d?.from === 'comandos') {
        this._selectSkill(id, 'terminal');
        this._keepSpriteInView();
      } else this._selectSkill(id, 'painel');
    };
    document.addEventListener('oficina-skill', this._toolPick);
    // The command terminal's settings: the header's three buttons.
    this._command = (ev: Event): void => {
      const acao = (ev as CustomEvent<{ acao?: unknown }>).detail?.acao;
      if (acao === 'tema') this.toggleTheme();
      else if (acao === 'idioma') this.toggleLang();
      else if (acao === 'leitura') this.toggleReading();
    };
    document.addEventListener('oficina-comando', this._command);
    // A shared link to a project (`#projeto-<id>`) opens it. The browser
    // looked for that id before the page was rendered, so bring the panel
    // into view now; later hash changes (back/forward) open theirs too.
    this._hashChange = (): void => {
      const id = projectFromHash();
      if (!id) return;
      if (id !== this.state.project) this.setState({ project: id });
      this._showPanel(id, 'start');
    };
    window.addEventListener('hashchange', this._hashChange);
    if (projectFromHash()) this._showPanel(this.state.project, 'start');
    // The project covers load once the visitor gets near the section.
    this._nearProjects = (): void => {
      const el = document.getElementById('projetos');
      if (!el || el.getBoundingClientRect().top > window.innerHeight * (1 + PROJECTS_NEAR_SCREENS)) return;
      document.documentElement.setAttribute('data-projetos-near', '');
      if (this._nearProjects) window.removeEventListener('scroll', this._nearProjects);
      this._nearProjects = null;
    };
    window.addEventListener('scroll', this._nearProjects, { passive: true });
    setTimeout(() => this._nearProjects?.(), 0);
  }

  // DCLogic's componentDidUpdate only forwards prevProps, not prevState
  // (see dc-runtime.d.ts), so this re-applies on every update; it only
  // touches the DOM when the language actually changed.
  override componentDidUpdate(): void {
    this._applyLang();
  }

  /** `<html lang>` follows the page's language (screen readers pick their
   *  voice from it); the static page says pt-BR. */
  private _applyLang(): void {
    const lang = this.state.lang === 'en' ? 'en' : 'pt-BR';
    if (document.documentElement.lang !== lang) document.documentElement.lang = lang;
  }

  /** After the render lands, scrolls a project's panel into view: always for
   *  a shared link (`'start'`), and after a click only when the panel's top is
   *  out of sight (on a phone it sits under the whole map). */
  private _showPanel(id: string, mode: 'start' | 'if-needed'): void {
    setTimeout(() => {
      const panel = document.getElementById('projeto-' + id);
      if (!panel) return;
      const top = panel.getBoundingClientRect().top;
      if (mode === 'if-needed' && top >= 84 && top <= window.innerHeight - 160) return;
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      panel.scrollIntoView({ block: 'start', behavior: calm || mode === 'start' ? 'auto' : 'smooth' });
    }, 0);
  }

  override componentWillUnmount(): void {
    if (this._move) window.removeEventListener('mousemove', this._move);
    if (this._scroll) window.removeEventListener('scroll', this._scroll);
    if (this._toolPick) document.removeEventListener('oficina-skill', this._toolPick);
    if (this._command) document.removeEventListener('oficina-comando', this._command);
    if (this._hashChange) window.removeEventListener('hashchange', this._hashChange);
    if (this._nearProjects) window.removeEventListener('scroll', this._nearProjects);
  }

  toggleLang = (): void => {
    const nextLang = this.state.lang === 'pt' ? 'en' : 'pt';
    this.setState({ lang: nextLang });
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {}
  };

  toggleTheme = (): void => {
    const nextTheme = this.state.theme === 'default' ? 'alternate' : 'default';
    this.setState({ theme: nextTheme });
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {}
    document.documentElement.setAttribute('data-theme', nextTheme);
    updateFavicon(nextTheme);
  };

  toggleReading = (): void => {
    const reading = !this.state.reading;
    this.setState({ reading });
    try {
      localStorage.setItem(READING_STORAGE_KEY, reading ? 'on' : 'off');
    } catch {}
    document.documentElement.setAttribute('data-reading', reading ? 'on' : 'off');
  };

  pickSkill = (ev: ReactMouseEvent): void => {
    const btn = closestFromTarget(ev, '[data-skill]');
    const id = btn?.getAttribute('data-skill');
    if (!id) return;
    // Clearing `terminalQuery` here means a click always wins over whatever
    // was previously typed — otherwise a stale typed query still matching
    // some *other* skill would keep overriding the just-clicked node in
    // `renderVals()`'s `sel` (typed match takes priority — see there).
    this._selectSkill(id, 'terminal');
  };

  private _selectSkill(id: string, from: 'painel' | 'terminal'): void {
    this.setState({ skill: id, terminalQuery: '', skillNonce: this.state.skillNonce + 1, skillFrom: from });
    // A pick on the pegboard is answered in the terminal below it: bring the
    // answer into view, on any screen. A pick in the terminal already is, but
    // on a phone the chips can sit a screen away from it.
    if (from === 'painel' || window.matchMedia?.('(max-width: 720px)').matches) this._keepSpriteInView();
  }

  /** The readout can sit a screen away from what drove it (the pegboard
   *  above the terminal, or the command chips on a phone), so a pick would
   *  animate the pixel illustration somewhere the visitor can't see. After
   *  the click's render lands, bring it into view —
   *  centered, so the chips stay visible above it and the start of the
   *  description below — but only when it isn't already comfortably on screen
   *  (24px clear of the viewport's bottom edge, and below the fixed header). */
  private _keepSpriteInView(): void {
    setTimeout(() => {
      const fig = document.getElementById('ia-sprite-fig');
      if (!fig) return;
      const r = fig.getBoundingClientRect();
      if (r.top >= 84 && r.bottom <= window.innerHeight - 24) return;
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      fig.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    }, 0);
  }

  /** Bancada de IA terminal input — live, on every keystroke (`onChange`
   *  fires per-input on a controlled `<input>`, same as native `input`).
   *  Just records the typed text; `renderVals()` does the actual lookup
   *  (`matchSkill`) so there's one source of truth for "what's selected"
   *  shared with `pickSkill` above. */
  handleTerminalInput = (ev: ChangeEvent<HTMLInputElement>): void => {
    this.setState({ terminalQuery: ev.target.value, skillFrom: 'terminal' });
  };

  /** `Tab` inside the terminal input completes the typed text toward a
   *  matching skill (see `completeSkillQuery`) instead of doing its native
   *  job of moving focus to the next element — the same override every
   *  real shell/IDE makes for the same reason: completion is *the* point
   *  of pressing Tab here, not a form field a visitor is trying to escape.
   *  No other key is special-cased; a plain `Enter` just stays a no-op
   *  (there's no `<form>` around this input to submit). */
  handleTerminalKeyDown = (ev: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (ev.key !== 'Tab') return;
    const completion = completeSkillQuery(this.state.terminalQuery, this.state.lang);
    if (!completion) return;
    ev.preventDefault();
    this.setState({ terminalQuery: completion });
  };

  /** A click on a map node opens its project: the panel under the map
   *  shows it, and the address becomes its shareable link. */
  pickProject = (ev: ReactMouseEvent): void => {
    const id = closestFromTarget(ev, '[data-project]')?.getAttribute('data-project');
    if (!id || !PROJECTS.some((p) => p.id === id)) return;
    if (id !== this.state.project) this.setState({ project: id });
    try {
      history.replaceState(null, '', '#projeto-' + id);
    } catch {}
    this._showPanel(id, 'if-needed');
  };

  /** A project's node on the map, localized; `index` places it in the
   *  staggered entrance. */
  private projectNode(p: Project, lang: 'pt' | 'en', index: number): ProjectNodeView {
    return {
      id: p.id,
      order: p.order,
      kind: p.kind[lang],
      title: p.title,
      subtitle: p.subtitle[lang],
      stack: p.stack.slice(0, 4),
      expanded: p.id === this.state.project ? 'true' : 'false',
      style: projectStyle(p) + ';--i:' + index,
    };
  }

  /** The project map: the project in evidence as the hub, the others around it. */
  private projectMap(lang: 'pt' | 'en'): ProjectMapView {
    const hub = PROJECTS.find((p) => p.highlight) ?? PROJECTS[0];
    return {
      hub: this.projectNode(hub, lang, 0),
      nodes: PROJECTS.filter((p) => p !== hub).map((p, i) => this.projectNode(p, lang, i + 1)),
    };
  }

  /** Every project's detail panel, localized; `open` marks the one to show. */
  private projectPanels(lang: 'pt' | 'en'): ProjectPanelView[] {
    return PROJECTS.map((p) => {
      const stats = (p.stats ?? []).map((st) => ({ value: String(st.value), label: st.label[lang] }));
      return {
        id: p.id,
        order: p.order,
        kind: p.kind[lang],
        title: p.title,
        subtitle: p.subtitle[lang],
        style: projectStyle(p),
        coverAlt: p.coverAlt[lang],
        context: p.context[lang],
        did: p.did[lang],
        how: p.how.map((h) => h[lang]),
        learned: p.learned[lang],
        stack: p.stack,
        stats,
        hasStats: stats.length > 0,
        repoUrl: p.repoUrl ?? '',
        liveUrl: p.liveUrl ?? '',
        open: p.id === this.state.project ? 'true' : 'false',
      };
    });
  }

  /** Builds the Bancada de IA terminal's `$ help` command list: `SKILLS`
   *  regrouped by branch (dropping the root `core` entry — it isn't a
   *  command a visitor picks, it's the "André" center of the old canvas),
   *  each row styled by whether it's the currently-displayed skill
   *  (`selId`, resolved in `renderVals()` from either a click or a matching
   *  typed query — see there). A row is a plain button (`data-skill`), not
   *  a positioned canvas node — no `x`/`y`/`t` needed any more. */
  private terminalCommandGroups(lang: 'pt' | 'en', selId: string): TerminalCommandGroup[] {
    const order: Array<'ia' | 'web' | 'dados'> = ['ia', 'web', 'dados'];
    return order.map((id) => {
      const b = BRANCH[id];
      return {
        id,
        label: b.label[lang],
        color: b.color,
        commands: SKILLS.filter((s) => s.b === id).map((s) => {
          const active = s.id === selId;
          return {
            id: s.id,
            label: s.label[lang],
            color: b.color,
            active,
            style: 'display:flex;align-items:baseline;gap:10px;width:100%;text-align:left;padding:7px 10px;border-radius:3px;cursor:pointer;font-family:inherit;'
              + 'background:' + (active ? 'rgba(' + b.rgb + ',.08)' : 'transparent') + ';'
              + 'border:1px solid ' + (active ? 'rgba(' + b.rgb + ',.5)' : 'transparent') + ';'
              + 'transition:background .2s,border-color .2s;',
          };
        }),
      };
    });
  }

  override renderVals(): RenderVals {
    const lang = this.state.lang;
    // A typed terminal query that matches a skill wins over the last-clicked
    // node — cleared on click (see `pickSkill`) so the two inputs never
    // fight over which one is "current" for longer than a render.
    const typedMatch = matchSkill(this.state.terminalQuery, lang);
    const sel = typedMatch ?? SKILLS.find((s) => s.id === this.state.skill) ?? SKILLS[1] ?? SKILLS[0];
    const terminalNotFound = normalizeQuery(this.state.terminalQuery).length >= 2 && !typedMatch;

    // Load active translations
    const t: Record<string, string> = {};
    for (const [key, value] of Object.entries(TRANSLATIONS)) {
      t[key] = value[lang];
    }

    return {
      heroPixelSize: this.props.revealPixelSize ?? 28,
      terminalCommands: this.terminalCommandGroups(lang, sel.id),
      langCode: lang,
      skillNonce: this.state.skillNonce,
      sel: {
        id: sel.id,
        label: sel.label[lang],
        branchLabel: BRANCH[sel.b].label[lang],
        branchColor: BRANCH[sel.b].color,
        branchRgb: BRANCH[sel.b].rgb,
        desc: sel.desc[lang],
        levelPct: sel.lvl + '%',
        levelBar: asciiLevelBar(sel.lvl),
        levelLabel: sel.lvl >= 85
          ? (lang === 'pt' ? 'uso com frequência' : 'use often')
          : sel.lvl >= 74
            ? (lang === 'pt' ? 'uso em projetos' : 'used in projects')
            : (lang === 'pt' ? 'estudando' : 'learning'),
        tool: PEGBOARD[sel.id]?.tool?.[lang] ?? '',
        toolWhy: PEGBOARD[sel.id]?.why?.[lang] ?? '',
        usedIn: usedIn(sel.id),
        fromPanel: this.state.skillFrom === 'painel' && !typedMatch ? 'true' : 'false',
      },
      painelLabels: JSON.stringify(Object.fromEntries(Object.entries(PEGBOARD).map(([id, p]) => [id, p.tag[lang]]))),
      terminalNotFound,
      handleTerminalInput: this.handleTerminalInput,
      handleTerminalKeyDown: this.handleTerminalKeyDown,
      terminalQuery: this.state.terminalQuery,
      logoMarkHeader: logoMark(36, true, this.state.theme),
      logoMarkFooter: logoMark(26, false, this.state.theme),
      logoMarkStamp: logoMark(30, false, this.state.theme),
      projectMap: this.projectMap(lang),
      projectPanels: this.projectPanels(lang),
      selectOpen: this.state.project === 'select' ? 'true' : 'false',
      statsNote: (t['projectNumbersNote'] ?? '') + ' ' + STATS_COUNTED_ON[lang] + '.',
      revisao: {
        numero: String(REVISAO.numero).padStart(2, '0'),
        data: REVISAO.data[lang],
        iso: REVISAO.iso,
        href: REVISAO.changelog,
        label: (t['footerBlockRevLink'] ?? '').replace('{n}', String(REVISAO.numero)),
      },
      pranchetaLabels: JSON.stringify(pranchetaLabels(lang)),
      comandos: JSON.stringify(comandosView(lang, whatsAppLink(t['contactWhatsAppMessage'] ?? ''))),
      selectCase: selectCaseView(lang),
      pickProject: this.pickProject,
      pickSkill: this.pickSkill,
      heroChar: this.heroChar,
      avatar: this.avatar,
      chip1: this.chip1,
      chip2: this.chip2,
      chip3: this.chip3,
      railFill: this.railFill,
      railPct: this.railPct,
      headerName: this.headerName,
      // i18n and theme variables
      t,
      currentLangLabel: lang === 'pt' ? 'EN' : 'PT',
      currentThemeIcon: this.state.theme === 'default' ? '🌙' : '☀',
      toggleLang: this.toggleLang,
      toggleTheme: this.toggleTheme,
      toggleReading: this.toggleReading,
      readingOn: this.state.reading ? 'true' : 'false',
      readingDotStyle: 'width:6px;height:6px;border-radius:50%;flex:none;transition:background .25s,box-shadow .25s;' + (this.state.reading
        ? 'background:transparent;box-shadow:inset 0 0 0 1px var(--color-text-muted)'
        : 'background:var(--color-accent);box-shadow:0 0 8px var(--color-accent)'),
      // `t['key']` (not `t.key`): `t` is a plain `Record<string, string>` —
      // bracket access is what `noPropertyAccessFromIndexSignature` requires
      // for it, same as everywhere else this file reads through an index
      // signature.
      contactWaLink: whatsAppLink(t['contactWhatsAppMessage'] ?? ''),
    };
  }
}

// The DC runtime (`support.js`) executes this compiled script via
// `new Function("DCLogic","StreamableLogic","React", src + "...return
// Component...")` — it looks up the identifier `Component` in this script's
// own top-level scope after running it. `export` here exists only so the
// bundler (esbuild) can see this class is used and keep it instead of
// tree-shaking it away as dead code; the build script strips the resulting
// `export { Component }` line before injecting the bundle into the
// `.dc.html`'s `<script data-dc-script>` tag — see scripts/build.ts.
export { Component };
