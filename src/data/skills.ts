import type { I18nString, NonEmptyArray, Skill } from '../types/domain';

/**
 * The Bancada de IA terminal's command set (etapa 02) — one entry per
 * "piece" of the stack, listed under its branch in the terminal's `$ help`
 * output and looked up by `matchSkill()`/`completeSkillQuery()` in
 * component.ts when a visitor types instead of clicking.
 */
export const SKILLS: NonEmptyArray<Skill> = [
  { id: 'core', label: { pt: 'André', en: 'André' }, kind: { pt: 'núcleo', en: 'core' }, b: 'core', lvl: 100, desc: { pt: 'Base de engenharia aplicada a software: modelar o problema, medir e comunicar o resultado.', en: 'Engineering base applied to software: modeling the problem, measuring and communicating the result.' } },

  { id: 'ia', label: { pt: 'Engenharia de IA', en: 'AI Engineering' }, kind: { pt: 'ramo', en: 'branch' }, b: 'ia', lvl: 85, desc: { pt: 'Meu principal foco de estudo: construir sistemas em torno de modelos de linguagem, cuidando de contexto, ferramentas, avaliação e custo.', en: 'My main study focus: building systems around language models, taking care of context, tools, evaluation and cost.' } },
  { id: 'llm', label: { pt: 'LLM & APIs', en: 'LLMs & APIs' }, kind: { pt: 'peça', en: 'piece' }, b: 'ia', lvl: 85, desc: { pt: 'Conectar modelos de linguagem (como o GPT) aos sistemas: integração via API, respostas em streaming, function calling e controle de tokens e de custo por requisição.', en: 'Connecting language models (like GPT) to systems: API integration, streaming responses, function calling, and token and cost control per request.' } },
  { id: 'rag', label: { pt: 'RAG & Embeddings', en: 'RAG & Embeddings' }, kind: { pt: 'peça', en: 'piece' }, b: 'ia', lvl: 78, desc: { pt: 'Fazer a IA responder com base nos documentos do cliente: indexação, chunking, busca vetorial e montagem de contexto.', en: "Making AI answer from the client's own documents: indexing, chunking, vector search, and context assembly." } },
  { id: 'agent', label: { pt: 'Agentes & Tools', en: 'Agents & Tools' }, kind: { pt: 'peça', en: 'piece' }, b: 'ia', lvl: 74, desc: { pt: 'IA que executa tarefas usando ferramentas: lê arquivos, consulta o banco e chama sistemas internos.', en: 'AI that carries out tasks with tools: reading files, querying the database, and calling internal systems.' } },
  { id: 'auto', label: { pt: 'Automação com IA', en: 'AI Automation' }, kind: { pt: 'peça', en: 'piece' }, b: 'ia', lvl: 80, desc: { pt: 'Fluxos que removem trabalho manual repetitivo: triagem, extração de dados de documentos e geração de relatórios.', en: 'Workflows removing repetitive manual tasks: screening, document data extraction, and report generation.' } },
  { id: 'eval', label: { pt: 'Avaliação & Prompt', en: 'Evaluation & Prompt' }, kind: { pt: 'peça', en: 'piece' }, b: 'ia', lvl: 70, desc: { pt: 'Testar o prompt como se testa código: critérios de aceite, testes de regressão e comparação entre modelos antes de ir para produção.', en: 'Testing prompts the way code is tested: acceptance criteria, regression tests, and model comparison before production.' } },

  { id: 'web', label: { pt: 'Desenvolvimento web', en: 'Web Development' }, kind: { pt: 'ramo', en: 'branch' }, b: 'web', lvl: 90, desc: { pt: 'Interfaces de produto do zero ao deploy, com foco em performance e clareza de uso.', en: 'Product interfaces from scratch to deployment, focused on performance and clarity of use.' } },
  { id: 'react', label: { pt: 'React', en: 'React' }, kind: { pt: 'peça', en: 'piece' }, b: 'web', lvl: 90, desc: { pt: 'Biblioteca para montar interfaces com componentes: estado, hooks e padrões de UI reutilizáveis em produtos reais.', en: 'A library for building interfaces from components: state, hooks, and reusable UI patterns in real products.' } },
  { id: 'next', label: { pt: 'Next.js', en: 'Next.js' }, kind: { pt: 'peça', en: 'piece' }, b: 'web', lvl: 88, desc: { pt: 'Framework sobre o React para sites e aplicações: App Router, renderização no servidor, rotas de API e SEO.', en: 'A framework on top of React for websites and applications: App Router, server-side rendering, API routes, and SEO.' } },
  { id: 'node', label: { pt: 'Node.js', en: 'Node.js' }, kind: { pt: 'peça', en: 'piece' }, b: 'web', lvl: 82, desc: { pt: 'JavaScript no servidor: APIs, integrações e serviços de backend, a camada que conecta interface, dados e modelos.', en: 'JavaScript on the server: APIs, integrations, and backend services, the layer connecting interface, data, and models.' } },
  { id: 'ts', label: { pt: 'JavaScript & TS', en: 'JavaScript & TS' }, kind: { pt: 'peça', en: 'piece' }, b: 'web', lvl: 88, desc: { pt: 'JavaScript com tipos, a linguagem base do dia a dia. A tipagem reduz erros no time e nos contratos de API.', en: 'JavaScript with types, my everyday base language. Typing reduces errors across a team and in API contracts.' } },
  { id: 'ux', label: { pt: 'UI de produto', en: 'Product UI' }, kind: { pt: 'peça', en: 'piece' }, b: 'web', lvl: 72, desc: { pt: 'Layout, hierarquia visual e microinterações em telas de produto.', en: 'Layout, visual hierarchy, and micro-interactions in product screens.' } },

  { id: 'dados', label: { pt: 'Dados & infra', en: 'Data & Infra' }, kind: { pt: 'ramo', en: 'branch' }, b: 'dados', lvl: 76, desc: { pt: 'Da modelagem do banco à entrega em container.', en: 'From database modeling to container delivery.' } },
  { id: 'sql', label: { pt: 'SQL', en: 'SQL' }, kind: { pt: 'peça', en: 'piece' }, b: 'dados', lvl: 80, desc: { pt: 'A linguagem para consultar bancos de dados: consultas analíticas, joins e agregações para responder perguntas de negócio.', en: 'The language for querying databases: analytical queries, joins, and aggregations to answer business questions.' } },
  { id: 'pg', label: { pt: 'PostgreSQL', en: 'PostgreSQL' }, kind: { pt: 'peça', en: 'piece' }, b: 'dados', lvl: 78, desc: { pt: 'O banco de dados principal dos projetos: modelagem relacional, índices e funções.', en: 'The main database of the projects: relational modeling, indexes, and functions.' } },
  { id: 'docker', label: { pt: 'Docker', en: 'Docker' }, kind: { pt: 'peça', en: 'piece' }, b: 'dados', lvl: 74, desc: { pt: 'Empacota o projeto com tudo de que ele precisa para rodar igual em qualquer máquina, do banco ao serviço de IA.', en: 'Packages a project with everything it needs to run the same on any machine, from the database to the AI service.' } },
  { id: 'dash', label: { pt: 'Dashboards', en: 'Dashboards' }, kind: { pt: 'peça', en: 'piece' }, b: 'dados', lvl: 76, desc: { pt: 'Painéis que resumem dados brutos para uma leitura rápida, como os relatórios técnicos da engenharia.', en: 'Dashboards that sum up raw data for a quick read, like the technical reports from engineering.' } },
];

