# Arquitetura

Como a página é montada, do código-fonte até o que o navegador recebe. As referências dos dois sistemas 3D ficam em [3d-character.md](3d-character.md) e [oficina-3d.md](oficina-3d.md). As razões por trás de cada escolha estão nas [decisões](decisoes/).

## Visão geral

A página tem uma rota só, sem servidor, publicada como arquivos estáticos no Netlify. O conteúdo é escrito uma vez, em TypeScript, e o build gera o que é publicado.

```mermaid
flowchart LR
  subgraph fonte["Fonte (src/)"]
    data["data/<br/>textos, projetos,<br/>habilidades, sprites"]
    logic["logic/component.ts<br/>estado da página"]
    comps["components/*.ts<br/>custom elements"]
    ofi["oficina/*.ts<br/>cenas Three.js"]
  end
  tpl["Portfolio Andre Ricco.dc.html<br/>template + CSS"]
  build["scripts/build.ts<br/>(esbuild)"]
  pre["scripts/prerender.ts<br/>(navegador headless)"]
  out["index.html<br/>+ components/*.js"]
  data --> logic --> build
  comps --> build
  ofi --> build
  tpl --> build
  build --> out
  out -. renderiza uma vez .-> pre
  pre -- prerender/pt.html --> build
```

- **`Portfolio Andre Ricco.dc.html`** é o *Design Component*: o template da página (`<x-dc>`), o CSS e os scripts no `<head>`. O runtime `support.js` interpreta o template no navegador (interpolação `{{ }}`, `sc-for`, `sc-if`, eventos) e o renderiza com React 18, carregado por CDN.
- **`src/logic/component.ts`** é o estado e o comportamento da página: idioma, tema, modo leitura, o projeto aberto no mapa. O build o empacota e o injeta no `.dc.html` (`<script data-dc-script>`).
- **`src/components/`** são *custom elements*, cada um compilado para o próprio arquivo em `components/`. O template os usa como tags (`<character-3d>`, `<git-flow>`, `<oficina-scene>`…).
- **`index.html`** é o `.dc.html` com o retrato pré-renderizado no começo do `<body>` (veja abaixo). É o que o Netlify publica.

Tudo o que o build gera fica commitado. O CI confere que a saída bate com o código.

## Do código ao arquivo publicado

