import type { I18nString } from '../types/domain';

/**
 * "O caso por dentro" of Salomão Select (#select-caso, below the flagship
 * panels): where AI is used and where it was left out on purpose, how the
 * best-candidates screening reads the whole pool, five architecture decisions
 * and the Kanban's move rule.
 *
 * Everything here comes from the project's own documentation (its ADRs,
 * cited by number) and was checked against them on 2026-12-10. Nothing here
 * names a client, a real job or a real candidate, and nothing describes an
 * open risk; the Kanban's people are made up. Keep it that way: this section
 * is public, the project is a client's.
 */

export interface CaseFlowItem {
  /** `ia`: AI does it. `sem`: left out of AI on purpose. */
  kind: 'ia' | 'sem';
  text: I18nString;
  why: I18nString;
  /** ADR numbers, as shown ("0039 · 0073"). */
  adr: string;
}

export interface CaseFlowStep {
  name: I18nString;
  items: readonly CaseFlowItem[];
}

/** The product's flow, left to right, with AI marked in and out. */
export const CASE_FLOW: readonly CaseFlowStep[] = [
  {
    name: { pt: 'Cadastro', en: 'Sign-up' },
    items: [
      {
        kind: 'ia',
        text: { pt: 'Leitura do currículo', en: 'Résumé reading' },
        why: {
          pt: 'A IA devolve as datas como o documento as escreve; quem converte é o código, e ela não pode inventar uma data a partir de uma duração.',
          en: 'The AI returns dates as the document writes them; the code converts them, and the AI may not invent a date from a duration.',
        },
        adr: '0080',
      },
      {
        kind: 'sem',
        text: { pt: 'Vídeo-pitch', en: 'Video pitch' },
        why: {
          pt: 'Transcrição e análise por IA eram imprecisas e geravam bugs: a nota de comunicação é dada por uma pessoa, e nenhum vídeo vai para a IA.',
          en: 'AI transcription and analysis were inaccurate and caused bugs: a person rates communication, and no video is sent to the AI.',
        },
        adr: '0008',
      },
    ],
  },
  {
    name: { pt: 'Jornada', en: 'Journey' },
    items: [
      {
        kind: 'sem',
        text: { pt: 'Smart Tags', en: 'Smart Tags' },
        why: {
          pt: 'Atribuídas por uma pessoa ou por regra fixa sobre uma resposta do formulário, nunca pela IA, e nunca por cima do que a recrutadora calibrou.',
          en: 'Assigned by a person or by a fixed rule on a form answer, never by the AI, and never over what the recruiter calibrated.',
        },
        adr: '0015',
      },
      {
        kind: 'sem',
        text: { pt: 'Nota da prova de projeto', en: 'Project test score' },
        why: {
          pt: 'Uma regra pura no servidor, a mesma na vaga, na API e na jornada.',
          en: 'A pure rule on the server, the same for the job, the API and the journey.',
        },
        adr: '0064',
      },
    ],
  },
  {
    name: { pt: 'Triagem', en: 'Screening' },
    items: [
      {
        kind: 'ia',
        text: { pt: 'Melhores candidatos da vaga', en: 'Best candidates for a job' },
        why: {
          pt: 'Vetores ordenam, um modelo barato lê todos e o gpt-4.1 confirma só quem passa: veja a linha de triagem abaixo.',
          en: 'Vectors order, a cheap model reads everyone and gpt-4.1 confirms only who gets through: see the screening line below.',
        },
        adr: '0039 · 0073',
      },
      {
        kind: 'sem',
        text: { pt: 'Compatibilidade com a vaga', en: 'Job fit' },
        why: {
          pt: 'Uma conta só, sobre as Smart Tags e o inglês mínimo, de 0 a 100%, explicada requisito a requisito.',
          en: 'A single formula over Smart Tags and minimum English, 0 to 100%, explained requirement by requirement.',
        },
        adr: '0030',
      },
    ],
  },
  {
    name: { pt: 'Perfil', en: 'Profile' },
    items: [
      {
        kind: 'sem',
        text: { pt: 'Vagas compatíveis', en: 'Matching jobs' },
        why: {
          pt: 'A análise por IA foi retirada de propósito: o bloco ficou com a compatibilidade por tags, e cada perfil aberto deixou de custar uma chamada ao gpt-4.1.',
          en: 'The AI analysis was removed on purpose: the block kept tag-based fit, and opening a profile no longer costs a gpt-4.1 call.',
        },
        adr: '0040',
      },
      {
        kind: 'sem',
        text: { pt: 'Resumo da Jornada', en: 'Journey summary' },
        why: {
          pt: 'Indicadores separados, sem nota única: somar escalas diferentes esconderia o que falta.',
          en: 'Separate indicators, no single score: adding different scales would hide what is missing.',
        },
        adr: '0097',
      },
    ],
  },
  {
    name: { pt: 'Vaga', en: 'Job' },
    items: [
      {
        kind: 'ia',
        text: { pt: 'Tradução da vaga (PT, EN, ES)', en: 'Job translation (PT, EN, ES)' },
        why: {
          pt: 'A IA faz o rascunho e a recrutadora valida. Se o original muda, a tradução sai da tela do candidato e aparece como "Desatualizada".',
          en: 'The AI drafts, the recruiter validates. If the original changes, the translation leaves the candidate’s screen and shows as "Outdated".',
        },
        adr: '0023',
      },
    ],
  },
];

