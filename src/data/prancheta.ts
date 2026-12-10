import type { I18nString } from '../types/domain';

/**
 * The drawing sheet in "Sobre" (<prancheta-trajetoria>): the about text's
 * trajectory, engineering → software, as a technical drawing. The parts list
 * (BOM) is the trajectory itself, in the order of the about paragraphs; each
 * row has a numbered balloon on the drawing.
 */
export interface PranchetaRow {
  desc: I18nString;
  /** `base` = where it comes from, `now` = what it is today. */
  phase: 'base' | 'now';
}

export const PRANCHETA_ROWS: readonly PranchetaRow[] = [
  { desc: { pt: 'Projetos mecânicos, elétricos e civis', en: 'Mechanical, electrical and civil projects' }, phase: 'base' },
  { desc: { pt: 'PCP · corte e dobra', en: 'PCP · cutting and bending' }, phase: 'base' },
  { desc: { pt: 'Laudos e relatórios técnicos', en: 'Technical reports and assessments' }, phase: 'base' },
  { desc: { pt: 'Dev web · Salomão Santos', en: 'Web dev · Salomão Santos' }, phase: 'now' },
  { desc: { pt: 'IA aplicada', en: 'Applied AI' }, phase: 'now' },
];

export const PRANCHETA_TEXT = {
  head: { pt: ['ITEM', 'DESCRIÇÃO', 'FASE'], en: ['ITEM', 'DESCRIPTION', 'PHASE'] },
  base: { pt: 'base', en: 'base' },
  now: { pt: 'atual', en: 'current' },
  bom: { pt: 'LISTA DE MATERIAIS', en: 'BILL OF MATERIALS' },
  partA: { pt: 'PEÇA A · CORTE E DOBRA', en: 'PART A · CUT AND BEND' },
  partB: { pt: 'PEÇA B · SOFTWARE', en: 'PART B · SOFTWARE' },
  title: { pt: 'DA PRANCHETA AO CÓDIGO', en: 'FROM BLUEPRINT TO CODE' },
  drawn: { pt: 'DES. A. R. TERRA', en: 'DRAWN A. R. TERRA' },
  sheet: { pt: 'FOLHA 04', en: 'SHEET 04' },
  scale: { pt: 'ESC. 1:1', en: 'SCALE 1:1' },
} as const satisfies Record<string, { pt: unknown; en: unknown }>;

/** What the element receives (as JSON) for one language. */
export interface PranchetaLabels {
  rows: Array<{ desc: string; phase: string; now: boolean }>;
  head: readonly string[];
  bom: string;
  partA: string;
  partB: string;
  title: string;
  drawn: string;
  sheet: string;
  scale: string;
}

export function pranchetaLabels(lang: 'pt' | 'en'): PranchetaLabels {
  const t = PRANCHETA_TEXT;
  return {
    rows: PRANCHETA_ROWS.map((r) => ({ desc: r.desc[lang], phase: (r.phase === 'now' ? t.now : t.base)[lang], now: r.phase === 'now' })),
    head: t.head[lang],
    bom: t.bom[lang],
    partA: t.partA[lang],
    partB: t.partB[lang],
    title: t.title[lang],
    drawn: t.drawn[lang],
    sheet: t.sheet[lang],
    scale: t.scale[lang],
  };
}
