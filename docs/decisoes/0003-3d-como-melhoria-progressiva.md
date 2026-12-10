# 0003. 3D como melhoria progressiva, só com WebGL 2 por hardware

- **Status:** aceita
- **Data:** dezembro de 2026
- **Onde:** `src/oficina/quality.ts`, `src/components/character-3d.ts`, `src/components/oficina-scene.ts`

## Contexto

As cenas 3D são a parte mais marcante da página e também a mais cara: o Three.js tem centenas de KB, e numa GPU bloqueada (renderização em software) uma cena custa segundos de thread principal para mostrar poucos quadros por segundo. Parte dos visitantes também pede menos movimento.

## Decisão

O 3D é uma camada por cima de uma página que já funciona sem ele:

- Cada renderizador é um módulo próprio, importado com `import()` só quando a cena vai aparecer.
- `hasFastWebGL2()` testa o contexto e recusa renderização em software.
- Sem WebGL 2 por hardware, com "reduzir movimento" ou no modo leitura, nada de 3D é baixado. Em cada lugar aparece uma versão estática equivalente.
- A oficina tem três níveis de qualidade (`off`, `low`, `high`).

## Consequências

- Quem não vê o 3D não paga por ele. Um teste garante que o modo leitura não baixa nenhum módulo 3D.
- Cada cena precisa de um fallback desenhado com o mesmo cuidado.
- Os shaders são compilados antes do primeiro quadro (`compileAsync`), para não travar a rolagem.
