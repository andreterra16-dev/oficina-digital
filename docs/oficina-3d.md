# A Oficina (cena 3D)

Referência da experiência 3D do portfólio: a oficina que aparece atrás da abertura, a sequência de **corte e dobra** (seção `#corte`), em que uma chapa de aço é cortada a laser e dobrada até virar o monitor que abre a Bancada de IA, o **painel de ferramentas** da Bancada de IA (veja [Painel de ferramentas](#painel-de-ferramentas-bancada-de-ia)) a **linha de produção** dos Projetos (veja [Linha de produção](#linha-de-produção-projetos)), a **prancheta** do Sobre e o **fim do expediente** no Contato (veja [Prancheta e fim do expediente](#prancheta-sobre-e-fim-do-expediente-contato)).

**Tema na iluminação:** Warm Forge ilumina tudo com luz de forja, quente, e Cold Steel com luz fria de aço azulado. A troca é ao vivo, com transição de 0,8 s, nas três cenas: a oficina (GSAP, em `stage.ts`), o painel e a esteira (`ColorFade`, em `src/oficina/fade.ts`), que acompanham cor da luz, do ambiente, do quadro e da cor de destaque.

Resumo: a sala é modelada e iluminada no **Blender** (por script, sem interface), com a luz "assada" numa textura; a chapa, o laser e as faíscas são montados em **Three.js**; uma timeline do **GSAP** coreografa tudo e a rolagem só define o ponto dessa timeline; o **Lenis** suaviza a rolagem. Sem WebGL, com "reduzir movimento" ou em modo leitura, a página é a de sempre e `#corte` vira uma seção estática com os quatro passos.

## Peças

| Arquivo | Papel |
| --- | --- |
| `scripts/blender/oficina.py` | Modela a oficina, faz o bake da luz e exporta `assets/3d/oficina/` (GLB, light map, manifesto). |
| `scripts/blender/ferramentas.py` | Modela as 14 ferramentas do painel e exporta `assets/3d/oficina/ferramentas.glb`. |
| `scripts/blender/linha.py` | Modela a esteira e o portal de inspeção e exporta `assets/3d/oficina/linha.glb`. |
| `scripts/blender/run.ts` | `npm run assets:oficina` / `assets:ferramentas` / `assets:linha`: acha o Blender e roda o script pedido. |
| `src/components/oficina-scene.ts` | O elemento `<oficina-scene>` (~8 KB gzip, carregado sempre): decide o nível de qualidade, liga o Lenis, mede a rolagem, controla as legendas e só então importa o renderizador. |
| `src/components/oficina-stage.ts` | Ponto de entrada do módulo sob demanda `components/oficina-stage.js`. |
| `src/oficina/stage.ts` | Renderer, câmera, timeline do GSAP, sequência de acender as luzes, pós-processamento. |
| `src/oficina/workshop.ts` | Carrega a sala e aplica o shader do light map. |
| `src/oficina/sheet.ts` | A chapa: sucata, painéis articulados, costura do corte, cabeçote do laser, faíscas. |
| `src/oficina/screen.ts` | O terminal desenhado na tela do monitor (canvas). |
| `src/oficina/quality.ts` | Níveis `off` / `low` / `high`. |
| `src/oficina/palette.ts` | Lê as cores do tema (e dos três ramos) direto das variáveis CSS da página. |
| `src/components/painel-ferramentas.ts` | O elemento `<painel-ferramentas>` (~2 KB gzip, carregado sempre): nível de qualidade, carga por proximidade, ponteiro e clique. |
| `src/components/ferramentas-stage.ts` | Ponto de entrada do módulo sob demanda `components/ferramentas-stage.js`. |
| `src/oficina/ferramentas.ts` | A cena do painel: chapa perfurada, ganchos, etiquetas, fitas dos ramos, animação das ferramentas. |
| `src/components/linha-producao.ts` | O elemento `<linha-producao>` (~2 KB gzip, carregado sempre): repassa a lista de projetos e o avanço da rolagem. |
| `src/components/linha-stage.ts` | Ponto de entrada do módulo sob demanda `components/linha-stage.js`. |
| `src/oficina/linha.ts` | A cena da esteira: correia, portal, peças com blueprint e sólido, capas impressas. |
| `src/components/triagem-linha.ts` | O elemento `<triagem-linha>` (~3 KB gzip, carregado sempre) do caso do Salomão Select: repassa os nomes das estações e o avanço da rolagem. |
| `src/components/triagem-stage.ts` | Ponto de entrada do módulo sob demanda `components/triagem-stage.js`. |
| `src/oficina/triagem.ts` | A linha de triagem: a mesma esteira com três portais, currículos fictícios, notas e placas das estações. |
| `src/components/prancheta-trajetoria.ts` | A folha de desenho técnico do Sobre (SVG, sem WebGL), desenhada pela rolagem; textos em `src/data/prancheta.ts`. |
| `src/components/fim-expediente.ts` | Mede a chegada ao Contato e escreve `--expediente` no `<html>`; o CSS faz a luz. |
| `src/oficina/fade.ts` | Transição de cores na troca de tema, para o painel e a esteira. |
| `src/oficina/lazy-stage.ts` | Ciclo de vida comum das cenas dentro do fluxo da página (painel, esteira e triagem): nível, carga por proximidade, render só visível, troca de elemento, modo leitura, clique virando evento. |

## A sequência (`#corte`, 0 → 1 da rolagem)

| Progresso | O que acontece | Legenda |
| --- | --- | --- |
| 0,00 | A câmera desce do plano geral da abertura até a bancada | 01 · Chão de fábrica |
| 0,12 | O laser recorta o contorno da peça; faíscas proporcionais ao quanto o corte andou naquele quadro (parar de rolar para as faíscas) | 02 · Corte |
| 0,44 | A sucata sobe e sai da bancada | 03 · Dobra |
| 0,54 | Cinco dobras em ordem: aba frontal, pescoço (sobe a 95°), tela (inclina 13° para trás, parando a 82°), abas laterais e aba superior para trás, formando a caixa; cada uma com um leve *springback* | 03 · Dobra |
| 0,79 | O display é montado (vidro escuro com bezel, 0,86 × 0,52) e liga, digitando um terminal numa imagem 16:9 (0,80 × 0,45) centrada nele | 04 · Montagem |
| 0,89 | A câmera mergulha na tela; de 0,95 a 1 a canvas some sobre o fundo real da página, e a Bancada de IA continua a mesma imagem | 04 · Montagem |

O pescoço quase vertical é de propósito: inclinado (como era, a 60°) ele espelhava as luminárias e aparecia como uma placa branca sob a tela. Em telas retrato, diante do monitor pronto a câmera recua até 25% para enquadrá-lo inteiro (`fitOut` em `stage.ts`); o mergulho desfaz o recuo.

A seção tem `360vh` de altura com um quadro `position: sticky`. Por isso o container raiz da página usa `overflow: clip`, e não `hidden`: `hidden` criaria um contêiner de rolagem e quebraria o sticky.

## Luz assada em 4 canais

Cada canal do `oficina-light.webp` é o bake difuso (direto + indireto, sem cor do material) de **um** grupo de luz:

| Canal | Luz |
| --- | --- |
| R | luminária 0 (sobre a dobradeira) |
| G | luminária 1 (sobre a bancada) |
| B | luminária 2 (sobre a mesa de corte a laser) |
| A | ambiente (janelas altas) |

Assim o shader acende cada luminária separadamente (o "pisca-pisca" de lâmpada fluorescente ao ligar) e pinta cada grupo com as cores do tema ativo, com uma leitura de textura por pixel. Detalhes de codificação: os valores são `sqrt(luz / scale)` (mais precisão nos escuros; `scale` vem em `oficina.json`), o alfa nunca chega a 0 (encoders e navegadores podem descartar o RGB sob alfa 0) e a textura é decodificada como `ImageBitmap` sem pré-multiplicação, porque os canais são dados, não imagem.

Materiais com nome `EMIT_*` (lâmpadas, janelas, letreiro neon) ignoram o light map e brilham nas cores do tema.

## Níveis de qualidade

| Nível | Quem | O que muda |
| --- | --- | --- |
| `off` | "reduzir movimento", modo leitura, economia de dados, ≤ 2 GB de memória, sem WebGL 2 por hardware (`failIfMajorPerformanceCaveat`: GPU bloqueada ou renderização por software) | Nada é baixado; página original; `#corte` estático |
| `low` | toque, tela < 820 px, ≤ 4 núcleos | Sem pós-processamento, DPR ≤ 1,5, teto de 1,1 MP, menos faíscas |
| `high` | o resto | Bloom, vinheta, tone mapping ACES, MSAA, teto de 2,6 MP |

Para testar um nível: `?oficina=off|low|high` na URL.

## Estados na `<html>`

- `oficina-pending`: a cena vai rodar; o CSS abre espaço para a sequência e deixa a oficina aparecer atrás da abertura.
- `oficina-live`: a cena está desenhando.
- `data-reading="on|off"`: modo leitura (botão **3D** do cabeçalho, salvo em `localStorage`). Um script inline no `<head>` aplica o valor salvo antes de qualquer elemento iniciar, para quem desligou não baixar nada.

Qualquer falha (módulo, WebGL, contexto perdido) remove as duas classes e volta à página original.

## Painel de ferramentas (Bancada de IA)

Acima do terminal da Bancada de IA, cada comando é uma ferramenta pendurada numa chapa perfurada, agrupada por ramo sob uma fita na cor do ramo. O terminal continua sendo a interface; o painel é um espelho dele, nos dois sentidos:

- a peça selecionada no terminal (clique ou digitação) sai do gancho, vem para a frente e gira, com um brilho na cor do ramo; clicar de novo no mesmo comando repete o movimento (atributo `nonce`);
- um comando de ramo (`ia`, `web`, `dados`) acende a fita daquele ramo e faz as ferramentas dele balançarem;
- clicar numa ferramenta dispara o evento `oficina-skill` (`detail.id`), que a lógica da página trata exatamente como o clique no comando;
- passar o mouse dá um leve empurrão na ferramenta (pêndulo) e a câmera se inclina com o ponteiro.

| Peça | Ferramenta | Peça | Ferramenta |
| --- | --- | --- | --- |
| `llm` | furadeira | `ts` | nível de bolha |
| `rag` | lupa | `ux` | pincel |
| `agent` | chave inglesa | `sql` | alicate |
| `auto` | catraca | `pg` | martelo |
| `eval` | paquímetro | `docker` | contêiner corrugado |
| `react` | trilho de soquetes | `dash` | manômetro |
| `next` | esquadro | `node` | chave estrela |

O layout escolhe 1, 2 ou 3 fileiras conforme o formato da área (no celular, uma fileira por ramo), com o espaço de cada ferramenta medido do próprio modelo. A iluminação é em tempo real (as peças se movem): uma luz principal com sombra sobre a chapa, ambiente e reflexos do `RoomEnvironment`. O clique usa caixas fixas na posição de repouso, para que uma ferramenta balançando (ou fina) não fuja do cursor.

Estado em `<html data-painel="off|pending|live">` (no `<html>` porque o runtime da página descarta atributos que um elemento põe em si mesmo): `pending` já reserva o espaço e o módulo só é baixado quando o painel chega a uma tela de distância; desenha só enquanto visível. Nível `off` ou modo leitura: o painel some e fica só o terminal. Esse ciclo de vida está em `src/oficina/lazy-stage.ts`, compartilhado com a linha de produção.

## Linha de produção (Projetos)

Antes dos projetos principais, uma esteira leva os seis projetos como peças de chapa, cada uma na cor do projeto. Cada peça entra no portal de inspeção como **desenho técnico** (contorno, cotas, linhas de centro, furos de fixação, em azul de blueprint) e sai dele como a **peça pronta**: pintada, com a capa real do projeto impressa no topo (a captura do site nos dois principais, a mesma capa dos cards nos demais) e o nome. Os dois projetos principais são peças maiores.

- A troca acontece exatamente no portal: cada peça é desenhada duas vezes, o desenho recortado (`clippingPlanes`) do lado de antes do portal e o sólido do lado de depois, e a lâmina de luz do scanner fica mais forte quando há uma peça passando.
- A esteira anda sozinha devagar e corre mais com a rolagem da página (`setScroll`, 0 → 1 enquanto o elemento atravessa a tela); a fila dá a volta fora da vista.
- Passar o mouse numa peça para a esteira e levanta a peça; clicar dispara `oficina-project` (`detail.id`), e a página abre o mesmo case do card.
- As capas usam as mesmas URLs que a página já carrega, então não há imagem nova para baixar.
- A lista vem da página como JSON no atributo `items` (`LINE_ITEMS` em `src/logic/component.ts`, a partir de `PROJECTS` e `FEATURED`).

Estado em `<html data-linha>`, com as mesmas regras do painel.

## Linha de triagem (caso do Salomão Select)

Dentro do caso recolhível `#select-caso`, abaixo dos painéis principais, a mesma esteira (`linha.glb`) vira a triagem da análise de melhores candidatos do Select. O portal do modelo vira o primeiro de três (os outros dois são clones que compartilham geometria e materiais), e currículos fictícios (folhas com linhas cinza, sem nome) passam por eles:

1. **Vetores**: a folha ganha uma faixa de células, o vetor de 512 dimensões.
2. **gpt-4.1-mini lê todos**: a folha ganha uma nota; abaixo de 50, é empurrada para fora da esteira e some.
3. **gpt-4.1 confirma**: a nota final substitui a primeira; 55 ou menos sai da esteira.
4. **Lista**: o que sobra ganha a moldura na cor de destaque ao cruzar a linha final.

- Uma placa sobre cada estação (sempre de frente para a câmera) traz o nome, vindo da página (`labels`, JSON, segue o idioma), e contadores ao vivo.
- As notas são sorteadas a cada volta; os cortes (50 e 55) são os do produto (ADR 0039 e 0073).
- Nada é clicável: a lista de estações logo abaixo é o conteúdo; a cena é um extra.
- Em caixas estreitas (menos de 720 px, celular) a câmera enquadra duas estações por vez e acompanha uma folha do primeiro portal até a lista; quando a folha é recusada, espera um instante e volta para a próxima. Placas um pouco maiores.
- Dentro de um `<details>` fechado o elemento nunca chega perto da tela, então nada é baixado até o caso ser aberto.

Estado em `<html data-triagem>`, com as mesmas regras do painel. O Kanban do mesmo caso (`<select-kanban>`, `src/components/select-kanban.ts`) não usa WebGL: é DOM com shadow root, carregado para todos (~5 KB gzip).

## Prancheta (Sobre) e fim do expediente (Contato)

**Prancheta.** Abaixo do texto do Sobre, uma folha de desenho técnico conta a trajetória engenharia → software e se desenha conforme a rolagem: a peça A (um suporte em Z, de corte e dobra, com cotas e linhas de dobra) segue por uma linha de centro até a peça B (uma janela de software). Balões numerados apontam para as duas, e a **lista de materiais** ao lado é a própria trajetória, uma linha por balão: projetos mecânicos, elétricos e civis; PCP de corte e dobra; laudos e relatórios técnicos; dev web na Salomão Santos; IA aplicada. O carimbo fecha a folha.

- É SVG puro, sem WebGL: aparece para todo mundo. Cada traço tem `pathLength="1"` e é "desenhado" pelo `stroke-dashoffset`; textos entram por opacidade, cada um na sua janela do progresso.
- Com "reduzir movimento" ou no modo leitura, a folha já aparece completa.
- Dois layouts escolhidos pela largura do próprio elemento: lado a lado (≥ 720 px) ou empilhado no celular. Uma linha longa da lista diminui a fonte para caber na coluna.
- As cores vêm do tema: no Cold Steel a folha vira um blueprint azul.
- Decorativa (`aria-hidden`): o texto acima diz o mesmo em palavras.

**Fim do expediente.** Quando o Contato sobe na tela, o expediente da oficina termina: as luzes da seção baixam para um tom quente, uma luminária pendente desce e acende sobre o personagem (que já acena), e aparece "18:00 · fim do expediente". `<fim-expediente>` só mede a rolagem e escreve `--expediente` (0 → 1) no `<html>`; o CSS (`#contato-luz`, `#contato-lampada`, `#contato-expediente`) faz o resto. No modo leitura fica em 0.

## Orçamento (transferência, gzip)

| Item | Tamanho |
| --- | --- |
| `oficina-scene.js` (todos os visitantes) | ~8 KB |
| `oficina-stage.js` | ~66 KB |
| Three.js (chunk compartilhado com o personagem) | ~153 KB, dos quais ~18 KB novos |
| `oficina.glb` (~4,7 mil triângulos, sem normais) | ~70–174 KB |
| `oficina-light.webp` (1024², RGB com perda q90, alfa sem perda) | ~210 KB |
| `painel-ferramentas.js` (todos os visitantes) | ~2 KB |
| `ferramentas-stage.js` + chunk do `GLTFLoader` (compartilhado) | ~4 KB + ~15 KB |
| `ferramentas.glb` (14 ferramentas, ~9,3 mil triângulos) | ~71 KB |
| `linha-producao.js` (todos os visitantes) | ~2 KB |
| `linha-stage.js` | ~4 KB |
| `linha.glb` (esteira e portal, ~7,5 mil triângulos) | ~61 KB |
| `prancheta-trajetoria.js` + `fim-expediente.js` (todos os visitantes) | ~4 KB |
| `triagem-linha.js` + `select-kanban.js` (todos os visitantes) | ~3 KB + ~5 KB |
| `triagem-stage.js` (só com o caso aberto; reusa `linha.glb` e o chunk do Three.js) | ~4 KB |

Otimizações: tudo carrega depois do conteúdo e só para quem vai ver; Three.js num só chunk (`components/chunks/`, nome com hash); quadro pulado quando nada mudou (rolagem parada, sem faíscas no ar); render parado fora de `#corte` e com a aba oculta; teto de pixels por nível; `dispose` completo ao desligar.

## Regerando a oficina

```bash
npm run assets:oficina                       # 1024 px, 256 amostras (~4 min numa GPU)
npm run assets:oficina -- --size 512 --samples 32 --keep-blend   # prévia rápida + .blend para abrir no Blender
```

As ferramentas do painel: `npm run assets:ferramentas`; a esteira: `npm run assets:linha` (sem bake, alguns segundos cada). Cada uma é um objeto `tool_<id>` com a origem no ponto do gancho; o material `HANDLE` é recolorido na cor do ramo em tempo real.

Requer Blender 4.2+ (testado no 5.3). Usa GPU (OptiX/CUDA/HIP/oneAPI/Metal) quando disponível. Se a posição da bancada ou das luminárias mudar, o manifesto (`oficina.json`) acompanha, e a cena lê dele.

## Solução de problemas

| Sintoma | Causa provável | O que fazer |
| --- | --- | --- |
| Legendas da sequência não grudam na tela | Algum ancestral de `#corte` com `overflow: hidden/auto` | Use `overflow: clip` |
| Cena com a cor do tema errada | Paleta lida antes de o tema ser aplicado | Já tratado: a paleta é relida quando a cena fica pronta e a cada troca de `data-theme` |
| Sala estourada (branca) | Exposição | `EXPOSURE` em `src/oficina/stage.ts` |
| Manchas ou bandas na luz | Precisão do light map | Mais amostras no bake, ou `soften()` mais forte em `oficina.py` |
| Nada aparece | Nível `off` (veja a tabela), WebGL 2 indisponível ou só por software (comum em navegador headless) | `?oficina=high` para forçar; console mostra `[oficina]` em caso de falha |
| Painel de ferramentas não aparece | `<html data-painel="off">` (mesmos critérios de nível) | `?oficina=high`; console mostra `[painel-ferramentas]` em caso de falha |
| Esteira não aparece | `<html data-linha="off">`, ou ainda `pending` (só carrega perto da tela) | `?oficina=high`; console mostra `[linha-producao]` em caso de falha |
| Linha de triagem não aparece | Caso fechado (normal), ou `<html data-triagem="off">` | Abra o caso; `?oficina=high`; console mostra `[triagem-linha]` em caso de falha |
