import type { NonEmptyArray, Project, ProjectGroup } from '../types/domain';

/**
 * The projects on the map (etapa 03). Content comes from the real repositories
 * (github.com/andreterra-lgtm) and the live sites; nothing here is estimated.
 * Written as a student's notes: for whom, what I did, how it works, what I
 * learned. No sales claims, no superlatives.
 *
 * Confidentiality (Salomão Select): no real job titles, client commercial
 * strategy, residual security risks, LGPD legal texts or real-candidate
 * screenshots. The cover is the public landing page.
 */

/** The map's frames, one per client, in reading order. */
export const PROJECT_GROUPS: NonEmptyArray<ProjectGroup> = [
  {
    id: 'ss',
    label: { pt: 'Salomão Santos Consultoria', en: 'Salomão Santos Consultoria' },
    note: { pt: 'consultoria onde trabalho como desenvolvedor web', en: 'the consultancy where I work as a web developer' },
  },
  {
    id: 'frutos',
    label: { pt: 'Frutos de Goiás', en: 'Frutos de Goiás' },
    note: { pt: 'rede de sorvetes e picolés artesanais', en: 'a chain of artisanal ice creams and popsicles' },
  },
];

/** When the repository figures (`Project.stats`) were counted. Re-run the
 *  counts before changing a number:
 *   Select (BANCO-DE-TALENTOS): `model`/`enum` blocks in prisma/schema.prisma,
 *     prisma/migrations/*, src/app/api/**\/route.ts, docs/adr/NNNN-*, test
 *     files (*.test.ts(x) + e2e *.spec.ts), `git rev-list --count HEAD`.
 *   Portal (LP-SALOM-O-SANTOS): git tags `vAAAA.MM.N`, folders under
 *     src/pages, *.test.* / *.spec.* files, `git rev-list --count HEAD`. */
export const STATS_COUNTED_ON = { pt: '10/12/2026', en: '2026-12-10' } as const;

