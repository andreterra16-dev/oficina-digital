# 0005. Fontes próprias, declaradas depois do `load`

- **Status:** aceita (ajustada pela [0011](0011-tipografia-de-oficina.md): fontes novas, e a dos títulos é declarada logo no `<head>`)
- **Data:** dezembro de 2026
- **Onde:** `assets/fonts/`, `<head>` do `Portfolio Andre Ricco.dc.html`

## Contexto

O maior desenho da primeira tela (LCP) era o texto da abertura, e ele chegava tarde. O Chrome só conta texto já pintado e visível, e segura o texto desenhado na fonte de reserva enquanto uma fonte declarada ainda está baixando. Pré-carregar as fontes disputava banda com o HTML e atrasava o primeiro conteúdo.

## Decisão

- As fontes (Archivo e JetBrains Mono, só o subconjunto latino, licença OFL) são servidas pelo próprio site.
- Um script declara o `@font-face` no evento `load`, e um `<noscript>` cobre quem não tem JavaScript.
- Até lá o texto usa Arial, um pouco mais larga que a Archivo: quando a fonte entra, nada cresce nem gera um novo LCP.
- O subtítulo da abertura entra deslizando (`transform`), sem esmaecer.

## Consequências

- O LCP caiu de ~1,9 s para ~1,4 s num celular lento.
- No primeiro instante o texto aparece em Arial. A troca é discreta, porque as métricas são próximas.
- Um teste de orçamento de peso conta as fontes da primeira tela.