/** Rules that hold wherever AI is used. */
export const CASE_RULES: readonly { title: I18nString; text: I18nString; adr: string }[] = [
  {
    title: { pt: 'Sem evidência, não atende', en: 'No evidence, not met' },
    text: {
      pt: 'Um requisito sem trecho do currículo que o comprove conta como não atendido, mesmo que a IA diga o contrário. A regra está no servidor, não no prompt.',
      en: 'A requirement with no résumé excerpt proving it counts as not met, even if the AI says otherwise. The rule lives on the server, not in the prompt.',
    },
    adr: '0049',
  },
  {
    title: { pt: 'A IA não sabe quem é a pessoa', en: 'The AI doesn’t know who the person is' },
    text: {
      pt: 'Nunca recebe nome, e-mail nem telefone: o id basta. Textos de entrada são tratados como dados, não como instruções.',
      en: 'It never gets a name, email or phone number: the id is enough. Input texts are treated as data, not instructions.',
    },
    adr: '0049',
  },
  {
    title: { pt: 'Consentimento antes da leitura', en: 'Consent before reading' },
    text: {
      pt: 'A autorização da leitura automática é pedida antes de o currículo subir.',
      en: 'Permission for automatic reading is asked before the résumé is uploaded.',
    },
    adr: '0066',
  },
  {
    title: { pt: 'Pagar uma vez', en: 'Pay once' },
    text: {
      pt: 'Cada leitura guarda o hash do que leu: "Atualizar" relê só quem é novo ou mudou.',
      en: 'Each reading stores a hash of what it read: "Update" re-reads only who is new or changed.',
    },
    adr: '0039',
  },
];

/** The best-candidates screening, station by station (also the 3D line's labels). */
export const CASE_TRIAGE: readonly { station: I18nString; text: I18nString }[] = [
  {
    station: { pt: 'Vetores · 512 d', en: 'Vectors · 512 d' },
    text: {
      pt: 'O text-embedding-3-small ordena o banco inteiro pela semelhança com a vaga. Cada currículo vira um vetor uma vez só, refeito quando o texto muda; o cosseno é calculado em JS, sem pgvector, porque a escala do banco não pede mais.',
      en: 'text-embedding-3-small orders the whole pool by similarity to the job. Each résumé becomes a vector once, redone only when its text changes; cosine runs in JS, no pgvector, because the pool’s scale doesn’t need it.',
    },
  },
  {
    station: { pt: 'gpt-4.1-mini lê todos', en: 'gpt-4.1-mini reads all' },
    text: {
      pt: 'Cerca de cinco vezes mais barato, lê todo o escopo, com o currículo inteiro. Quem tira 50 ou mais segue: uma régua folgada, para não cortar um bom candidato.',
      en: 'About five times cheaper, it reads the whole scope, full résumés. Anyone scoring 50 or more moves on: a loose bar, so no good candidate is cut.',
    },
  },
  {
    station: { pt: 'gpt-4.1 confirma', en: 'gpt-4.1 confirms' },
    text: {
      pt: 'Lê só quem passou, dá a nota final e escreve o motivo e o ponto de atenção.',
      en: 'Reads only those who got through, gives the final score and writes the reason and the caveat.',
    },
  },
  {
    station: { pt: 'Lista · nota > 55', en: 'List · score > 55' },
    text: {
      pt: 'Um corte numa constante só, usada pela tela e pelo servidor, com régua explícita: 90+ atende com folga, 70 a 89 atende ao essencial, 56 a 69 atende com lacunas.',
      en: 'One cut-off in a single constant, used by the screen and the server, with an explicit scale: 90+ meets it comfortably, 70–89 meets the essentials, 56–69 meets them with gaps.',
    },
  },
];