| Comando | O que faz |
| --- | --- |
| `npm run build` | Compila `src/` com esbuild: um arquivo por componente em `components/`, os módulos pesados (Three.js) como ES modules carregados sob demanda, a lógica injetada no `.dc.html`, e o retrato pré-renderizado injetado no `index.html`. |
| `npm run typecheck` | `tsc` em modo estrito, para o código do site e para os scripts. |
| `npm run verify` | `typecheck` + `build`: o que precisa passar antes de qualquer merge. |
| `npm run prerender` | Renderiza a página **já construída** num navegador headless e grava `prerender/pt.html`, e então refaz o build. Depois de mudar o template, rode `build` antes, ou o retrato sai da versão anterior. |
| `npm run prerender:check` | Confere que o retrato commitado é o que a página atual renderiza. |
| `npm test` | Os testes no navegador (veja [Testes e CI](#testes-e-ci)). |
| `npm run og-card` | Gera o card de preview de links (`assets/og-card.jpg`). |
| `npm run assets:oficina` / `assets:ferramentas` / `assets:linha` | Regeram os modelos 3D no Blender. Exigem o Blender instalado e não fazem parte do build. |

## A página que chega pronta

O runtime monta a página no navegador a partir do template. Sem nada mais, até o React renderizar não haveria nada para ler. Por isso o `index.html` traz um **retrato estático** da página:

1. `npm run prerender` abre a página num navegador headless (português, tema padrão, sem 3D) e guarda o DOM renderizado em `prerender/pt.html`.
2. O build coloca esse retrato no começo do `<body>`, num `#pre`, logo depois da abertura (`#abertura`).
3. O retrato é inerte:
   - não tem scripts;
   - os elementos próprios viram `<div>` com shadow DOM declarativo;
   - os ids viram `data-pre-id`.
4. Quando o runtime renderiza `#dc-root`, um script remove `#pre`. As animações da abertura continuam de onde estavam, com o `currentTime` sincronizado.
5. Quem navega sem JavaScript vê o retrato. Quem salvou inglês ou o outro tema não o vê.

Título, descrição, card de preview e dados estruturados ficam no `<head>` estático, onde buscadores e previews de link leem.

## Carregamento

A regra é: **o que não está perto da tela não custa nada.**

- **Abertura** (`#abertura`, [ADR 0012](decisoes/0012-abertura-e-terminal-de-comandos.md)). HTML e CSS estáticos no começo do `<body>`, então está no primeiro desenho; um script de poucas linhas no `<head>` só decide se ela aparece (uma vez por sessão, nunca num `#hash` nem com "reduzir movimento"). As cenas carregam por baixo, sem esperar por ela.
- **Fontes próprias** (`assets/fonts/`, só o subconjunto latino, licença OFL). Big Shoulders (títulos), Instrument Sans (texto) e Martian Mono (terminal e rótulos), em `--font-display` e `--font-mono`. As de texto e de terminal são declaradas no evento `load`; até lá o texto usa Arial, de largura quase igual, e o maior desenho da tela (LCP) não espera por ela. A dos títulos é declarada logo no `<head>`, sem pré-carregamento ([ADR 0011](decisoes/0011-tipografia-de-oficina.md)).
- **Capas dos projetos.** Só são pintadas quando o visitante se aproxima do mapa (`<html data-projetos-near>`), ou sempre, sem JavaScript.
- **`<pixel-reveal>` e `<zdog-orbit>`.** Só preparam o desenho perto da tela.
- **3D sob demanda.** O renderizador de cada cena é um módulo separado, importado com `import()`. Ele não é baixado:
  - com "reduzir movimento";
  - sem WebGL 2 por hardware (`hasFastWebGL2()` em `src/oficina/quality.ts`);
  - no modo leitura (o botão **3D** do cabeçalho).
- **Render só visível.** Todo loop de animação em JavaScript para fora da tela e com a aba em segundo plano.
- **Animações em CSS no compositor.** As infinitas animam só `transform` e `opacity`.

Medido num celular simulado (CPU 4× mais lenta, 1,6 Mbps), entre a fase 8 e a fase 9:

| Métrica | Fase 8 | Fase 9 |
| --- | --- | --- |
| LCP | ~1,9 s | ~1,4 s |
| TBT | ~2,2 s | ~1,9 s |
| Carga completa | ~5,2 s | ~2,3 s |
| Transferência | ~1.336 KB | ~950 KB |

O que ainda pesa no TBT é a renderização inicial do runtime (React montando a página inteira).

## Custom elements e o runtime

Cada componente visual é um custom element que desenha **dentro de um shadow root**. Isso é obrigatório aqui: o `support.js` converte o DOM já renderizado do template em elementos React. Um componente que escrevesse filhos no próprio DOM teria esses filhos "adotados" pelo React e quebraria no próximo render (`removeChild`). Quando um componente precisa de um filho do template (o `<pixel-reveal>` dentro do `<character-3d>`), ele o recebe por `<slot>` e não o toca.

O runtime também **troca** os custom elements por novos logo depois de montar. Por isso os componentes caros entregam o que já criaram ao elemento que chega, em vez de refazer. É o caso do `<character-3d>`, que guarda um registro de cenas por imagem.

| Componente | O que é |
| --- | --- |
| `oficina-scene` + `oficina-stage` | A oficina 3D de corte e dobra ([oficina-3d.md](oficina-3d.md)). |
| `painel-ferramentas` + `ferramentas-stage` | O painel de ferramentas 3D da Bancada de IA. |
| `triagem-linha` + `triagem-stage` | A esteira de triagem do caso do Salomão Select. |
| `character-3d` + `three-stage` | O personagem em *depth photo* na abertura e no "Acabamento" ([3d-character.md](3d-character.md)). |
| `aceno-despedida` | A despedida do contato: vídeos pré-renderizados no Blender ([despedida.md](despedida.md)). |
| `zdog-orbit` | Objetos flutuantes em pseudo-3D (Zdog) ao lado dos retratos. |
| `pixel-reveal` | A imagem que se monta em blocos; fallback do personagem. |
| `pixel-sprite` | Ilustrações 24×24 da Bancada de IA, desenhadas em código. |
| `git-flow` | A animação do GitHub flow. |
| `prancheta-trajetoria` | A folha de desenho técnico do "Sobre". |
| `fim-expediente` | A luz do contato, que baixa com a rolagem. |
| `select-kanban` | O Kanban do caso do Select, operável por teclado. |

Mais dois componentes, em detalhe:

- **`pixel-sprite`.** Cada peça da Bancada de IA tem um sprite desenhado em código (`src/data/pixel-sprites.ts`) com uma "caneta" mínima: retângulos, linhas, discos, polígonos e uma fonte 3×5. As cores vêm dos tokens do tema. Para ilustrar uma peça nova, adicione um `sprite(...)` com o mesmo `id` da habilidade em `src/data/skills.ts`.
- **`git-flow`.** O desenho é um único grafo descrito em dois eixos (tempo e faixa). O mesmo grafo vira horizontal em telas largas e uma linha do tempo vertical no celular. Cada elemento carrega o passo em que aparece (`data-from`), então voltar um passo "desdesenha" sozinho. Os textos ficam em `src/data/github-flow.ts`.

## Conteúdo separado do design

`src/data/` guarda todo o conteúdo, em português e inglês:

- os textos (`translations.ts`);
- os projetos (`projects.ts`), cada um com tipo, contexto, o que foi feito, como funciona e o que foi aprendido; o que tem `highlight` é o centro do mapa;
- as habilidades (`skills.ts`), os passos do GitHub flow e as ilustrações em pixel.

Os números do Select e do portal são contados nos repositórios. `STATS_COUNTED_ON` diz quando a contagem foi feita, e o painel mostra a data. Refaça a contagem antes de mudar qualquer um.

O site é bilíngue e tem dois temas de cor, **Warm Forge** e **Cold Steel**, trocáveis ao vivo e lembrados na próxima visita. As cores são variáveis CSS (`--color-*`, `--rgb-*`) que as cenas 3D também leem.

## Testes e CI

`npm test` abre a página num navegador headless e confere:

- renderização em português e inglês, sem erros;
- o retrato pré-renderizado: conteúdo real, inerte, e o que vê quem não tem JavaScript;
- o `<head>` de previews e buscadores;
- o mapa de projetos: um painel por vez, teclado, link direto, capas só perto da seção;
- o Kanban pelo teclado;
- nada de 3D no modo leitura nem com o caso fechado;
- a despedida: imagem parada com "reduzir movimento", e com movimento os vídeos do tema atual tocando e acenando;
- o orçamento de peso da primeira tela (requisições e KB de imagens e fontes);
- que todo arquivo em `assets/` é usado;
- o axe sem violações WCAG 2.1 A/AA, nos dois temas.

O CI (GitHub Actions, [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)) roda em cada PR e na `main`:

1. typecheck e build;
2. confere que a saída do build commitada bate com o código (`git diff --exit-code`);
3. roda os testes;
4. confere o retrato pré-renderizado (`prerender:check`).

Localmente os scripts usam o Edge. `BROWSER_CHANNEL=` usa o Chromium do Playwright, como no CI.

## Estrutura

```
src/
  data/        conteúdo: textos, projetos, habilidades, passos do GitHub flow, ilustrações em pixel
  logic/       estado e comportamento da página (component.ts)
  components/  custom elements (um arquivo publicado cada), inclusive o terminal de comandos
  oficina/     as cenas Three.js: oficina, painel de ferramentas, linha de triagem
  types/       tipos do domínio e declarações de bibliotecas sem tipos
scripts/       build, pré-renderização, card de preview, navegador dos testes;
               depth/ gera mapas de profundidade; despedida/ gera a animação do contato
               (recorte, boneco no Blender, vídeos); blender/ gera a oficina, as ferramentas e a esteira
docs/          esta documentação
prerender/     o retrato pré-renderizado (gerado por npm run prerender)
tests/         testes no navegador
assets/        imagens; fonts/ (OFL); depth/ (mapas de profundidade); 3d/ (texturas e modelos);
               despedida/ (os vídeos e a imagem parada do contato)
components/    saída do build (não editar)
404.html       a página de endereço não encontrado (estática, servida pela Netlify)
```
