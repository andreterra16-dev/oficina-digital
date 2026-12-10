# 0002. Um retrato pré-renderizado da página no `index.html`

- **Status:** aceita
- **Data:** dezembro de 2026
- **Onde:** `scripts/prerender.ts`, `prerender/pt.html`, `scripts/build.ts`

## Contexto

O runtime só monta a página depois de baixar o React e interpretar o template. Até lá a tela ficava vazia: o primeiro conteúdo levava ~3,4 s num celular lento, buscadores e previews de link não tinham o que ler, e sem JavaScript não havia página.

## Decisão

`npm run prerender` renderiza a página uma vez, num navegador headless, e grava o DOM em `prerender/pt.html`. O build coloca esse retrato no começo do `<body>`. O retrato:

- é inerte (sem scripts, ids trocados por `data-pre-id`, componentes como shadow DOM declarativo);
- é removido no instante em que o runtime renderiza;
- passa às animações da abertura o ponto em que elas estavam.

## Consequências

- O primeiro conteúdo caiu para ~1,4 s, e a página é legível sem JavaScript.
- O retrato fica velho quando o template muda. `npm run prerender:check` no CI acusa a diferença.
- `prerender` renderiza a página **construída**: depois de mudar o template, é preciso rodar `build` antes.
- O retrato existe só em português e no tema padrão. Quem salvou outra preferência não o vê.
