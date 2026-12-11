// Domain types for the portfolio's data — the shapes behind SKILLS, LEVELS,
// PROJECTS and the Component's own state. Kept separate from the data
// modules so `src/logic/component.ts` can import just the types it needs.

/**
 * An array statically known to have at least one element — lets `arr[0]`
 * resolve to `T` instead of `T | undefined` even under
 * `noUncheckedIndexedAccess`, which arbitrary-index access into a plain
 * `readonly T[]` cannot. Used for `SKILLS` and `FLOW_STEPS`: both back a
 * "selected item" fallback chain (`… ?? LIST[0]`) that must always resolve
 * to a real item — content the site's own home page keeps non-empty by
 * construction, not something a reader-only visitor could ever make empty.
 */
export type NonEmptyArray<T> = readonly [T, ...T[]];

/** A string translated in both PT and EN. */
export interface I18nString {
  pt: string;
  en: string;
}

/** The three skill branches plus the root node ("André" himself). */
export type BranchId = 'ia' | 'web' | 'dados' | 'core';

export interface Branch {
  color: string;
  /** Same color as `color`, pre-split as an `"r,g,b"` string for `rgba(...)` template strings. */
  rgb: string;
  label: I18nString;
}

/** One entry ("command") in the Bancada de IA terminal's skill set. */
export interface Skill {
  id: string;
  label: I18nString;
  kind: I18nString;
  /** Which branch this command belongs to — drives its color via `BRANCH[b]`. */
  b: BranchId;
  /** Skill level, 0–100. */
  lvl: number;
  desc: I18nString;
}

/**
 * One `Skill` as listed in the terminal's `$ help` output — a plain,
 * clickable command-list row (see `<button data-skill>` in the `.dc.html`),
 * not a canvas node.
 */
export interface TerminalCommand {
  id: string;
  label: string;
  /** This command's branch color — carries the IA/Web/Dados legend color
   *  all the way into the command-id text, instead of flattening every
   *  row to the same accent color regardless of branch. */
  color: string;
  /** Highlighted when this is the currently-displayed skill (`sel.id`) —
   *  true whether it got there by a click or by a matching typed query. */
  active: boolean;
  /** Computed inline style for the row — branch-colored highlight when `active`. */
  style: string;
}

/**
 * One branch's worth of `TerminalCommand`s, grouped under a `# ramo …`
 * heading in the terminal's command list.
 */
export interface TerminalCommandGroup {
  id: BranchId;
  label: string;
  color: string;
  commands: readonly TerminalCommand[];
}

/** The currently-selected skill, flattened for the detail panel. */
export interface SelectionView {
  /** `Skill.id` — shown as the terminal's command echo (`$ skill <id>`). */
  id: string;
  label: string;
  branchLabel: string;
  /** This skill's branch color — same value driving its row in the command
   *  list, so the doc readout's branch line and level bar stay visually
   *  tied to the branch that's active, instead of every skill's output
   *  looking identical regardless of which branch it belongs to. */
  branchColor: string;
  /** Same color as `branchColor`, pre-split as an `"r,g,b"` string for `rgba(...)`. */
  branchRgb: string;
  desc: string;
  levelPct: string;
  /** The level, as a 10-block ASCII bar (`'████████░░'`) — terminal output
   *  doesn't render a CSS gradient div, it prints characters. */
  levelBar: string;
  /** Localized display label — no downstream logic branches on its literal
   *  value, so a plain `string` (rather than a closed PT/EN union) is the
   *  right type once it's resolved to the active language. */
  levelLabel: string;
  /** The tool that stands for this skill on the pegboard, and why ('' when
   *  it has none, like the core node). */
  tool: string;
  toolWhy: string;
  /** The projects on this page whose stack uses this skill, joined ('' when none). */
  usedIn: string;
  /** "true" right after a pick on the pegboard: the readout says where it came from. */
  fromPanel: 'true' | 'false';
}

/** A figure counted in the project's own repository (never estimated). */
export interface ProjectStat {
  value: number;
  label: I18nString;
}