export const PROJECTS: NonEmptyArray<Project> = [
  {
    id: 'select', order: '01', group: 'ss', highlight: true,
    color: '#6AA0C1', colorRgb: '106,160,193',
    title: 'Salomão Select',
    subtitle: { pt: 'Sistema de recrutamento internacional com etapas revisadas por pessoas', en: 'An international recruitment system with stages reviewed by people' },
    cover: './assets/cover-select.webp',
    coverAlt: { pt: 'Página inicial do Salomão Select: o nome, "Hunting & Recruitment" e o botão Iniciar candidatura', en: 'Salomão Select home page: the name, "Hunting & Recruitment" and the Start application button' },
    context: {
      pt: 'A Salomão Select conecta profissionais brasileiros a empresas de fora do país. Quando um processo recebe muitos candidatos, a qualidade costuma cair, então a proposta era um recrutamento com curadoria: entre uma etapa e outra, uma pessoa revisa e decide quem segue.',
      en: 'Salomão Select connects Brazilian professionals with companies abroad. When a process gets many candidates, quality tends to drop, so the idea was curated recruitment: between one stage and the next, a person reviews and decides who moves on.',
    },
    did: {
      pt: 'Desenvolvi o sistema do banco de dados às telas: o cadastro feito pelo próprio candidato e o feito pelo recrutador, o funil de sete fases (captação, avaliação, entrevista, banco de talentos, matching, dossiê e contratação), o matching por Smart Tags com pesos e a Carta de Indicação bilíngue redigida com ajuda de IA.',
      en: 'I built the system from the database to the screens: sign-up by the candidates themselves and by the recruiter, the seven-phase funnel (sourcing, evaluation, interview, talent pool, matching, dossier and hiring), matching by weighted Smart Tags, and the bilingual referral letter drafted with the help of AI.',
    },
    how: [
      { pt: 'Duas portas de entrada e um funil só: o autocadastro e o cadastro pelo recrutador passam pelas mesmas revisões humanas.', en: 'Two ways in and a single funnel: self sign-up and recruiter sign-up go through the same human reviews.' },
      { pt: 'A IA lê o currículo e redige a carta. O vídeo de apresentação é avaliado só por pessoas, e quem decide se o candidato avança é uma pessoa.', en: 'AI reads the résumé and drafts the letter. The video pitch is rated by people only, and a person decides whether a candidate moves forward.' },
      { pt: 'Cinco camadas com tipos checados de ponta a ponta: tela, sessão, validação (Zod), serviço e banco (Prisma).', en: 'Five layers with types checked end to end: screen, session, validation (Zod), service and database (Prisma).' },
      { pt: 'Privacidade (LGPD) e segurança desde o começo: trilha de auditoria e Row-Level Security no PostgreSQL.', en: 'Privacy (LGPD) and security from the start: an audit trail and Row-Level Security in PostgreSQL.' },
    ],
    learned: {
      pt: 'Aprendi a tratar observabilidade como parte da arquitetura. Cada rota de API devolve um identificador rastreável (correlationId), e cada falha de IA ou de banco tem uma classificação própria (limite de uso, tempo esgotado, resposta fora do formato) para virar uma mensagem útil em vez de um erro genérico. Mantive também um "mapa de logs", um documento que organiza as falhas por família e cresce junto com o projeto.',
      en: 'I learned to treat observability as part of the architecture. Every API route returns a traceable identifier (correlationId), and every AI or database failure has its own classification (rate limit, timeout, malformed response) so it becomes a useful message instead of a generic error. I also kept a "log map", a document that groups failures by family and grows with the project.',
    },
    stack: ['Next.js 16', 'React 19', 'TypeScript', 'PostgreSQL + Prisma', 'OpenAI GPT-4.1 · 4.1-mini · 4o-mini'],
    stats: [
      { value: 58, label: { pt: 'modelos de dados', en: 'data models' } },
      { value: 124, label: { pt: 'migrações', en: 'migrations' } },
      { value: 120, label: { pt: 'rotas de API', en: 'API routes' } },
      { value: 103, label: { pt: 'decisões de arquitetura (ADRs)', en: 'architecture decisions (ADRs)' } },
      { value: 346, label: { pt: 'arquivos de teste, com e2e', en: 'test files, incl. e2e' } },
      { value: 841, label: { pt: 'commits', en: 'commits' } },
    ],
    repoUrl: 'https://github.com/andreterra-lgtm/BANCO-DE-TALENTOS',
    liveUrl: 'https://select.salomaosantosconsultec.com.br/',
  },
  {
    id: 'lp', order: '02', group: 'ss',
    color: '#D3A056', colorRgb: '211,160,86',
    title: 'Portal Salomão Santos',
    subtitle: { pt: 'Site institucional de uma consultoria nacional', en: 'The website of a national consultancy' },
    cover: './assets/screenshot-lp.webp',
    coverAlt: { pt: 'Página inicial do portal da Salomão Santos', en: 'Home page of the Salomão Santos portal' },
    context: {
      pt: 'A Salomão Santos atende donos de pequenas e médias empresas e executivos em franquias, valuation, fusões e aquisições, compliance e questões tributárias. O site precisava transmitir seriedade a esse público e levar quem se interessa até uma conversa pelo WhatsApp.',
      en: 'Salomão Santos advises small and mid-sized business owners and executives on franchising, valuation, mergers and acquisitions, compliance and tax matters. The site had to come across as serious to that audience and lead interested visitors to a WhatsApp conversation.',
    },
    did: {
      pt: 'Construí o portal com uma página HTML pré-renderizada para cada rota (início, franquias, recrutamento, soluções digitais, consultores, livros e artigos) e com os textos organizados em dicionários de tradução.',
      en: 'I built the portal with a pre-rendered HTML page for each route (home, franchising, recruitment, digital solutions, consultants, books and articles) and with the copy organized in translation dictionaries.',
    },
    how: [
      { pt: 'Build em duas etapas: a versão do navegador e a pré-renderização saem do mesmo código React, então a página carrega rápido e os buscadores leem o conteúdo sem depender de JavaScript.', en: 'A two-stage build: the browser version and the prerender come from the same React code, so the page loads fast and search engines read it without relying on JavaScript.' },
      { pt: 'Publicação por versão: criar uma tag vAAAA.MM.N roda um workflow no GitHub que gera o build, e a publicação segue um guia com plano para desfazer.', en: 'Versioned releases: creating a vYYYY.MM.N tag runs a GitHub workflow that produces the build, and publishing follows a guide with a rollback plan.' },
      { pt: 'Acessibilidade (WCAG AA), telas responsivas e navegação por teclado verificadas por testes no navegador com axe.', en: 'Accessibility (WCAG AA), responsive screens and keyboard navigation checked by browser tests with axe.' },
      { pt: 'Documentação no repositório: PRODUCT.md, DESIGN.md, arquitetura, deploy e um changelog gerado a partir das tags.', en: 'Documentation in the repository: PRODUCT.md, DESIGN.md, architecture, deployment and a changelog generated from the tags.' },
    ],
    learned: {
      pt: 'Aprendi a registrar as decisões de marca antes de abrir o editor: PRODUCT.md e DESIGN.md viraram a referência do projeto. E a pensar o site por perfil de visitante (dono de pequena empresa, executivo, quem procura uma franquia), para que cada seção responda à pergunta de alguém em vez de tentar falar com todos ao mesmo tempo.',
      en: 'I learned to write down brand decisions before opening the editor: PRODUCT.md and DESIGN.md became the project\'s reference. And to plan the site by visitor profile (small business owner, executive, someone looking for a franchise), so that each section answers someone\'s question instead of trying to speak to everyone at once.',
    },
    stack: ['React 18', 'TypeScript', 'Vite', 'Playwright + axe', 'Vitest'],
    stats: [
      { value: 13, label: { pt: 'versões publicadas', en: 'tagged releases' } },
      { value: 9, label: { pt: 'áreas de página', en: 'page areas' } },
      { value: 33, label: { pt: 'arquivos de teste, com e2e', en: 'test files, incl. e2e' } },
      { value: 222, label: { pt: 'commits', en: 'commits' } },
    ],
    repoUrl: 'https://github.com/andreterra-lgtm/LP-SALOM-O-SANTOS',
    liveUrl: 'https://salomaosantosconsultec.com.br/',
  },
  {
    id: 'hiring', order: '03', group: 'ss',
    color: '#7DB9E8', colorRgb: '125,185,232',
    title: 'Calculadora de Contratação',
    subtitle: { pt: 'Quanto custa, de fato, uma contratação CLT', en: 'What a formal (CLT) hire really costs in Brazil' },
    cover: './assets/screenshot-contratacao.webp',
    coverAlt: { pt: 'Tela da Calculadora de Contratação com o custo de um funcionário', en: 'Hiring Calculator screen showing the cost of an employee' },
    context: {
      pt: 'Quem contrata costuma olhar só o salário, mas o custo real inclui encargos, benefícios e provisões de 13º e férias, e muda conforme o regime tributário da empresa. Além disso, quem contrata pensa em quanto a pessoa precisa receber na conta, e não no salário bruto.',
      en: 'Employers usually look only at the salary, but the real cost includes payroll charges, benefits and provisions for the 13th salary and vacation, and it changes with the company\'s tax regime. Employers also think about how much the person needs to receive, not about the gross salary.',
    },
    did: {
      pt: 'Fiz um simulador com dois perfis. Para quem contrata, a ferramenta parte do valor líquido, encontra o bruto (INSS, IRRF 2026 e vales) e soma tudo até o custo total, comparando Simples, Lucro Presumido e Lucro Real. Para o funcionário, mostra o holerite estimado, o pacote anual, o FGTS e as verbas na dispensa.',
      en: 'I built a simulator with two profiles. For the employer, the tool starts from the net pay, finds the gross (social security, 2026 income tax and vouchers) and adds everything up to the total cost, comparing the three Brazilian tax regimes. For the employee, it shows an estimated payslip, the yearly package, the severance fund (FGTS) and termination pay.',
    },
    how: [
      { pt: 'O cálculo roda numa função no servidor (Netlify Functions). O código publicado no navegador não contém as fórmulas, o que conferi buscando as constantes no build.', en: 'The calculation runs in a server function (Netlify Functions). The code shipped to the browser has none of the formulas, which I checked by searching the build for the constants.' },
      { pt: 'A API só aceita POST da mesma origem, com corpo de até 4 KB, uma lista fixa de campos e até 60 chamadas por minuto por IP.', en: 'The API only accepts same-origin POST requests, with a body of up to 4 KB, a fixed list of fields and up to 60 calls per minute per IP.' },
      { pt: 'Versão de demonstração com termo de uso e marca-d\'água no relatório, sem cookies e sem analytics.', en: 'A demo version with terms of use and a watermark on the report, with no cookies and no analytics.' },
      { pt: 'O motor de cálculo é testado (Vitest) contra regras de referência.', en: 'The calculation engine is tested (Vitest) against reference rules.' },
    ],
    learned: {
      pt: 'Aprendi a escrever o limite de uma proteção em vez de prometer demais. A documentação explica que quem chama a API ainda recebe os resultados, e que as barreiras tornam a extração em massa pouco prática, não impossível.',
      en: 'I learned to write down the limit of a protection instead of overpromising. The documentation explains that anyone calling the API still gets the results, and that the barriers make bulk extraction impractical, not impossible.',
    },
    stack: ['React 19', 'TypeScript', 'Vite', 'Netlify Functions', 'Vitest'],
    liveUrl: 'https://calculadoracontratacao.salomaosantosconsultec.com.br/',
  },
  {
    id: 'frutos-lojas', order: '04', group: 'frutos',
    color: '#088142', colorRgb: '8,129,66',
    title: 'Lojas Frutos de Goiás em Cuiabá',
    subtitle: { pt: 'Diretório das lojas, com QR codes para o marketing', en: 'A store directory, with QR codes for marketing' },
    cover: './assets/screenshot-frutos-lojas.webp',
    coverAlt: { pt: 'Página do diretório de lojas da Frutos de Goiás em Cuiabá', en: 'The Frutos de Goiás Cuiabá store directory page' },
    context: {
      pt: 'Quem chega pelo Instagram da Frutos de Goiás em Cuiabá quer achar a loja mais perto e falar com ela pelo WhatsApp. O link da bio só mostrava uma lista fixa.',
      en: 'People arriving from the Frutos de Goiás Instagram in Cuiabá want to find the nearest store and message it on WhatsApp. The bio link only showed a fixed list.',
    },
    did: {
      pt: 'Fiz um diretório com busca e uma página para cada uma das 8 lojas de Cuiabá (MT), com WhatsApp, rota no mapa e botão de compartilhar.',
      en: 'I built a searchable directory with a page for each of the 8 stores in Cuiabá (MT), with WhatsApp, a map route and a share button.',
    },
    how: [
      { pt: 'Cada loja tem um HTML estático gerado no build, com título e canonical próprios, além de sitemap.xml e dados estruturados (schema.org IceCreamShop).', en: 'Each store has a static HTML page generated at build time, with its own title and canonical, plus a sitemap.xml and structured data (schema.org IceCreamShop).' },
      { pt: 'Um painel interno (/painel) gera QR codes e links por loja para o time de marketing. O acesso usa um código com hash, e a documentação deixa claro que isso é uma conveniência, não segurança de verdade, porque o site não tem servidor.', en: 'An internal panel (/painel) generates QR codes and links per store for the marketing team. Access uses a hashed code, and the documentation is clear that this is a convenience, not real security, since the site has no server.' },
      { pt: 'CSP restrita e cache dos arquivos estáticos na Vercel.', en: 'A strict CSP and caching of static files on Vercel.' },
      { pt: 'Os contatos vieram de um arquivo do cliente. Os números de origem incerta ficaram marcados como tal, em vez de "corrigidos" por suposição.', en: 'The contacts came from a file provided by the client. Numbers of uncertain origin were kept marked as such instead of being "fixed" by guesswork.' },
    ],
    learned: {
      pt: 'Aprendi a tratar "não inventar dado" como regra técnica: cada informação de loja pode ser rastreada até a fonte do cliente. E a separar as telas por público: quem chega pelo celular vindo do Instagram e o time de marketing usando o painel têm rotas diferentes.',
      en: 'I learned to treat "don\'t invent data" as a technical rule: every piece of store information can be traced back to the client\'s source. And to separate screens by audience: the visitor on a phone coming from Instagram and the marketing team using the panel have different routes.',
    },
    stack: ['React 19', 'React Router 8', 'TypeScript', 'Vite', 'Vercel'],
    liveUrl: 'https://lojascuiaba.frutosdegoiasmt.com.br/',
  },
  {
    id: 'frutos-lp', order: '05', group: 'frutos',
    color: '#41af73', colorRgb: '65,175,115',
    title: 'Seja um Lojista Frutos de Goiás',
    subtitle: { pt: 'Site para quem quer abrir uma loja, com calculadora de investimento', en: 'A site for people who want to open a store, with an investment calculator' },
    cover: './assets/screenshot-frutos-lp.webp',
    coverAlt: { pt: 'Página Seja um Lojista da Frutos de Goiás', en: 'The Frutos de Goiás "become a store owner" page' },
    context: {
      pt: 'Quem pensa em abrir uma loja licenciada da Frutos de Goiás (um modelo sem royalties, que não é franquia) precisa avaliar um investimento de R$ 180 mil a R$ 260 mil. Os textos de marketing já estavam aprovados pelo cliente e não podiam mudar; meu trabalho era construir o site em volta deles.',
      en: 'Anyone considering a licensed Frutos de Goiás store (a royalty-free model, not a franchise) needs to weigh an investment of R$180k to R$260k. The marketing copy had already been approved by the client and could not change; my job was to build the site around it.',
    },
    did: {
      pt: 'Construí a página com uma calculadora de investimento para os 4 formatos de loja (convencional, contêiner, quiosque e ponto de venda), o processo de licenciamento em 7 passos e o contato pelo WhatsApp.',
      en: 'I built the page with an investment calculator for the 4 store formats (standard, container, kiosk and point of sale), the 7-step licensing process and contact through WhatsApp.',
    },
    how: [
      { pt: 'Sem framework: TypeScript puro com Vite e um limite de 12 KB (gzip) de JavaScript na página inicial.', en: 'No framework: plain TypeScript with Vite and a 12 KB (gzip) JavaScript budget on the home page.' },
      { pt: 'Cada efeito (rolagem, letreiro iluminado, calculadora) é um módulo isolado; se um falhar, os outros continuam funcionando.', en: 'Each effect (scrolling, the lit shop sign, the calculator) is an isolated module; if one fails, the others keep working.' },
      { pt: 'Testes de unidade (Vitest), de ponta a ponta (Playwright) e de acessibilidade (axe-core, WCAG 2.2 AA).', en: 'Unit tests (Vitest), end-to-end tests (Playwright) and accessibility tests (axe-core, WCAG 2.2 AA).' },
      { pt: 'Um teste falha de propósito se o hash da CSP mudar, para que todo script inline novo passe por revisão.', en: 'A test fails on purpose if the CSP hash changes, so every new inline script gets reviewed.' },
    ],
    learned: {
      pt: 'Aprendi a separar o que não pode mudar (o texto e a ordem das seções já aprovados) do que é decisão técnica, e a manter limite de tamanho e testes mesmo num projeto sem framework.',
      en: 'I learned to separate what cannot change (the approved copy and section order) from what is a technical decision, and to keep a size budget and tests even in a project without a framework.',
    },
    stack: ['TypeScript', 'Vite', 'Vitest', 'Playwright', 'Vercel Functions'],
    liveUrl: 'https://www.sejafrutosdegoias.com.br/',
  },
  {
    id: 'pricing', order: '06', group: 'frutos',
    color: '#E4A23C', colorRgb: '228,162,60',
    title: 'Calculadora de Precificação',
    subtitle: { pt: 'Custo da mercadoria (CMV) e preço sugerido para sorveterias', en: 'Cost of goods sold and a suggested price for ice cream shops' },
    cover: './assets/screenshot-pricing.webp',
    coverAlt: { pt: 'Telas da Calculadora de Precificação com ingredientes e preço sugerido', en: 'Pricing Calculator screens with ingredients and a suggested price' },
    context: {
      pt: 'Os lojistas precificavam em planilhas separadas, sem enxergar o custo da mercadoria vendida (CMV) e sem um padrão entre as lojas da mesma rede.',
      en: 'Store owners priced their products in separate spreadsheets, without seeing the cost of goods sold and without a shared standard across the chain\'s stores.',
    },
    did: {
      pt: 'Fiz uma ferramenta que transforma o custo do ingrediente e o rendimento da embalagem em custo por grama, mililitro ou unidade, aplica isso à ficha da receita, soma uma margem de desperdício e sugere o preço de venda. O resultado pode ser exportado para padronizar as lojas.',
      en: 'I built a tool that turns the ingredient cost and the package yield into a cost per gram, millilitre or unit, applies it to the recipe sheet, adds a waste margin and suggests a selling price. The result can be exported to keep the stores consistent.',
    },
    how: [
      { pt: 'Os valores são recalculados enquanto a pessoa digita, sem botão de enviar.', en: 'Values are recalculated as the person types, with no submit button.' },
      { pt: 'Botões e campos com cerca de 40 px, pensados para um tablet no balcão.', en: 'Buttons and fields of about 40 px, designed for a tablet at the counter.' },
      { pt: 'A ordem das telas segue o raciocínio do lojista: ingrediente, ficha da receita, CMV e preço sugerido.', en: 'The screens follow the store owner\'s reasoning: ingredient, recipe sheet, cost of goods and suggested price.' },
      { pt: 'Visual com a identidade da marca: verde, âmbar, creme e o mascote de picolé.', en: 'A look that follows the brand: green, amber, cream and the popsicle mascot.' },
    ],
    learned: {
      pt: 'Foi o primeiro projeto em que a tela abre mostrando o resultado e editar é uma ação escolhida, não o estado inicial. Isso deixou a ferramenta mais tranquila de usar.',
      en: 'It was the first project where the screen opens showing the result and editing is a deliberate action, not the starting state. That made the tool calmer to use.',
    },
    stack: ['React 18', 'TypeScript', 'Vite', 'EmailJS', 'Netlify Identity'],
    repoUrl: 'https://github.com/andreterra-lgtm/Calculadora-Frutos-de-Goi-s',
    liveUrl: 'https://calculadorasalomaosantos.netlify.app/',
  },
];
