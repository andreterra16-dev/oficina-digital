import type { I18nString } from '../types/domain';

/** Every static UI string in the `.dc.html` template that isn't already
 *  data-driven (SKILLS/PROJECTS/the Select case carry their own `I18nString`
 *  fields): section labels, CTAs, panel labels, footer. Keyed by section so a
 *  reader can find "where does this text live on the page" from the key
 *  alone; every key here has a matching `{{ t.<key> }}` in the `.dc.html` (or
 *  a `t['key']` in component.ts), and vice versa.
 *
 *  Tone: a student's portfolio, not a sales page. First person, plain words,
 *  no superlatives, no "hire me" calls; the workshop metaphor stays in the
 *  look, and every title says what the section is. */
export const TRANSLATIONS: Record<string, I18nString> = {
  // header
  headerWordmark: { pt: 'oficina digital', en: 'digital workshop' },
  headerNavIa: { pt: '02 · IA', en: '02 · AI' },
  headerNavProject: { pt: '03 · Projetos', en: '03 · Projects' },
  headerNavAcabamento: { pt: '04 · Sobre', en: '04 · About' },
  headerCta: { pt: 'Contato', en: 'Contact' },
  headerLangToggle: { pt: 'Mudar idioma', en: 'Switch language' },
  headerThemeToggle: { pt: 'Alterar tema', en: 'Switch theme' },
  headerReadingToggle: { pt: '3D · modo leitura (liga e desliga a oficina em 3D)', en: '3D · reading mode (turns the 3D workshop on and off)' },
  railLabel: { pt: 'percurso', en: 'progress' },

  // boot sequence — decorative terminal intro, plays once per page load
  bootLine1: { pt: 'iniciando oficina_digital.sys', en: 'booting oficina_digital.sys' },
  bootLine2: { pt: 'carregando a bancada de ferramentas', en: 'loading the tool bench' },
  bootLine3: { pt: 'organizando os projetos', en: 'arranging the projects' },
  bootLine4: { pt: 'aplicando tema e idioma', en: 'applying theme & language' },
  bootReady: { pt: 'oficina aberta — bem-vindo(a).', en: 'workshop open — welcome.' },

  // hero section
  heroStage: { pt: 'Etapa 01 · planta', en: 'Stage 01 · blueprint' },
  heroStatus: { pt: 'oficina aberta', en: 'workshop open' },
  heroTitle1: { pt: 'Oficina ', en: 'Digital ' },
  heroTitle2: { pt: 'Digital', en: 'Workshop' },
  heroSubtitle: { pt: 'Desenvolvedor web e estudante de IA aplicada. Trabalho com React, Next.js, Node e dados, e aprendo construindo projetos reais.', en: 'Web developer and student of applied AI. I work with React, Next.js, Node and data, and I learn by building real projects.' },
  heroParagraph: { pt: 'Este é o meu portfólio, montado como uma oficina: começa na planta e termina nos projetos que já construí. Desça para acompanhar.', en: 'This is my portfolio, laid out as a workshop: it starts at the blueprint and ends with the projects I have built. Scroll down to follow along.' },
  heroCtaAssembly: { pt: 'Ver os projetos', en: 'See the projects' },
  heroCtaWorkbench: { pt: 'Ver as ferramentas de IA', en: 'See the AI tools' },
  heroStat1Label: { pt: 'Foco de estudo', en: 'Study focus' },
  heroStat1Val: { pt: 'IA aplicada', en: 'Applied AI' },
  heroStat2Label: { pt: 'Base', en: 'Background' },
  heroStat2Val: { pt: 'Análise de projetos e PCP', en: 'Project analysis & PCP' },
  heroStat3Label: { pt: 'Onde estou', en: 'Based in' },
  heroStat3Val: { pt: 'Campo Grande, MS', en: 'Campo Grande, MS · Brazil' },
  heroLiveLabel: { pt: 'bancada · ao vivo', en: 'workbench · live' },
  heroLiveBadge: { pt: 'modelando o problema', en: 'modeling the problem' },
  heroScrollHint: { pt: 'role para descer', en: 'scroll down' },

  // "corte e dobra" — the origin story, told over the 3D workshop sequence
  // (or as a plain four-step list without it; see #corte in the .dc.html)
  corteStage: { pt: 'Etapa 01.5 · origem', en: 'Stage 01.5 · origin' },
  corteTitle: { pt: 'Da chapa de aço ao software.', en: 'From sheet steel to software.' },
  corteStep0Label: { pt: '01 · Chão de fábrica', en: '01 · Factory floor' },
  corteStep0Title: { pt: 'Antes do código, o aço.', en: 'Before code, steel.' },
  corteStep0Text: { pt: 'Comecei no planejamento e controle de produção (PCP) de uma operação de corte e dobra de aço. Lá aprendi a planejar antes de produzir.', en: 'I started in production planning and control (PCP) for a steel cutting and bending operation. That is where I learned to plan before building.' },
  corteStep1Label: { pt: '02 · Corte', en: '02 · Cut' },
  corteStep1Title: { pt: 'Medir duas vezes, cortar uma.', en: 'Measure twice, cut once.' },
  corteStep1Text: { pt: 'Um corte errado na chapa vira sucata; no software, vira retrabalho. Por isso procuro entender o problema antes de escrever a primeira linha.', en: 'A wrong cut turns sheet metal into scrap; in software, it turns into rework. So I try to understand the problem before writing the first line.' },
  corteStep2Label: { pt: '03 · Dobra', en: '03 · Bend' },
  corteStep2Title: { pt: 'Cada dobra é uma decisão de projeto.', en: 'Every bend is a design decision.' },
  corteStep2Text: { pt: 'A ordem das dobras decide se a peça fecha. A ordem das decisões decide se o sistema aguenta crescer.', en: 'The order of the bends decides whether the part closes. The order of the decisions decides whether the system can grow.' },
  corteStep3Label: { pt: '04 · Montagem', en: '04 · Assembly' },
  corteStep3Title: { pt: 'A mesma lógica, agora em software.', en: 'The same logic, now in software.' },
  corteStep3Text: { pt: 'Da chapa à tela: o que eu estudo e construo hoje começa na bancada logo abaixo.', en: 'From sheet to screen: what I study and build today starts at the workbench right below.' },
  corteSkip: { pt: 'Pular para as ferramentas', en: 'Skip to the tools' },

  // AI tools ("bancada") section
  workbenchStage: { pt: 'Etapa 02 · ferramentas', en: 'Stage 02 · tools' },
  workbenchTitle1: { pt: 'Ferramentas de ', en: 'The ' },
  workbenchTitle2: { pt: 'IA', en: 'AI' },
  workbenchTitle3: { pt: ' que uso e estudo', en: ' tools I use and study' },
  workbenchParagraph: { pt: 'A IA é o centro dos meus estudos, apoiada no que já sei de web e dados. Clique numa ferramenta para ver uma ilustração em pixels e como eu a uso na prática.', en: 'AI is the center of my studies, supported by what I already know about web and data. Click a tool to see a pixel illustration and how I use it in practice.' },
  workbenchLegendIa: { pt: 'IA', en: 'AI' },
  workbenchAsideDomain: { pt: 'Áreas', en: 'Areas' },
  workbenchBranchDados: { pt: 'Dados & infra', en: 'Data & Infra' },
  workbenchCard1Title: { pt: 'Como eu aplico IA', en: 'How I apply AI' },
  workbenchCard1Desc: { pt: 'Automatizar trabalho manual repetitivo em operações de consultoria: ler documentos, gerar relatórios e organizar dados.', en: 'Automating repetitive manual work in consulting operations: reading documents, producing reports and organizing data.' },
  workbenchCard2Title: { pt: 'Como eu trabalho', en: 'How I work' },
  workbenchCard2Desc: { pt: 'Venho da engenharia, então começo entendendo o problema e só depois escrevo o prompt. Um laudo técnico e um pipeline de dados pedem o mesmo cuidado.', en: 'I come from engineering, so I start by understanding the problem and only then write the prompt. A technical report and a data pipeline call for the same care.' },
  workbenchCard3Title: { pt: 'Do início ao fim', en: 'From start to finish' },
  workbenchCard3Desc: { pt: 'Do protótipo ao deploy: interface em Next.js, API em Node, dados em PostgreSQL e Docker para rodar tudo do mesmo jeito em qualquer máquina.', en: 'From prototype to deploy: a Next.js interface, a Node API, PostgreSQL for data and Docker to run everything the same way on any machine.' },
  workbenchTerminalPlaceholder: { pt: 'ex.: react, docker…', en: 'e.g.: react, docker…' },
  contactExpediente: { pt: '18:00 · fim do expediente', en: '6 pm · end of shift' },
  workbenchPanelHint: { pt: 'o painel de ferramentas · clique numa ferramenta ou num comando do terminal', en: 'the tool panel · click a tool or a terminal command' },
  workbenchTerminalHint: { pt: 'digite o nome de uma ferramenta · [TAB] completa · [CLIQUE] também funciona', en: "type a tool's name · [TAB] completes · [CLICK] works too" },
  workbenchTerminalNotFound: { pt: 'termo não encontrado — tente outro ou clique numa ferramenta', en: 'term not found — try another, or click a tool' },
  workbenchTerminalFieldName: { pt: 'nome', en: 'name' },
  workbenchTerminalFieldMeaning: { pt: 'o que isso significa aqui', en: 'what this means here' },
  workbenchPixelCaption: { pt: 'ilustração em pixels · 24×24', en: 'pixel illustration · 24×24' },

  // projects (etapa 03): the map and the panels
  projectsStage: { pt: 'Etapa 03 · projetos', en: 'Stage 03 · projects' },
  projectsTitle: { pt: 'Projetos que construí', en: 'Projects I have built' },
  projectsParagraph: { pt: 'Seis projetos, feitos para dois clientes. O Salomão Select é o maior e o que mais me ensinou. Escolha um projeto no mapa para ler o contexto, o que eu fiz e o que aprendi.', en: 'Six projects, made for two clients. Salomão Select is the largest one and the one that taught me the most. Pick a project on the map to read the context, what I did and what I learned.' },
  projectsAsideLabel: { pt: 'No mapa', en: 'On the map' },
  projectsAsideValueLabel: { pt: 'projetos', en: 'projects' },
  mapCaption: { pt: 'mapa de projetos · por cliente', en: 'project map · by client' },
  mapHint: { pt: 'clique num projeto para abrir', en: 'click a project to open it' },
  projectLabel: { pt: 'Projeto', en: 'Project' },
  projectContext: { pt: 'Contexto', en: 'Context' },
  projectDid: { pt: 'O que eu fiz', en: 'What I did' },
  projectHow: { pt: 'Como funciona', en: 'How it works' },
  projectLearned: { pt: 'O que aprendi', en: 'What I learned' },
  projectStack: { pt: 'Tecnologias', en: 'Technologies' },
  projectNumbers: { pt: 'Números do repositório', en: 'Repository figures' },
  projectNumbersNote: { pt: 'Contados no repositório em', en: 'Counted in the repository on' },
  projectLive: { pt: 'Abrir o site', en: 'Open the site' },
  projectRepo: { pt: 'Ver o repositório', en: 'View the repository' },
  projectBack: { pt: 'Voltar ao mapa', en: 'Back to the map' },

  // how I version the projects (GitHub flow) — the animated flow renders its
  // own copy from src/data/github-flow.ts; only the chrome lives here.
  flowLabel: { pt: 'Como versiono os projetos', en: 'How I version the projects' },
  flowTitle: { pt: 'A IA ajuda a escrever o código, e eu reviso antes de ele chegar à main.', en: 'AI helps me write the code, and I review it before it reaches main.' },
  flowParagraph: { pt: 'Uso agentes de IA para escrever código, e as mudanças que eles propõem costumam ser grandes. Por isso o meu GitHub flow separa cada tarefa numa branch, roda verificações automáticas antes da minha revisão e mantém um histórico fácil de consultar. Dê play ou escolha um passo para ver os comandos.', en: 'I use AI agents to write code, and the changes they propose tend to be large. So my GitHub flow keeps each task on its own branch, runs automated checks before my review and keeps a history that is easy to search. Press play or pick a step to see the commands.' },
  flowAsideLabel: { pt: 'Do agente à main', en: 'From agent to main' },
  flowAsideValueLabel: { pt: 'passos', en: 'steps' },
  versionCareLabel: { pt: 'Versionamento com IA', en: 'Version control with AI' },
  versionCareTitle: { pt: 'Como eu reviso o que a IA escreve', en: 'How I review what AI writes' },
  versionLogTitle: { pt: 'histórico real deste repositório', en: 'real history of this repository' },
  versionCare1Title: { pt: 'Revisão por risco', en: 'Review by risk' },
  versionCare1Desc: { pt: 'Começo pelo git diff --stat. Autenticação, migrations, configuração e dependências novas eu leio linha a linha; o restante passa pelos testes e por uma leitura rápida.', en: 'I start with git diff --stat. Authentication, migrations, configuration and new dependencies get a line-by-line read; the rest goes through the tests and a quick read.' },
  versionCare2Title: { pt: 'A IA trabalha numa branch separada', en: 'AI works on a separate branch' },
  versionCare2Desc: { pt: 'Os agentes trabalham só em branch e worktree próprios. A main é protegida, o pre-commit bloqueia .env e chaves, e force push só existe como --force-with-lease numa branch própria.', en: 'Agents only work on their own branch and worktree. main is protected, the pre-commit hook blocks .env files and keys, and force push only exists as --force-with-lease on a branch of its own.' },
  versionCare3Title: { pt: 'Um histórico fácil de consultar', en: 'A history that is easy to search' },
  versionCare3Desc: { pt: 'Conventional Commits, squash e o trailer Co-Authored-By dizem o que mudou e quem escreveu. git log -S, blame -w -C e bisect ajudam a achar onde e por que algo mudou.', en: 'Conventional Commits, squash and the Co-Authored-By trailer say what changed and who wrote it. git log -S, blame -w -C and bisect help find where and why something changed.' },
  versionCare4Title: { pt: 'Verificar antes de revisar', en: 'Check before reviewing' },
  versionCare4Desc: { pt: 'npm run verify (typecheck estrito e build) e os testes rodam no hook e no CI; se algo falha, volta para o agente. Pacote novo só entra com o diff do lockfile revisado, porque o agente pode adicionar dependências sem avisar.', en: 'npm run verify (strict typecheck and build) and the tests run in the hook and in CI; if something fails, it goes back to the agent. A new package only gets in with its lockfile diff reviewed, because an agent can add dependencies without saying so.' },

  // "sobre" (about) section
  aboutStage: { pt: 'Etapa 04 · sobre', en: 'Stage 04 · about' },
  aboutLocation: { pt: 'Campo Grande, MS · 23 anos', en: 'Campo Grande, MS · 23 years old' },
  aboutTitle: { pt: 'Da prancheta de engenharia ao código', en: 'From the engineering drawing board to code' },
  aboutParagraph1: { pt: 'Minha base vem da engenharia: trabalhei com análise de projetos e PCP, planejando e controlando a produção numa operação industrial de corte e dobra, além de projetos mecânicos, elétricos e de construção civil. Era um trabalho de laudos e relatórios técnicos, que pedia precisão, leitura de dados e clareza para explicar resultados complexos.', en: 'My background is in engineering: I worked in project analysis and PCP (production planning and control) at an industrial cutting-and-bending operation, as well as on mechanical, electrical and civil construction projects. It was work built on technical reports, and it called for precision, reading data and explaining complex results clearly.' },
  aboutParagraph2: { pt: 'Hoje levo essa forma de pensar para o desenvolvimento web. Trabalho como desenvolvedor web na Salomão Santos Consultoria e Tecnologia, onde construo sites, automações, dashboards e ferramentas com JavaScript, Node.js, React e IA, partindo do problema real e não da ferramenta.', en: 'Today I bring that way of thinking to web development. I work as a web developer at Salomão Santos Consultoria e Tecnologia, where I build websites, automations, dashboards and tools with JavaScript, Node.js, React and AI, starting from the real problem rather than the tool.' },
  aboutParagraph3: { pt: 'Na prática, procuro entender o problema antes da solução: mapear o processo real, conferir a lógica com dados e só então escrever código. Sigo estudando, principalmente IA aplicada, e cada projeto desta página foi também uma forma de aprender.', en: 'In practice, I try to understand the problem before the solution: map the real process, check the logic against data, and only then write code. I keep studying, mostly applied AI, and every project on this page was also a way to learn.' },
  aboutStat1Value: { pt: 'Análise e PCP', en: 'Analysis & PCP' },
  aboutStat1Caption: { pt: 'planejamento e controle', en: 'planning and control' },
  aboutStat2Value: { pt: 'Avançado', en: 'Advanced' },
  aboutStat2Caption: { pt: 'inglês', en: 'English' },
  aboutStat3Value: { pt: 'Full stack', en: 'Full stack' },
  aboutStat3Caption: { pt: 'atuação', en: 'role' },

  // contact section & footer
  contactBadge: { pt: 'fim do percurso', en: 'end of the tour' },
  contactTitle: { pt: 'Vamos conversar?', en: 'Shall we talk?' },
  contactCtaWhatsApp: { pt: 'Conversar no WhatsApp', en: 'Chat on WhatsApp' },
  contactWhatsAppMessage: { pt: 'Olá, André! Vi o seu portfólio e gostaria de conversar.', en: 'Hello, André! I saw your portfolio and would like to talk.' },
  contactMetaLocation: { pt: 'Campo Grande, MS', en: 'Campo Grande, MS' },
  contactMetaRemote: { pt: 'Remoto ou híbrido', en: 'Remote or hybrid' },
  contactMetaEnglish: { pt: 'Inglês avançado', en: 'Advanced English' },
  contactFloatingCta: { pt: 'Fale comigo', en: 'Get in touch' },
  footerCopyright: { pt: '© 2026 André Ricco Terra', en: '© 2026 André Ricco Terra' },
  footerTagline: { pt: 'Oficina digital · desenvolvimento web e estudos em IA', en: 'Digital workshop · web development and AI studies' },
};