/**
 * A project, as authored in `src/data/projects.ts`: one node on the project
 * map and one detail panel under it. Each project stands on its own (the map
 * groups by nothing but the project in evidence); the panel is a short case:
 * the context, what I did, how it works, what I learned.
 */
export interface Project {
  id: string;
  /** Display order, "01".."06": the map's reading order. */
  order: string;
  /** What kind of project it is ("Site institucional", "Ferramenta web"…):
   *  the node's and the panel's kicker. */
  kind: I18nString;
  /** The project in evidence on the map (Salomão Select): the hub every other
   *  node connects to, and the one open when the page loads. */
  highlight?: boolean;
  /** Accent color (hex), and the same color as `"r,g,b"` for `rgba(...)`. */
  color: string;
  colorRgb: string;
  title: string;
  /** One line: what it is. */
  subtitle: I18nString;
  /** Screenshot of the live site (assets/), on the map and in the panel. */
  cover: string;
  /** What the cover shows (its accessible name). */
  coverAlt: I18nString;
  /** For whom, and which problem. */
  context: I18nString;
  /** What I built. */
  did: I18nString;
  /** How it works, in three or four points. */
  how: NonEmptyArray<I18nString>;
  /** What the project taught me. */
  learned: I18nString;
  stack: readonly string[];
  /** Counted in the repository (see `STATS_COUNTED_ON`). */
  stats?: NonEmptyArray<ProjectStat>;
  /** Omitted when the code is private. */
  repoUrl?: string;
  liveUrl?: string;
}

/** A project node on the map, localized, with its computed state. */
export interface ProjectNodeView {
  id: string;
  order: string;
  kind: string;
  title: string;
  subtitle: string;
  /** The first technologies of the stack, for the hub's chips. */
  stack: readonly string[];
  /** `aria-expanded` of the node's button. */
  expanded: 'true' | 'false';
  /** Inline custom properties: the project's color, its position on the map
   *  (`--i`, for the staggered entrance) and its cover (`--cover`, painted
   *  only once the visitor gets near the section). */
  style: string;
}

/** The project map: the project in evidence and the ones around it. */
export interface ProjectMapView {
  hub: ProjectNodeView;
  nodes: ProjectNodeView[];
}

/** A project's detail panel, localized. Every panel is in the page (text a
 *  search engine reads, and what a visitor without JavaScript sees); only the
 *  open one shows. */
export interface ProjectPanelView {
  id: string;
  order: string;
  kind: string;
  title: string;
  subtitle: string;
  /** The project's color and its cover (`--cover`). */
  style: string;
  coverAlt: string;
  context: string;
  did: string;
  how: string[];
  learned: string;
  stack: readonly string[];
  stats: Array<{ value: string; label: string }>;
  hasStats: boolean;
  repoUrl: string;
  liveUrl: string;
  /** `data-open`: "true" for the open panel. */
  open: 'true' | 'false';
}

/** `Component`'s local state. */
export interface ComponentState {
  /** Selected skill node id in the "Bancada de IA" tree. */
  skill: string;
  /** Live text typed into the Bancada de IA terminal input — takes priority
   *  over `skill` for the detail panel while it matches a skill (see
   *  `matchSkill` in component.ts), so a visitor can either click a node or
   *  type its name/id. */
  terminalQuery: string;
  /** Bumped on every skill click, even a repeat of the current one, so the
   *  pixel illustration (`<pixel-sprite nonce>`) replays its assembly instead
   *  of staying put when the same word is clicked twice. */
  skillNonce: number;
  /** Where the last pick came from: a tool on the 3D pegboard, or the
   *  terminal itself (a command clicked or typed). */
  skillFrom: 'painel' | 'terminal';
  /** The project open on the map (`Project.id`). */
  project: string;
  /** Selected language. */
  lang: 'pt' | 'en';
  /** Selected theme. */
  theme: 'default' | 'alternate';
  /** Reading mode: the 3D workshop (and smooth scroll) switched off. Mirrored
   *  to `<html data-reading>`, which <oficina-scene> watches. */
  reading: boolean;
}

/** `Component`'s props — the DC editor schema declared in the `.dc.html`'s `data-props` attribute. */
export interface ComponentProps {
  revealPixelSize?: number;
}