export const CASE_TRIAGE_NOTE: I18nString = {
  pt: 'A primeira versão mandava ao gpt-4.1 só uma fila de 150, escolhida pelos vetores. Na prática, bons candidatos ficavam além dela, e a leitura passou a cobrir o banco inteiro com o modelo barato. Custo estimado: cerca de 20% do de ler todos com o gpt-4.1, mais a fatia de quem passa. É uma estimativa por preços de tabela, e o ADR diz isso.',
  en: 'The first version sent gpt-4.1 only a queue of 150 picked by the vectors. In practice good candidates sat past it, so the cheap model now reads the whole pool. Estimated cost: about 20% of reading everyone with gpt-4.1, plus the share that gets through. It is an estimate from list prices, and the ADR says so.',
};

export interface CaseDecision {
  adr: string;
  title: I18nString;
  context: I18nString;
  decision: I18nString;
  result: I18nString;
}

/** Five decisions, as technical drawing sheets. */
export const CASE_DECISIONS: readonly CaseDecision[] = [
  {
    adr: '0073',
    title: { pt: 'A nota virou o único critério', en: 'The score became the only criterion' },
    context: {
      pt: 'A IA dava dois veredictos: indicar ou não ("na dúvida, não") e uma nota. Numa vaga, dos 150 currículos lidos, 2 foram indicados, embora uns 10 tivessem a experiência pedida.',
      en: 'The AI gave two verdicts: recommend or not ("when in doubt, no") and a score. On one job, of 150 résumés read, 2 were recommended, though about 10 had the required experience.',
    },
    decision: {
      pt: 'Só a nota, de 0 a 100, decide. Entra quem passa de 55, um corte numa constante usada pela tela e pelo servidor, com régua explícita. Ferramenta equivalente conta; faltar a marca exata, sozinho, não elimina.',
      en: 'Only the 0–100 score decides. Anyone above 55 is in: one cut-off in a constant used by screen and server, with an explicit scale. An equivalent tool counts; missing the exact brand alone doesn’t eliminate.',
    },
    result: {
      pt: 'Listas que zeravam voltaram a ter candidatos, e o corte se ajusta num lugar só.',
      en: 'Lists that came out empty have candidates again, and the cut-off is tuned in one place.',
    },
  },
  {
    adr: '0080',
    title: { pt: 'Medir antes de corrigir', en: 'Measure before fixing' },
    context: {
      pt: 'Um currículo de 8 páginas travava a inscrição, e a suspeita era o PDF. A medição mostrou outra coisa: o arquivo tinha 90 KB e o texto saía em 147 ms. O gargalo era a saída: 42 s para a IA reescrever o currículo em Markdown.',
      en: 'An 8-page résumé blocked sign-up, and the PDF was the suspect. Measuring showed otherwise: 90 KB, text extracted in 147 ms. The bottleneck was output: 42 s for the AI to rewrite the résumé as Markdown.',
    },
    decision: {
      pt: 'Duas chamadas: o perfil, síncrono, no gpt-4.1; o Markdown depois da resposta, num modelo menor. Um orçamento de tempo que cabe nos 60 s da rota, e timeout que não se repete.',
      en: 'Two calls: the profile, synchronous, on gpt-4.1; the Markdown after the response, on a smaller model. A time budget that fits the route’s 60 s, and timeouts that aren’t retried.',
    },
    result: {
      pt: 'O candidato recebe a revisão em segundos, ou o formulário manual, e nunca fica preso num erro genérico.',
      en: 'The candidate gets the review in seconds, or the manual form, and is never stuck on a generic error.',
    },
  },
  {
    adr: '0057 · 0063',
    title: { pt: 'Migração em duas fases', en: 'A two-phase migration' },
    context: {
      pt: 'A etapa e a jornada viviam no cadastro do candidato e eram lidas em uns 30 serviços, mais de 30 telas e rotas e uns 75 testes. Trocar tudo de uma vez seria arriscado.',
      en: 'Stage and journey lived on the candidate record and were read by about 30 services, over 30 screens and routes and about 75 tests. Switching all at once was too risky.',
    },
    decision: {
      pt: 'Primeiro uma tabela espelho, depois as leituras na tabela nova (ainda reversível), gatilhos e um conferidor. As colunas antigas só saíram depois de o conferidor dar 0 divergências em produção.',
      en: 'First a mirror table, then reads moved to it (still reversible), triggers and a checker. The old columns went only after the checker reported 0 mismatches in production.',
    },
    result: {
      pt: 'Nenhum dado perdido, e cada passo podia ser desfeito até o último.',
      en: 'No data lost, and every step could be undone until the last one.',
    },
  },
  {
    adr: '0076',
    title: { pt: 'Auditoria de exposição', en: 'An exposure audit' },
    context: {
      pt: 'A documentação dizia que toda tabela tinha RLS, mas nenhuma migration fazia isso. 18 rotas devolviam ao navegador a mensagem crua do erro do banco, e o tempo do login revelava quais e-mails tinham conta.',
      en: 'The docs said every table had RLS, but no migration did it. 18 routes sent the raw database error to the browser, and login timing revealed which emails had accounts.',
    },
    decision: {
      pt: 'RLS e REVOKE por migration, com um verificador. Um único caminho para mensagem de erro chegar ao navegador. O login compara contra um hash isca quando o e-mail não existe.',
      en: 'RLS and REVOKE by migration, with a checker. A single path for error messages to reach the browser. Login compares against a decoy hash when the email doesn’t exist.',
    },
    result: {
      pt: 'Uma tabela nova já nasce fechada, e o verificador roda depois de cada deploy.',
      en: 'A new table is born closed, and the checker runs after every deploy.',
    },
  },
  {
    adr: '0040',
    title: { pt: 'IA retirada de propósito', en: 'AI removed on purpose' },
    context: {
      pt: 'Abrir o perfil de um candidato chamava a IA para sugerir vagas compatíveis, e a equipe não usava a sugestão.',
      en: 'Opening a candidate’s profile called the AI to suggest matching jobs, and the team didn’t use the suggestion.',
    },
    decision: {
      pt: 'A análise saiu inteira (rota, serviço, prompt e tabela). O bloco ficou, com a compatibilidade por tags.',
      en: 'The analysis went entirely (route, service, prompt and table). The block stayed, with tag-based fit.',
    },
    result: {
      pt: 'Uma chamada ao gpt-4.1 a menos a cada perfil aberto, e um dado a menos para manter.',
      en: 'One gpt-4.1 call fewer per profile opened, and one less dataset to maintain.',
    },
  },
];

