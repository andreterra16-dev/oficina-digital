import type { I18nString } from '../types/domain';
import { PEGBOARD, SKILLS } from './skills';
import { PROJECTS } from './projects';

/** What a command does, read by <terminal-comandos>:
 *   `#id`        scroll to a section of the page
 *   `#projeto-x` open a project on the map (the page's shareable link)
 *   `skill:id`   select a tool in the AI Workbench terminal
 *   `acao:x`     `tema`, `idioma` or `leitura` (the header's buttons)
 *   `url:…`      open a link in a new tab */
export type ComandoAlvo = `#${string}` | `skill:${string}` | `acao:${'tema' | 'idioma' | 'leitura'}` | `url:${string}`;

export interface ComandoView {
  nome: string;
  desc: string;
  alvo: ComandoAlvo;
  /** Extra words it is found by (ids, stack, the other language's name). */
  chaves: string;
}

export interface ComandoGrupoView {
  nome: string;
  itens: ComandoView[];
}

/** The command terminal's labels and commands, in one language, as handed to
 *  <terminal-comandos labels> (JSON). */
export interface ComandosView {
  titulo: string;
  placeholder: string;
  vazio: string;
  ajuda: string;
  teclas: string;
  fechar: string;
  grupos: ComandoGrupoView[];
}

interface Comando {
  nome: I18nString;
  desc: I18nString;
  alvo: ComandoAlvo;
  chaves?: string;
}

/** The page's sections, in order. */
const SECOES: readonly Comando[] = [
  { nome: { pt: 'inicio', en: 'home' }, desc: { pt: 'o topo da página', en: 'the top of the page' }, alvo: '#topo', chaves: 'topo top inicio home' },
  { nome: { pt: 'planta', en: 'blueprint' }, desc: { pt: 'de onde vim: da chapa de aço ao software', en: 'where I come from: from sheet steel to software' }, alvo: '#corte', chaves: 'origem origin corte cut' },
  { nome: { pt: 'ferramentas', en: 'tools' }, desc: { pt: 'o painel e o terminal das ferramentas do dia a dia', en: 'the pegboard and terminal of my everyday tools' }, alvo: '#ia', chaves: 'ia ai painel pegboard bancada workbench' },
  { nome: { pt: 'projetos', en: 'projects' }, desc: { pt: 'o mapa dos projetos', en: 'the project map' }, alvo: '#projetos', chaves: 'mapa map' },
  { nome: { pt: 'versionamento', en: 'versioning' }, desc: { pt: 'como versiono e reviso o código', en: 'how I version and review code' }, alvo: '#versionamento', chaves: 'git github flow review revisao' },
  { nome: { pt: 'sobre', en: 'about' }, desc: { pt: 'a prancheta: estudo e trajetória', en: 'the drawing board: studies and path' }, alvo: '#sobre', chaves: 'prancheta about' },
  { nome: { pt: 'ficha', en: 'spec' }, desc: { pt: 'por dentro deste site', en: 'inside this site' }, alvo: '#por-dentro', chaves: 'stack testes tests docs ficha tecnica' },
  { nome: { pt: 'contato', en: 'contact' }, desc: { pt: 'fale comigo', en: 'get in touch' }, alvo: '#contato', chaves: 'contact contato' },
];

const ACOES: readonly Comando[] = [
  { nome: { pt: 'tema', en: 'theme' }, desc: { pt: 'troca as cores da página', en: 'switches the page colors' }, alvo: 'acao:tema', chaves: 'tema theme cor color' },
  { nome: { pt: 'idioma', en: 'language' }, desc: { pt: 'switch to English', en: 'mudar para português' }, alvo: 'acao:idioma', chaves: 'idioma language english portugues lang' },
  { nome: { pt: '3d', en: '3d' }, desc: { pt: 'liga e desliga a oficina em 3D (modo leitura)', en: 'turns the 3D workshop on and off (reading mode)' }, alvo: 'acao:leitura', chaves: 'leitura reading 3d' },
];

/** The site's own repository (public): the code behind the spec sheet. */
export const REPO_URL = 'https://github.com/andreterra16-dev/oficina-digital';
/** The same profile the contact section links to. */
export const LINKEDIN_URL = 'https://www.linkedin.com/in/andr%C3%A9-ricco-1674b8283/';

const t = (pt: string, en: string): I18nString => ({ pt, en });

/** The command terminal, in one language. `whatsapp` is the page's WhatsApp
 *  link, which carries the active language's message. */
export function comandosView(lang: 'pt' | 'en', whatsapp: string): ComandosView {
  const item = (c: Comando): ComandoView => ({ nome: c.nome[lang], desc: c.desc[lang], alvo: c.alvo, chaves: (c.chaves ?? '') + ' ' + c.nome.pt + ' ' + c.nome.en });
  return {
    titulo: t('terminal de comandos', 'command terminal')[lang],
    placeholder: t('digite um comando ou help', 'type a command or help')[lang],
    vazio: t('comando não encontrado: {q}. Digite help para ver todos.', 'command not found: {q}. Type help to see them all.')[lang],
    ajuda: t('Comandos para navegar e ajustar a página.', 'Commands to move around and adjust the page.')[lang],
    teclas: t('↑↓ escolher · ↵ executar · esc fechar', '↑↓ choose · ↵ run · esc close')[lang],
    fechar: t('Fechar o terminal de comandos', 'Close the command terminal')[lang],
    grupos: [
      { nome: t('ir para', 'go to')[lang], itens: SECOES.map(item) },
      {
        nome: t('projetos', 'projects')[lang],
        itens: PROJECTS.map((p) => ({ nome: p.title, desc: p.subtitle[lang], alvo: `#projeto-${p.id}` as const, chaves: p.id + ' ' + p.stack.join(' ') })),
      },
      {
        nome: t('ferramentas', 'tools')[lang],
        itens: SKILLS.filter((s) => s.b !== 'core').map((s) => ({
          nome: s.label[lang],
          desc: PEGBOARD[s.id]?.tool ? t('no painel: ', 'on the board: ')[lang] + PEGBOARD[s.id]!.tool![lang] : t('ver no terminal da bancada', 'see it in the workbench terminal')[lang],
          alvo: `skill:${s.id}` as const,
          chaves: s.id + ' ' + s.label.pt + ' ' + s.label.en + ' ' + (PEGBOARD[s.id]?.tag[lang] ?? ''),
        })),
      },
      { nome: t('ajustes', 'settings')[lang], itens: ACOES.map(item) },
      {
        nome: t('links', 'links')[lang],
        itens: [
          { nome: 'whatsapp', desc: t('conversar no WhatsApp', 'chat on WhatsApp')[lang], alvo: `url:${whatsapp}`, chaves: 'whatsapp contato contact zap' },
          { nome: 'linkedin', desc: t('meu perfil no LinkedIn', 'my LinkedIn profile')[lang], alvo: `url:${LINKEDIN_URL}`, chaves: 'linkedin perfil profile' },
          { nome: t('codigo', 'code')[lang], desc: t('o código deste site no GitHub', 'this site’s code on GitHub')[lang], alvo: `url:${REPO_URL}`, chaves: 'codigo code github repo source fonte' },
        ],
      },
    ],
  };
}
