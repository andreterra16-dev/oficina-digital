## O que muda

<!-- Uma ou duas frases. Se for visual, um print antes e depois. -->

## Por quê

<!-- O problema que motivou a mudança. Se mudar a arquitetura, link para o ADR em docs/decisoes/. -->

## Como foi verificado

- [ ] `npm run verify` (typecheck estrito + build)
- [ ] `npm test` (renderização, mapa, Kanban, 3D sob demanda, orçamento de peso, axe)
- [ ] Template ou CSS mudou: `npm run build` e depois `npm run prerender`; `npm run prerender:check` confere
- [ ] Conferido nos dois temas, no desktop e no celular, e com "reduzir movimento"
- [ ] Desempenho: nada piorou no LCP, no TBT nem no peso da primeira tela (se aplicável)

## Cuidados

- [ ] Sem dados pessoais, credenciais, `.env` ou endereços internos no diff
- [ ] Saída do build commitada (`components/`, `index.html`, `prerender/pt.html`)
- [ ] CHANGELOG e docs atualizados, se a mudança é visível ou muda a arquitetura (e a revisão em `src/data/revisao.ts`, se é uma fase nova)