// ---------------------------------------------------------------- Kanban

export type KanbanColumn = 'banco' | 'triagem' | 'entrevista' | 'pre' | 'selecao' | 'aprovado';
export type KanbanAction =
  | 'CLEAR_JOURNEY' | 'RETURN_TO_TRIAGE' | 'SCHEDULE_INTERVIEW' | 'LINK_TO_JOB'
  | 'APPROVE' | 'RETURN_APPROVED' | 'PRE_SELECT' | 'LEAVE_PRE_SELECTION';
export type KanbanReason =
  | 'same' | 'preNoApprove' | 'preAfterSelection' | 'selectionHolds' | 'noJourney'
  | 'approvedViaBank' | 'triageByRules' | 'interviewFromTriage' | 'interviewNotInJourney'
  | 'approvedPastSelection' | 'approveFromSelection' | 'noPendingDecision';

/** A made-up candidate card. */
export interface KanbanCard {
  id: string;
  name: string;
  /** Has a selected journey (a job they're working towards). */
  journey: boolean;
  /** That journey includes the quick interview. */
  interview: boolean;
  /** The column the rules put the card in, ignoring the Pré-Seleção mark. */
  base: 'banco' | 'triagem' | 'entrevista';
  pre: boolean;
  selected: boolean;
  /** Company decisions pending on the selection. */
  pending: number;
  approved: boolean;
}

