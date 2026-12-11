# 0010. Linguagem de desenho técnico no lugar dos efeitos de terminal

- **Status:** aceita (a abertura em terminal volta, revista, na [0012](0012-abertura-e-terminal-de-comandos.md))
- **Data:** dezembro de 2026
- **Onde:** `Portfolio Andre Ricco.dc.html`, `src/data/revisao.ts`, `src/components/zdog-orbit.ts`

## Contexto

A página tinha uma camada de efeitos de "terminal hacker": sequência de boot, scanlines de CRT com cintilação, glitch nos títulos, chuva digital atrás do terminal, cursor ASCII com rastro, brasas atrás do herói, anéis girando em volta dos retratos e voxels flutuando. Cada um era barato, mas juntos davam à página a cara de um modelo pronto, e nenhum dizia nada sobre quem a fez. Alguns ainda custavam caro: as scanlines passavam por cima do rosto na despedida, o boot atrasava a entrada das cenas em 1,6 s, e as camadas por cima do terminal escondiam do axe textos com contraste baixo.

O que é próprio do projeto é a origem do autor, o PCP numa operação de corte e dobra de aço, e a página já conta isso com a planta do herói, a prancheta do "Sobre" e a oficina em 3D.

## Decisão

Os efeitos de terminal saem. No lugar, a página usa a linguagem do desenho técnico, que já era dela: um carimbo no rodapé com título, revisão e data; uma etiqueta de peça com linha de chamada no "Fale comigo"; uma cota no disco da despedida. Os brilhos e degradês genéricos dão lugar a linhas finas.

A revisão do carimbo é um número mantido à mão em `src/data/revisao.ts`, atualizado junto com o CHANGELOG. Um hash do git mudaria o build a cada commit, e o build é versionado e conferido pelo CI.

## Consequências

- **Menos código:** saem dois componentes (`ascii-cursor`, `matrix-rain`), duas props do editor e a espera pelo boot em `character-3d` e `oficina-scene`. As cenas entram assim que estão prontas.
- **Contraste medido de verdade:** sem camadas por cima, o axe passou a ver o terminal e o contato. Os textos que ficavam abaixo de 4,5:1 foram corrigidos.
- **A vigiar:** a revisão do carimbo depende de alguém lembrar de atualizá-la a cada fase. O passo está no guia de contribuição.
