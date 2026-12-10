<div align="center">

<img src="assets/logo-mark-duotone.svg" width="64" height="64" alt="Marca AR de André Ricco Terra, metade Warm Forge (laranja) metade Cold Steel (azul), os dois temas do site">

<h1>André Ricco Terra</h1>

<b>Desenvolvedor web · Estudante de IA aplicada</b>
<br>
Campo Grande, MS · Brasil · Inglês avançado · Remoto ou híbrido

<br><br>

[![Site](https://img.shields.io/badge/site-portifolioweb--andreterra.netlify.app-1B1917?style=flat-square)](https://portfolioweb-andreterra.netlify.app/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-André%20Ricco-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/andr%C3%A9-ricco-1674b8283/)
[![E-mail](https://img.shields.io/badge/e--mail-andre.terra16%40gmail.com-E4622E?style=flat-square)](mailto:andre.terra16@gmail.com)
[![CI](https://github.com/andreterra16-dev/oficina-digital/actions/workflows/ci.yml/badge.svg)](https://github.com/andreterra16-dev/oficina-digital/actions/workflows/ci.yml)

<br>

<img src="assets/andre-portrait-circle.png" width="200" height="200" alt="André Ricco Terra">

</div>

<br>

## Sobre

Minha base é engenharia: análise de projetos, planejamento e controle de produção (PCP) em operação industrial de corte e dobra, projetos mecânicos, elétricos e de construção civil, produzindo laudos e relatórios técnicos. Hoje levo essa forma de pensar para o desenvolvimento web: trabalho como desenvolvedor web na Salomão Santos Consultoria e Tecnologia e estudo IA aplicada, principalmente construindo projetos reais.

Nos projetos trabalho de ponta a ponta: interface em React/Next.js, API em Node.js, dados em PostgreSQL e IA aplicada a problemas de operação, procurando entender o problema antes de escrever a primeira linha de código.

Este repositório reúne meu portfólio pessoal: a página em si (**Oficina Digital**) e uma explicação simples de como ela foi construída.

## Stack

O que uso no dia a dia nos projetos (ver **Projetos** abaixo), não necessariamente tudo o que roda *este* site.

<p>
  <img src="https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React">
  <img src="https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker">
  <img src="https://img.shields.io/badge/OpenAI%20API-412991?style=flat-square&logo=openai&logoColor=white" alt="OpenAI API">
  <img src="https://img.shields.io/badge/Tailwind%20CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
</p>

Nesta página em si, o 3D usa **Blender** (a oficina, modelada e iluminada por script), **Three.js** (as cenas WebGL), **GSAP** (a coreografia amarrada à rolagem), **Lenis** (rolagem suave), **postprocessing** (bloom) e **Zdog** (objetos flutuantes em pseudo-3D), tudo empacotado no build.

| Frente | O que cobre |
| --- | --- |
| **Engenharia de IA** | Integrar modelos de linguagem (LLMs) a produtos reais: buscar a informação certa antes de responder (RAG), agentes que executam tarefas, automação de processos e avaliação da qualidade das respostas |
| **Desenvolvimento web** | Interfaces e sistemas completos com React, Next.js e Node.js |
| **Dados & infraestrutura** | Bancos de dados (SQL/PostgreSQL), empacotamento de aplicações com Docker e dashboards |

## Projetos

Uma seleção de projetos web, de uma plataforma completa a ferramentas pontuais. O **Salomão Select** é o projeto principal e a minha principal base de aprendizado: é nele que pratico arquitetura, modelagem de dados e IA aplicada. No site, os projetos ficam num mapa com o Select no centro; cada um abre um painel com o contexto, o que eu fiz, como funciona e o que aprendi.

<table>
<tr>
<td width="60"><b>01</b></td>
<td>

**[Salomão Select](https://select.salomaosantosconsultec.com.br/)** · plataforma web · projeto principal
Sistema de recrutamento internacional com etapas revisadas por pessoas: funil de 7 fases, matching por Smart Tags com pesos e Carta de Indicação bilíngue redigida com ajuda de IA.
`Next.js 16` `React 19` `TypeScript` `PostgreSQL + Prisma` `OpenAI GPT-4.1 · 4.1-mini · 4o-mini`
[repositório →](https://github.com/andreterra-lgtm/BANCO-DE-TALENTOS)

</td>
</tr>
<tr>
<td><b>02</b></td>
<td>

**[Portal Salomão Santos](https://salomaosantosconsultec.com.br/)** · site institucional
Site institucional de uma consultoria, com uma página HTML pré-renderizada por rota, textos em dicionários de tradução, testes de navegador com axe e publicação por versão.
`React 18` `TypeScript` `Vite` `Playwright + axe` `Vitest`
[repositório →](https://github.com/andreterra-lgtm/LP-SALOM-O-SANTOS)

</td>
</tr>
<tr>
<td><b>03</b></td>
<td>

**[Calculadora de Contratação](https://calculadoracontratacao.salomaosantosconsultec.com.br/)** · ferramenta web
Quanto custa, de fato, uma contratação CLT, em dois perfis: quem contrata parte do líquido e chega ao custo total, comparando os regimes tributários; o funcionário vê holerite, pacote anual, FGTS e verbas na dispensa. O cálculo roda no servidor.
`React 19` `TypeScript` `Vite` `Netlify Functions` `Vitest`
Código privado.

</td>
</tr>
<tr>
<td><b>04</b></td>
<td>

**[Lojas Frutos de Goiás em Cuiabá](https://lojascuiaba.frutosdegoiasmt.com.br/)** · diretório de lojas
Diretório das 8 lojas de Cuiabá (MT), com uma página por loja (WhatsApp, rota, compartilhar), painel interno com QR codes para o marketing, sitemap e dados estruturados.
`React 19` `React Router 8` `TypeScript` `Vite` `Vercel`
Código privado.

</td>
</tr>
<tr>
<td><b>05</b></td>
<td>

**[Seja um Lojista Frutos de Goiás](https://www.sejafrutosdegoias.com.br/)** · landing page
Site para quem quer abrir uma loja licenciada, com calculadora de investimento, feito sem framework (TypeScript com Vite, até 12 KB de JS na home) e com testes de unidade, ponta a ponta e acessibilidade.
`TypeScript` `Vite` `Vitest` `Playwright` `Vercel Functions`
Código privado.

</td>
</tr>
<tr>
<td><b>06</b></td>
<td>

**[Calculadora de Precificação](https://calculadorasalomaosantos.netlify.app/)** · ferramenta web
Custo da mercadoria (CMV) e preço sugerido para sorveterias, recalculado enquanto a pessoa digita e pensado para um tablet no balcão.
`React 18` `TypeScript` `Vite` `EmailJS` `Netlify Identity`
[repositório →](https://github.com/andreterra-lgtm/Calculadora-Frutos-de-Goi-s)

</td>
</tr>
</table>

## Dentro da página

Algumas partes da página são interativas:

- **A Oficina (corte e dobra)** · atrás da abertura existe uma oficina em 3D, que acende as luminárias uma a uma quando a página carrega. Ao rolar, a câmera desce até a bancada: um laser recorta uma chapa de aço (com faíscas que só saem enquanto você rola), a sucata sai e a peça é dobrada, dobra a dobra, até virar o monitor que abre a Bancada de IA. É a minha trajetória, do PCP de corte e dobra ao software, contada em uma rolagem. A cena acompanha o tema, tem três níveis de qualidade e um botão **3D** no cabeçalho que a desliga (modo leitura). Detalhes em [docs/oficina-3d.md](docs/oficina-3d.md).
- **Bancada de IA** · um terminal onde cada peça da minha stack (React, RAG, Docker, SQL…) é um comando. Clicar numa peça, ou só digitar o nome dela, monta no centro do terminal uma ilustração em pixel art, pixel por pixel, com a explicação de como uso aquilo na prática logo abaixo. Funciona com toque no celular e com teclado no desktop (`Tab` completa o nome). Acima do terminal, um painel de ferramentas em 3D mostra cada peça como uma ferramenta pendurada (a furadeira é LLM, o martelo é PostgreSQL…): a peça escolhida sai do gancho e gira, e clicar numa ferramenta escolhe a peça no terminal.
- **GitHub flow com agentes de IA** · depois do mapa, uma animação que constrói, etapa por etapa, o caminho de uma mudança até a `main`, com os comandos reais de cada uma: worktree isolado por tarefa, commits de checkpoint reorganizados em commits atômicos, revisão orientada a risco, verificação automática antes da revisão humana, squash merge e recuperação (`bisect`, `revert`, `reflog`). Tem play/pausa e dá para pular para qualquer etapa.
- **Prancheta e fim do expediente** · no "Sobre", a trajetória da engenharia ao código vira uma folha de desenho técnico que se desenha enquanto você rola: uma peça de corte e dobra, com cotas, vira uma janela de software, e a lista de materiais é a própria trajetória. No contato, o expediente da oficina termina: as luzes baixam para um tom quente e uma luminária acende sobre o personagem, que acena se despedindo. A troca de tema também muda a luz das cenas 3D, de forja quente para aço frio, com transição.
- **Mapa de projetos** · os projetos num desenho técnico: o Salomão Select, projeto principal, é o centro, e os demais saem de uma linha ao lado dele, cada um com o tipo de projeto (site institucional, ferramenta web, landing page…). As linhas se desenham conforme o mapa entra na tela, um sinal percorre a linha principal, o centro pulsa, passar o mouse acende a ligação do projeto e o projeto aberto ganha uma ligação tracejada em movimento, tudo em CSS e parado para quem prefere menos movimento. O Select abre aberto; clicar num projeto (ou usar o teclado) abre o painel dele logo abaixo, com contexto, o que eu fiz, como funciona, o que aprendi, as tecnologias e, no Select e no portal, os números contados no repositório. O endereço vira um link para aquele projeto (`#projeto-<id>`). Sem JavaScript, todos os painéis aparecem, um embaixo do outro.
- **Por dentro do Salomão Select** · com o Select aberto no mapa, logo abaixo do painel dele, um bloco que abre sob demanda mostra onde a IA entra no produto e onde ela fica de fora de propósito, cada ponto com o ADR que o explica; a triagem que lê o banco inteiro, numa esteira em 3D em que currículos fictícios passam pelos vetores, pelo modelo barato e pelo forte; cinco decisões técnicas em formato de folha técnica, que se desenham com a rolagem; e um Kanban com cards fictícios e a regra de movimento do produto: arraste (ou toque, ou use o teclado) e veja qual ação a coluna pede, ou por que ela recusa o card.
- **Personagem em 3D** · o meu boneco (na abertura, no "Acabamento" e no contato) ganha profundidade de verdade: o corpo se destaca do fundo e acompanha o mouse, "respira" e recebe uma luz que se move. No contato ele também acena se despedindo. Em volta dele flutuam objetos em pseudo-3D (cubo, anel, hexágono, `</>` e pixels em voxel). Em quem prefere menos movimento, ou sem WebGL por hardware, fica a imagem estática de sempre.

### Versionamento e revisão de código gerado por IA

É o fluxo que a animação mostra. Agentes de IA produzem diffs grandes em pouco tempo; os controles abaixo mantêm o histórico auditável e a `main` estável:

- **Isolamento por worktree.** Cada tarefa, humana ou de um agente, tem branch e `git worktree` dedicados, o que permite agentes em paralelo sem colisão. Nenhum agente tem acesso direto à `main`, que é protegida.
- **Commits atômicos com autoria rastreável.** Os commits de checkpoint do agente passam por `git add -p` hunk a hunk e são reorganizados em commits atômicos no padrão Conventional Commits (`feat` / `fix` / `docs` / `chore`), com o trailer `Co-Authored-By` identificando o que foi gerado por IA.
- **Revisão orientada a risco.** A triagem começa pelo formato do diff (`--stat`, arquivos alterados, lockfile). Autenticação, migrations, configuração e dependências novas recebem leitura completa; o restante, testes e revisão pontual.
- **Portões automáticos antes da revisão humana.** `npm run verify` (typecheck estrito + build) e a suíte de testes rodam no hook e no CI, com varredura de segredos. Falhas voltam para o agente; dependência nova só entra com o diff do lockfile revisado.
- **Squash merge numa `main` linear**: um commit por mudança, com o título do PR, e a `main` sempre publicável (ela alimenta o deploy no Netlify).
- **Recuperação e rollback.** `git bisect run` isola o commit que introduziu uma regressão, `git revert` desfaz sem reescrever o histórico e o `reflog` recupera o que um agente tenha apagado. Reescrita de histórico só com `--force-with-lease`, em branch própria.
- **Repositório sem ruído**: `node_modules`, ferramentas de agente de IA e material de terceiros ficam no `.gitignore`; arquivos gerados dizem, no topo, de onde vieram.

O padrão de commits dá para conferir no histórico deste repositório.

## Contato

- **E-mail:** [andre.terra16@gmail.com](mailto:andre.terra16@gmail.com)
- **LinkedIn:** [linkedin.com/in/andré-ricco](https://www.linkedin.com/in/andr%C3%A9-ricco-1674b8283/)
- **GitHub:** [@andreterra16-dev](https://github.com/andreterra16-dev)

Tem um projeto de web, dados ou IA em mente? Sempre aberto a conversar.

<br>

---

<details>
<summary><b>Como este site foi construído</b> (clique para expandir)</summary>

<br>

Portfólio de página única. O código-fonte é TypeScript, 100% tipado em modo estrito, em `src/`.
Um build (`npm run build`) compila essa fonte para o arquivo estático que o navegador carrega
(`Portfolio Andre Ricco.dc.html`; o `index.html` publicado é a mesma página com o retrato
pré-renderizado, veja abaixo).

**Leve no celular.** Medido num celular simulado (CPU 4× mais lenta, 1,6 Mbps), contra a versão
anterior: maior desenho da tela (LCP) de ~1,9 s para ~1,4 s, tempo bloqueado (TBT) de ~2,2 s
para ~1,9 s, carga completa de ~5,2 s para ~2,3 s e de ~1.336 KB para ~950 KB. Como:

- as fontes são servidas pelo próprio site (`assets/fonts`, só o subconjunto latino) e
  declaradas depois que a página carrega; até lá o texto usa Arial, um pouco mais larga, então
  nada cresce quando a Archivo entra;
- o subtítulo da abertura desliza sem esmaecer: o navegador só conta texto pintado visível, e
  esmaecido ele só contava depois que a página viva substituía o retrato;
- as capas dos projetos e os retratos de baixo só baixam quando o visitante se aproxima; o efeito
  de pixels e os objetos flutuantes só preparam o desenho perto da tela;
- o 3D dos retratos fica de fora sem WebGL por hardware, e os shaders da oficina são compilados
  antes do primeiro quadro.

**Página que chega pronta.** O runtime monta a página no navegador a partir de modelos, então até o
React renderizar não havia nada para ler. `npm run prerender` renderiza a página uma vez num
navegador headless (português, tema padrão, sem 3D) e guarda um retrato estático em
`prerender/pt.html`; o build o coloca no começo do `<body>` do `index.html`, e ele some no instante
em que o runtime renderiza, com as animações da abertura continuando de onde estavam. O retrato é
inerte (os elementos próprios viram `<div>` com shadow DOM declarativo, os ids viram `data-pre-id`),
é o que vê quem navega sem JavaScript e não aparece para quem salvou inglês ou o outro tema. Num
celular com CPU 4× mais lenta e 1,6 Mbps, o primeiro conteúdo passou de ~3,4 s para ~1,4 s.
Título, descrição, card de preview (`npm run og-card`) e dados estruturados ficam no `<head>`
estático, onde buscadores e previews de link leem.

**Testes e CI.** `npm test` abre a página num navegador headless e confere: renderização em
português e inglês sem erros, o retrato pré-renderizado, o `<head>` de previews, o mapa de
projetos (um painel por vez, teclado, link direto, capas só perto da seção), o Kanban pelo
teclado, nada de 3D no modo leitura nem com o caso fechado, o orçamento de peso da primeira tela
(requisições e KB de imagens e fontes), que todo arquivo em `assets/` é usado, e o axe sem
violações WCAG 2.1 A/AA nos dois temas. O CI (GitHub Actions) roda em cada PR: typecheck e build, confere que a saída do
build e o retrato commitados batem com o código (`npm run prerender:check`) e roda os testes.
Localmente os scripts usam o Edge; `BROWSER_CHANNEL=` usa o Chromium do Playwright.

O site é bilíngue (português/inglês) e tem dois temas de cor — trocáveis ao vivo, sem recarregar
a página, e lembrados na próxima visita.

#### Estrutura

```
src/
  data/        conteúdo do site, separado do design: projetos, habilidades, textos,
               os passos do GitHub flow, os ícones do GitHub e as ilustrações em pixel
  logic/       estado e comportamento da página (component.ts)
  components/  pequenos elementos visuais próprios (cada um é um custom element):
               revelação de imagem em pixels, cursor com rastro, chuva digital,
               ilustração que se monta em pixels (pixel-sprite), a animação do
               GitHub flow (git-flow), o personagem em 3D (character-3d + three-stage)
               os objetos flutuantes (zdog-orbit),
               a oficina em 3D (oficina-scene + oficina-stage), o painel de
               ferramentas da Bancada de IA (painel-ferramentas + ferramentas-stage)
               a prancheta do Sobre (prancheta-trajetoria), o fim do
               expediente no contato (fim-expediente) e, no caso do Select,
               a linha de triagem (triagem-linha + triagem-stage) e o Kanban (select-kanban)
  oficina/     a cena da oficina: sala com luz assada, chapa, laser, tela, timeline;
               o painel de ferramentas e a linha de triagem
scripts/       compila src/ → arquivos publicados; pré-renderiza a página e gera o card de preview;
               scripts/depth gera os mapas de profundidade
               e a camada do braço que acena; scripts/blender gera a oficina, as ferramentas e a esteira da triagem
docs/          documentação de referência (docs/3d-character.md, docs/oficina-3d.md)
prerender/     o retrato pré-renderizado da página (gerado por npm run prerender)
tests/         testes no navegador (npm test)
assets/        imagens do site; assets/fonts tem as fontes (OFL); assets/depth tem os mapas de profundidade do personagem;
               assets/3d/oficina tem a oficina (GLB, light map e manifesto), as ferramentas e a esteira da triagem
```

Para regerar a oficina e as ferramentas (requer Blender, não faz parte do build): `npm run assets:oficina`, `npm run assets:ferramentas` e `npm run assets:linha`.

**Ilustrações em pixel (`pixel-sprite`).** Cada peça da Bancada de IA tem um sprite 24×24
desenhado em código (`src/data/pixel-sprites.ts`) com uma "caneta" mínima: retângulos, linhas,
discos, polígonos e uma fonte 3×5. As cores vêm dos mesmos tokens do tema (Warm Forge / Cold
Steel), então o sprite acompanha a troca de tema. Para ilustrar uma peça nova, basta adicionar
um `sprite(...)` com o mesmo `id` da habilidade em `src/data/skills.ts`.

**GitHub flow (`git-flow`).** O desenho é um único grafo descrito em dois eixos (tempo e
"faixa"), e o mesmo desenho vira horizontal em telas largas e uma linha do tempo vertical no
celular. Tudo no grafo carrega o passo em que aparece (`data-from`), então voltar um passo
"desdesenha" sozinho. O texto de cada passo, em português e inglês, fica em
`src/data/github-flow.ts`. A animação só roda enquanto está visível, para de vez quando a pessoa
assume o controle e é substituída pelo grafo completo para quem prefere menos movimento.

**Personagem em 3D (`character-3d`, Three.js).** Não existe um modelo 3D do André, só
ilustrações. Então a imagem vira um *depth photo*: é aplicada numa malha subdividida, e cada
vértice é empurrado para a frente conforme um mapa de profundidade (branco = perto). Inclinar
a malha com o mouse move o corpo contra o fundo como um objeto real; o vertex shader adiciona
uma respiração lenta e o fragment shader deriva uma normal do próprio mapa para iluminar o
relevo com uma luz móvel. O `<pixel-reveal>` continua sendo a abertura (e o fallback): o
componente só faz o *crossfade* para a cena viva depois que a abertura termina.

- **Entra logo no começo.** A cena viva é o que o visitante deve ver se mexendo desde o início,
  então ela carrega cedo: o módulo, a textura e o mapa de profundidade do herói são pré-carregados
  no `<head>` (`modulepreload` + `preload`), a cena começa a subir antes do React montar a página,
  e quando o runtime troca os elementos pelos finais, a cena já criada é *entregue* ao novo
  elemento em vez de refeita. Ela só espera a sequência de boot terminar (`#boot-overlay`, ~1,6 s)
  e então toca a própria entrada: a imagem se monta em blocos, já viva. O `<pixel-reveal>` slotado
  é só o fallback: aparece se a cena demorar mais de 2,5 s depois do boot, e é tudo que vê quem tem
  "reduzir movimento" ou não tem WebGL.
- **Texturas leves.** A cena usa versões WebP de `assets/3d/` (a do herói tem ~75 KB, contra
  2,6 MB do PNG original), também na abertura e no fallback: o PNG só alimenta os scripts de
  profundidade. Se uma imagem de personagem mudar, gere de novo o WebP e o mapa de profundidade.
- **Responsivo.** O canvas acompanha o tamanho do elemento (ResizeObserver). Nos retratos
  redondos a imagem *cobre* o círculo (`fit="cover"`) e a câmera avança alguns por cento
  (`zoom`), para a malha inclinada nunca expor a borda como um corte reto.
- **Carregamento sob demanda.** O Three.js (~540 KB, já com tree-shaking) vive em um módulo
  próprio, `components/three-stage.js`, importado com `import()`. Quem tem "reduzir movimento"
  ligado, ou não tem WebGL 2 por hardware (renderização em software), nunca baixa nada disso.
- **Só renderiza visível.** O loop de render para fora da tela e com a aba em segundo plano.
- **Mapas de profundidade.** Ficam em `assets/depth/` e saem de `scripts/depth/make-depth.py`
  (segmentação clássica, sem modelo de IA: o corpo vira um "travesseiro" suavizado).
  Só é preciso rodar de novo se a imagem de um personagem mudar:
  `pip install pillow numpy scipy && python scripts/depth/make-depth.py`.

**O aceno.** No retrato do contato, o antebraço e a mão são uma *camada separada*, recortada da
imagem (`scripts/depth/make-arm.py`) com o fundo reconstruído por trás, e giram como corpo rígido
em torno do cotovelo (`arm` e `wave` no `<character-3d>`). A primeira versão deformava a malha
em volta do braço e a mão borrava; mover uma camada não reamostra os pixels, então a mão fica
nítida. Só antebraço e mão giram: o cotovelo é uma dobradiça. A amplitude "respira".

> A referência completa do 3D (pipeline, atributos, estados de carregamento, orçamento de
> performance, como acrescentar um personagem e solução de problemas) está em
> [docs/3d-character.md](docs/3d-character.md).

**Projetos (`src/data/projects.ts`).** Os seis projetos, cada um com o tipo de projeto (`kind`),
contexto, o que eu fiz, como funciona e o que aprendi, em PT e EN; o que tem `highlight` é o
centro do mapa. Os números do
Select e do portal são contados nos repositórios (`STATS_COUNTED_ON` diz quando, e o painel
mostra a data); refaça a contagem antes de mudar qualquer um.

**Objetos flutuantes (`zdog-orbit`, Zdog).** Formas planas em pseudo-3D que giram, oscilam e
reagem ao mouse conforme a profundidade, nas cores do tema. Ficam ao lado do cartão do
personagem, nunca por cima do rosto. O Zdog (~30 KB) vai direto no bundle do componente.

> **Armadilha do runtime.** O `support.js` converte o DOM já renderizado do template em
> elementos React. Um custom element que escreve filhos no próprio DOM acaba tendo esses filhos
> "adotados" pelo React e quebra no próximo render (`removeChild`). Por isso `pixel-sprite`,
> `git-flow`, `character-3d` e `zdog-orbit` desenham dentro de um *shadow root* (o `<pixel-reveal>`
> do `character-3d` entra por `<slot>`, sem ser tocado).

**Rodando localmente**

Requer Node 18+.

```bash
npm install
npm run build      # compila src/ para o arquivo publicado
npm run typecheck  # confere os tipos, sem gerar nada
npm run verify     # typecheck + build: o que precisa passar antes de qualquer merge
```

Depois de `npm run build`, abra `index.html` por um servidor estático local (por exemplo
`npx serve .`): o site carrega fontes e o React por CDN.

</details>

<br>

<p align="center"><sub>© 2026 André Ricco Terra · Oficina Digital</sub></p>