export const KANBAN_COLUMNS: readonly KanbanColumn[] = ['banco', 'triagem', 'entrevista', 'pre', 'selecao', 'aprovado'];

export const KANBAN_CARDS: readonly KanbanCard[] = [
  { id: 'c1', name: 'Ana · dados', journey: true, interview: false, base: 'banco', pre: false, selected: false, pending: 0, approved: false },
  { id: 'c2', name: 'Bruno · backend', journey: false, interview: false, base: 'banco', pre: false, selected: false, pending: 0, approved: false },
  { id: 'c3', name: 'Carla · produto', journey: true, interview: true, base: 'triagem', pre: false, selected: false, pending: 0, approved: false },
  { id: 'c4', name: 'Davi · QA', journey: true, interview: false, base: 'triagem', pre: false, selected: false, pending: 0, approved: false },
  { id: 'c5', name: 'Elisa · devops', journey: true, interview: true, base: 'entrevista', pre: false, selected: false, pending: 0, approved: false },
  { id: 'c6', name: 'Fábio · design', journey: true, interview: false, base: 'triagem', pre: true, selected: false, pending: 0, approved: false },
  { id: 'c7', name: 'Gabi · front-end', journey: true, interview: false, base: 'triagem', pre: false, selected: true, pending: 1, approved: false },
  { id: 'c8', name: 'Heitor · IA', journey: true, interview: false, base: 'triagem', pre: false, selected: true, pending: 0, approved: true },
];

/** Where the rules put a card: the column is computed, never stored. */
export function kanbanColumn(c: KanbanCard): KanbanColumn {
  if (c.approved) return 'aprovado';
  if (c.selected) return 'selecao';
  if (c.pre) return 'pre';
  return c.base;
}

export type KanbanPlan = { ok: true; action: KanbanAction } | { ok: false; reason: KanbanReason };

/**
 * Which action a drop asks for, or why the column refuses the card: a
 * simplified, made-up-data version of the product's pure move rule (ADR 0041,
 * with the Pré-Seleção of ADR 0096).
 */
export function planKanbanMove(c: KanbanCard, to: KanbanColumn): KanbanPlan {
  const from = kanbanColumn(c);
  const yes = (action: KanbanAction): KanbanPlan => ({ ok: true, action });
  const no = (reason: KanbanReason): KanbanPlan => ({ ok: false, reason });
  if (from === to) return no('same');
  if (from === 'pre') {
    if (to === 'selecao') return yes('LINK_TO_JOB');
    if (to === 'aprovado') return no('preNoApprove');
    return yes('LEAVE_PRE_SELECTION');
  }
  switch (to) {
    case 'pre':
      return from === 'selecao' || from === 'aprovado' ? no('preAfterSelection') : yes('PRE_SELECT');
    case 'banco':
      if (from === 'aprovado') return yes('RETURN_APPROVED');
      if (from === 'selecao') return no('selectionHolds');
      return c.journey ? yes('CLEAR_JOURNEY') : no('noJourney');
    case 'triagem':
      if (from === 'entrevista' || from === 'selecao') return yes('RETURN_TO_TRIAGE');
      return no(from === 'aprovado' ? 'approvedViaBank' : 'triageByRules');
    case 'entrevista':
      if (from !== 'triagem') return no('interviewFromTriage');
      return c.interview ? yes('SCHEDULE_INTERVIEW') : no('interviewNotInJourney');
    case 'selecao':
      return from === 'aprovado' ? no('approvedPastSelection') : yes('LINK_TO_JOB');
    case 'aprovado':
      if (from !== 'selecao') return no('approveFromSelection');
      return c.pending === 1 ? yes('APPROVE') : no('noPendingDecision');
  }
}

