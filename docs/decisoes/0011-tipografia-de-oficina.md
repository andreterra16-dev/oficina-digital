# 0011. Tipografia de oficina: Big Shoulders, Instrument Sans e Martian Mono

- **Status:** aceita (ajusta a [0005](0005-fontes-proprias-declaradas-no-load.md))
- **Data:** dezembro de 2026
- **Onde:** `assets/fonts/`, `scripts/fonts/subset.py`, `<head>` e `:root` do `Portfolio Andre Ricco.dc.html`

## Contexto

A página usava Archivo e JetBrains Mono, duas fontes boas e muito comuns em portfólios de desenvolvedor. A identidade do projeto é uma oficina: a origem em corte e dobra de aço, o desenho técnico, o painel de ferramentas. A tipografia não dizia nada disso. Três combinações foram testadas na própria página: Big Shoulders com Instrument Sans e Martian Mono; Bricolage Grotesque com Martian Mono; e Recursive sozinha.

## Decisão

- **Títulos:** Big Shoulders, condensada e em caixa alta, com o desenho dos letreiros industriais (`--font-display`).
- **Texto:** Instrument Sans.
- **Terminal e rótulos:** Martian Mono na largura mais estreita, cujo avanço de 0,6 em é o mesmo da fonte anterior. Assim, o terminal e as etiquetas mantêm o layout (`--font-mono`).
- Cada arquivo é recortado para o subconjunto latino e fixado nos eixos usados, por `scripts/fonts/subset.py`, a partir das fontes variáveis do Google Fonts.
- A fonte dos títulos é declarada logo no `<head>`, sem pré-carregamento. Por ser condensada, um título desenhado antes em Arial encolheria visivelmente na troca, então ela precisa entrar cedo. O pré-carregamento foi medido e descartado: numa conexão lenta ele disputa banda com o primeiro desenho e o atrasou em cerca de 0,7 s. Nenhum parágrafo usa essa fonte, então o maior desenho da tela (o subtítulo, na fonte de texto) não espera por ela. As outras duas continuam declaradas no `load`, como na 0005.
- O parágrafo de abertura cabe em três linhas no celular. Com quatro, ele passa a ser o maior desenho da tela e só conta quando a página viva o redesenha, o que levou o LCP de ~1,4 s para ~3,4 s nos testes.

## Consequências

- **Mais leve:** 86 KB de fontes, contra 119 KB antes.
- **Testes:** o `innerText` dos títulos sai em maiúsculas; os testes comparam sem diferenciar caixa.
- **Acentos:** os títulos pintados por `background-clip: text` ganharam um respiro no topo, para o acento das maiúsculas não ser cortado.
- **A vigiar:** a fonte de reserva dos títulos (Arial Narrow e equivalentes) não existe em todo sistema. Sem ela, um título pode aparecer largo por um instante, antes de a fonte chegar.
