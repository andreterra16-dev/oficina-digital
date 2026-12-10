# 0001. Fonte em TypeScript, compilada para o Design Component

- **Status:** aceita
- **Data:** agosto de 2026 (desde o primeiro commit)
- **Onde:** `src/`, `scripts/build.ts`, `Portfolio Andre Ricco.dc.html`

## Contexto

A página é um *Design Component*: um `.dc.html` com template, CSS e lógica, interpretado no navegador pelo runtime `support.js`. Escrever a lógica direto dentro do HTML seria rápido, mas sem tipos, e cada componente visual cresceria no mesmo arquivo.

## Decisão

Todo o código passa a ser TypeScript em modo estrito, em `src/`. Um build com esbuild gera:

- um arquivo por custom element em `components/`;
- os renderizadores 3D como módulos carregados sob demanda;
- a lógica da página injetada no `.dc.html`.

O template e o CSS continuam no `.dc.html`. A saída do build é commitada, para o Netlify publicar sem etapa extra e para o diff de um PR mostrar o que muda de fato.

## Consequências

- Erros de tipo param o build (`npm run verify`), e o conteúdo (`src/data/`) fica separado do design.
- A saída commitada precisa bater com o código. O CI confere com `git diff --exit-code` depois do build.
- O runtime impõe regras próprias: componentes desenham em shadow DOM e sobrevivem à troca de elementos (veja [arquitetura](../arquitetura.md#custom-elements-e-o-runtime)).