/** What an action does to the card (what the server would record). */
export function applyKanbanAction(c: KanbanCard, a: KanbanAction): KanbanCard {
  switch (a) {
    case 'CLEAR_JOURNEY': return { ...c, journey: false, interview: false, base: 'banco', pre: false };
    case 'RETURN_TO_TRIAGE': return { ...c, base: 'triagem', selected: false, pending: 0 };
    case 'SCHEDULE_INTERVIEW': return { ...c, base: 'entrevista' };
    case 'LINK_TO_JOB': return { ...c, selected: true, pending: 1, pre: false };
    case 'APPROVE': return { ...c, approved: true, pending: 0 };
    case 'RETURN_APPROVED': return { ...c, approved: false, selected: false, journey: false, interview: false, base: 'banco', pre: false };
    case 'PRE_SELECT': return { ...c, pre: true };
    case 'LEAVE_PRE_SELECTION': return { ...c, pre: false };
  }
}

const KANBAN_TEXT = {
  columns: {
    banco: { pt: 'Banco', en: 'Pool' },
    triagem: { pt: 'Triagem', en: 'Screening' },
    entrevista: { pt: 'Entrevista', en: 'Interview' },
    pre: { pt: 'Pré-Seleção', en: 'Shortlist' },
    selecao: { pt: 'Seleção', en: 'Selection' },
    aprovado: { pt: 'Aprovado', en: 'Approved' },
  },
  actions: {
    CLEAR_JOURNEY: { pt: 'Desvincula a jornada: a pessoa volta ao Banco, sem apagar nada.', en: 'Unlinks the journey: the person goes back to the pool, nothing deleted.' },
    RETURN_TO_TRIAGE: { pt: '"Devolver à Triagem": recusa os vínculos ativos e os Dossiês pendentes.', en: '"Back to screening": declines active links and pending dossiers.' },
    SCHEDULE_INTERVIEW: { pt: 'Marca a Entrevista Rápida (no produto, pede data e hora).', en: 'Books the quick interview (the product asks for date and time).' },
    LINK_TO_JOB: { pt: 'Vincula a uma vaga aberta, escolhida na hora; o Dossiê vem depois.', en: 'Links to an open job, picked on the spot; the dossier comes later.' },
    APPROVE: { pt: 'Registra a aprovação da empresa no ciclo da seleção.', en: 'Records the company’s approval on the selection cycle.' },
    RETURN_APPROVED: { pt: 'Fecha o ciclo da aprovação e devolve a pessoa ao Banco.', en: 'Closes the approval cycle and returns the person to the pool.' },
    PRE_SELECT: { pt: 'Só marca o card: não abre ciclo, não manda e-mail, não mexe na jornada.', en: 'Only marks the card: no cycle, no email, journey untouched.' },
    LEAVE_PRE_SELECTION: { pt: 'Tira a marca: o card volta para a coluna em que as regras o colocam.', en: 'Removes the mark: the card returns to the column the rules give it.' },
  },
  reasons: {
    same: { pt: 'O card já está nesta coluna.', en: 'The card is already in this column.' },
    preNoApprove: { pt: 'Só quem está na Seleção pode ser aprovado pela empresa.', en: 'Only someone in Selection can be approved by the company.' },
    preAfterSelection: { pt: 'A Pré-Seleção vem antes da Seleção: quem já foi selecionado não volta para ela.', en: 'The shortlist comes before Selection: someone already selected doesn’t go back to it.' },
    selectionHolds: { pt: 'Quem está na Seleção tem vínculo com uma vaga. Devolva à Triagem antes.', en: 'Someone in Selection is linked to a job. Send them back to screening first.' },
    noJourney: { pt: 'Já está sem jornada: não há o que desvincular.', en: 'Already without a journey: nothing to unlink.' },
    approvedViaBank: { pt: 'Aprovado volta pelo Banco, que encerra o ciclo da aprovação.', en: 'An approved person returns via the pool, which closes the approval cycle.' },
    triageByRules: { pt: 'A Triagem é de quem concluiu a jornada: a pessoa chega sozinha ao cumprir o que a vaga pede.', en: 'Screening is for those who finished the journey: people get there on their own by completing it.' },
    interviewFromTriage: { pt: 'Só quem está na Triagem pode ter a Entrevista marcada.', en: 'Only someone in screening can have the interview booked.' },
    interviewNotInJourney: { pt: 'A jornada da vaga dessa pessoa não inclui a Entrevista Rápida.', en: 'This person’s job journey doesn’t include the quick interview.' },
    approvedPastSelection: { pt: 'Aprovado pela empresa já passou da Seleção.', en: 'Approved by the company: already past Selection.' },
    approveFromSelection: { pt: 'Só quem está na Seleção pode ser aprovado pela empresa.', en: 'Only someone in Selection can be approved by the company.' },
    noPendingDecision: { pt: 'Não há decisão pendente nesta seleção.', en: 'There is no pending decision on this selection.' },
  },
  ui: {
    hint: {
      pt: 'Arraste um card, ou toque nele e depois numa coluna (no teclado: Enter no card, setas para escolher a coluna, Enter para mover).',
      en: 'Drag a card, or tap it and then a column (keyboard: Enter on a card, arrows to pick the column, Enter to move).',
    },
    picked: { pt: 'Escolha a coluna para', en: 'Pick the column for' },
    confirming: { pt: 'servidor confirmando…', en: 'server confirming…' },
    moved: { pt: 'Movido', en: 'Moved' },
    refused: { pt: 'Recusado', en: 'Refused' },
    stayed: { pt: 'O card fica onde estava.', en: 'The card stays where it was.' },
    reset: { pt: 'Recomeçar', en: 'Reset' },
    cancel: { pt: 'Cancelar', en: 'Cancel' },
    moveTo: { pt: 'Mover para', en: 'Move to' },
    board: { pt: 'Kanban de demonstração, com dados fictícios', en: 'Demo Kanban, made-up data' },
    noJourney: { pt: 'sem jornada', en: 'no journey' },
    interview: { pt: 'jornada com entrevista', en: 'journey with interview' },
    pending: { pt: 'decisão pendente', en: 'decision pending' },
  },
} as const;

