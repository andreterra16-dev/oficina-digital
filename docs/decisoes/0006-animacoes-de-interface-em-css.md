# 0006. Animações de interface em CSS, no compositor

- **Status:** aceita
- **Data:** dezembro de 2026
- **Onde:** CSS do `Portfolio Andre Ricco.dc.html`

## Contexto

Além das cenas 3D, a página tem muitas animações pequenas: o mapa de projetos que se desenha, sinais que percorrem linhas, anéis que giram, a varredura de scanlines. Feitas em JavaScript, disputariam a thread principal com a renderização inicial. Feitas em CSS, mas animando propriedades que repintam (`box-shadow`, `background-position`), custam um repaint por quadro enquanto existirem, mesmo invisíveis.

## Decisão

- As animações de interface são CSS. As de entrada do mapa são guiadas pela rolagem (`view-timeline`) e as interações usam `:has()`.
- As que se repetem para sempre animam só `transform` e `opacity`, que o navegador resolve no compositor. Um efeito que dependa de outra propriedade vira uma camada própria que se move:
  - as scanlines são uma camada mais alta que desliza;
  - a batida do mapa é um pseudo-elemento que escala.
- Uma regra global para "reduzir movimento" e regras do modo leitura param tudo.

## Consequências

- Nenhum JavaScript para animar a interface, e nenhum repaint contínuo de área grande.
- Alguns efeitos ficaram estáticos para não pagar um repaint eterno. O brilho do terminal, por exemplo, não pulsa mais.
- Animações novas devem seguir a mesma regra. A lista de keyframes é fácil de auditar.
