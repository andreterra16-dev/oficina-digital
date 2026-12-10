# 0008. Orçamento de peso testado no CI

- **Status:** aceita
- **Data:** dezembro de 2026
- **Onde:** `tests/site.test.ts` (bloco `weight`)

## Contexto

Uma página com 3D, fontes e muitas imagens engorda aos poucos, um arquivo por vez, e ninguém percebe até medir. Também sobravam imagens que nenhuma parte da página usava mais.

## Decisão

Dois testes rodam em cada PR:

- **Primeira tela:** no máximo 36 requisições e 300 KB de imagens e fontes. Medido no desktop, com "reduzir movimento" e sem 3D, que é o que todo visitante baixa antes de rolar.
- **Sem arquivo órfão:** todo arquivo em `assets/` precisa ser citado pela página, pelo código, pelos scripts ou pela documentação.

## Consequências

- Crescer além do orçamento passa a ser uma decisão explícita: o teste falha e o limite muda num PR, com justificativa.
- Imagens sem uso são apagadas em vez de esquecidas.
- O orçamento cobre só a primeira tela. O resto da página é vigiado pela regra de carregamento sob demanda ([0003](0003-3d-como-melhoria-progressiva.md)).