export interface KanbanLabels {
  columns: Record<KanbanColumn, string>;
  actions: Record<KanbanAction, string>;
  reasons: Record<KanbanReason, string>;
  ui: Record<keyof typeof KANBAN_TEXT.ui, string>;
}

const pick = <K extends string>(o: Record<K, I18nString>, lang: 'pt' | 'en'): Record<K, string> =>
  Object.fromEntries(Object.entries<I18nString>(o).map(([k, v]) => [k, v[lang]])) as Record<K, string>;

export function kanbanLabels(lang: 'pt' | 'en'): KanbanLabels {
  return {
    columns: pick(KANBAN_TEXT.columns, lang),
    actions: pick(KANBAN_TEXT.actions, lang),
    reasons: pick(KANBAN_TEXT.reasons, lang),
    ui: pick(KANBAN_TEXT.ui, lang),
  };
}

// ---------------------------------------------------------------- page copy

export const CASE_TEXT = {
  label: { pt: 'Salomão Select · o caso por dentro', en: 'Salomão Select · inside the case' },
  title: {
    pt: 'Onde a IA entra, como a triagem lê o banco inteiro, cinco decisões e o Kanban',
    en: 'Where AI comes in, how screening reads the whole pool, five decisions and the Kanban',
  },
  open: { pt: 'Abrir o caso', en: 'Open the case' },
  close: { pt: 'Fechar o caso', en: 'Close the case' },
  flowLabel: { pt: '01 · Onde a IA entra, e onde não entra', en: '01 · Where AI comes in, and where it doesn’t' },
  flowDesc: {
    pt: 'Saber onde não usar IA pesa tanto quanto usá-la. Cada ponto cita a decisão (ADR) que o explica.',
    en: 'Knowing where not to use AI matters as much as using it. Each point cites the decision (ADR) behind it.',
  },
  badgeAi: { pt: 'IA', en: 'AI' },
  badgeNo: { pt: 'sem IA, de propósito', en: 'no AI, on purpose' },
  rulesLabel: { pt: 'Regras que valem onde a IA entra', en: 'Rules wherever AI comes in' },
  triageLabel: { pt: '02 · A linha de triagem', en: '02 · The screening line' },
  triageDesc: {
    pt: 'Ler o banco inteiro com o modelo mais forte é caro e lento. A triagem separa as funções: os vetores ordenam, o modelo barato lê todos e o forte só confirma.',
    en: 'Reading the whole pool with the strongest model is slow and expensive. Screening splits the work: vectors order, the cheap model reads everyone, the strong one only confirms.',
  },
  triageHint: {
    pt: 'cada folha é um currículo · as que não passam saem da esteira',
    en: 'each sheet is a résumé · the ones that don’t pass leave the belt',
  },
  decisionsLabel: { pt: '03 · Cinco decisões', en: '03 · Five decisions' },
  decisionsDesc: {
    pt: 'Em formato de folha técnica: contexto, decisão e consequência, como nos ADRs do projeto.',
    en: 'As technical sheets: context, decision and consequence, as in the project’s ADRs.',
  },
  context: { pt: 'Contexto', en: 'Context' },
  decision: { pt: 'Decisão', en: 'Decision' },
  result: { pt: 'Consequência', en: 'Consequence' },
  kanbanLabel: { pt: '04 · O Kanban', en: '04 · The Kanban' },
  kanbanDesc: {
    pt: 'A coluna de um candidato não é gravada: é calculada pelas regras. Arrastar um card pede a ação que leva até a coluna, e o servidor repete a regra antes de executar.',
    en: 'A candidate’s column isn’t stored: the rules compute it. Dragging a card asks for the action that leads to that column, and the server re-checks the rule before running it.',
  },
  footnote: {
    pt: 'Tudo aqui vem da documentação do projeto. Os cards e os nomes do Kanban são fictícios; a regra é a do produto, simplificada.',
    en: 'Everything here comes from the project’s documentation. The Kanban’s cards and names are made up; the rule is the product’s, simplified.',
  },
} satisfies Record<string, I18nString>;