/** Plain text, the same in both languages. */
const same = (t: string): I18nString => ({ pt: t, en: t });

/** The 3D pegboard (<painel-ferramentas>) and the terminal, tied together:
 *  `tag` is the name on the tool's tag (eight letters at most, or it prints
 *  smaller) (or on a branch's tape), `tool` the
 *  physical tool that stands for the skill (modelled in
 *  scripts/blender/ferramentas.py) and `why` the reason, in a few words. The
 *  terminal shows `tool` and `why`, so a visitor who clicked a tool reads what
 *  it stands for. */
export const PEGBOARD: Readonly<Record<string, { tag: I18nString; tool?: I18nString; why?: I18nString }>> = {
  ia: { tag: { pt: '# IA', en: '# AI' }, tool: { pt: 'a faixa # IA', en: 'the # AI strip' }, why: { pt: 'agrupa as ferramentas de IA', en: 'groups the AI tools' } },
  llm: { tag: same('LLM'), tool: { pt: 'a furadeira', en: 'the cordless drill' }, why: { pt: 'faz a força: é o motor do ramo de IA', en: 'does the heavy work: the motor of the AI branch' } },
  rag: { tag: same('RAG'), tool: { pt: 'a lupa', en: 'the magnifying glass' }, why: { pt: 'buscar nos documentos é inspecionar', en: 'searching documents is inspection' } },
  agent: { tag: { pt: 'Agentes', en: 'Agents' }, tool: { pt: 'a chave inglesa', en: 'the adjustable wrench' }, why: { pt: 'se ajusta a cada tarefa', en: 'adjusts to each task' } },
  auto: { tag: { pt: 'Automação', en: 'Automation' }, tool: { pt: 'a catraca', en: 'the ratchet' }, why: { pt: 'repete o movimento sozinha', en: 'repeats the motion by itself' } },
  eval: { tag: { pt: 'Avaliação', en: 'Evals' }, tool: { pt: 'o paquímetro', en: 'the caliper' }, why: { pt: 'mede se a resposta atende ao critério', en: 'measures whether the answer meets the criteria' } },
  web: { tag: same('# Web'), tool: { pt: 'a faixa # Web', en: 'the # Web strip' }, why: { pt: 'agrupa as ferramentas de web', en: 'groups the web tools' } },
  react: { tag: same('React'), tool: { pt: 'o jogo de soquetes', en: 'the socket set' }, why: { pt: 'peças pequenas e reutilizáveis', en: 'small, reusable pieces' } },
  next: { tag: same('Next.js'), tool: { pt: 'o esquadro', en: "the carpenter's square" }, why: { pt: 'dá a estrutura do site', en: 'gives the site its structure' } },
  node: { tag: same('Node.js'), tool: { pt: 'a chave estrela', en: 'the ring wrench' }, why: { pt: 'aperta as integrações', en: 'tightens the integrations' } },
  ts: { tag: same('TS · JS'), tool: { pt: 'o nível', en: 'the spirit level' }, why: { pt: 'os tipos mantêm o código no prumo', en: 'types keep the code level' } },
  ux: { tag: same('UI'), tool: { pt: 'o pincel', en: 'the paint brush' }, why: { pt: 'é o acabamento', en: 'it is the finish' } },
  dados: { tag: { pt: '# Dados & infra', en: '# Data & infra' }, tool: { pt: 'a faixa # Dados', en: 'the # Data strip' }, why: { pt: 'agrupa as ferramentas de dados', en: 'groups the data tools' } },
  sql: { tag: same('SQL'), tool: { pt: 'o alicate', en: 'the pliers' }, why: { pt: 'faz as junções (os joins)', en: 'makes the joins' } },
  pg: { tag: same('Postgres'), tool: { pt: 'o martelo', en: 'the hammer' }, why: { pt: 'a ferramenta de todo dia', en: 'the everyday workhorse' } },
  docker: { tag: same('Docker'), tool: { pt: 'o contêiner', en: 'the shipping container' }, why: { pt: 'leva o projeto inteiro de uma máquina para outra', en: 'carries the whole project from one machine to another' } },
  dash: { tag: { pt: 'Painéis', en: 'Dashboards' }, tool: { pt: 'o manômetro', en: 'the pressure gauge' }, why: { pt: 'um mostrador de leitura rápida', en: 'a dial you read at a glance' } },
};

/** Which entries of a project's stack (src/data/projects.ts) count as using a
 *  skill: the terminal's "where I use it" line lists those projects. Skills
 *  missing here have no such line (no stack names them). */
export const STACK_MATCH: Readonly<Record<string, RegExp>> = {
  llm: /OpenAI|GPT|Claude|LLM/,
  react: /^React \d/,
  next: /^Next\.js/,
  node: /^Node|Functions$/,
  ts: /TypeScript/,
  sql: /PostgreSQL|SQL/,
  pg: /PostgreSQL/,
};