// ---------------------------------------------------------------- view

export interface SelectCaseView {
  label: string; title: string; open: string; close: string;
  flowLabel: string; flowDesc: string; rulesLabel: string;
  triageLabel: string; triageDesc: string; triageHint: string; triageNote: string;
  decisionsLabel: string; decisionsDesc: string;
  context: string; decision: string; result: string;
  kanbanLabel: string; kanbanDesc: string; footnote: string;
  flow: readonly { name: string; items: readonly { kind: 'ia' | 'sem'; badge: string; text: string; why: string; adr: string }[] }[];
  rules: readonly { title: string; text: string; adr: string }[];
  triage: readonly { n: string; station: string; text: string }[];
  decisions: readonly { adr: string; title: string; context: string; decision: string; result: string; sheet: string }[];
  /** Station names as JSON, for <triagem-linha labels>. */
  triageStations: string;
  /** Kanban labels as JSON, for <select-kanban labels>. */
  kanban: string;
}

/** Everything the template needs, in one language. */
export function selectCaseView(lang: 'pt' | 'en'): SelectCaseView {
  const t = pick(CASE_TEXT, lang);
  const total = CASE_DECISIONS.length;
  return {
    ...t,
    triageNote: CASE_TRIAGE_NOTE[lang],
    flow: CASE_FLOW.map((s) => ({
      name: s.name[lang],
      items: s.items.map((it) => ({ kind: it.kind, badge: it.kind === 'ia' ? t.badgeAi : t.badgeNo, text: it.text[lang], why: it.why[lang], adr: it.adr })),
    })),
    rules: CASE_RULES.map((r) => ({ title: r.title[lang], text: r.text[lang], adr: r.adr })),
    triage: CASE_TRIAGE.map((s, i) => ({ n: String(i + 1).padStart(2, '0'), station: s.station[lang], text: s.text[lang] })),
    decisions: CASE_DECISIONS.map((d, i) => ({
      adr: d.adr, title: d.title[lang], context: d.context[lang], decision: d.decision[lang], result: d.result[lang],
      sheet: `${lang === 'pt' ? 'folha' : 'sheet'} ${i + 1}/${total}`,
    })),
    triageStations: JSON.stringify(CASE_TRIAGE.map((s) => s.station[lang])),
    kanban: JSON.stringify(kanbanLabels(lang)),
  };
}
