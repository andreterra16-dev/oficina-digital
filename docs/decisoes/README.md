# Registro de decisões

Cada arquivo registra uma decisão técnica deste repositório no formato **contexto → decisão → consequências**, para que o porquê não se perca quando o código muda. Uma decisão que deixa de valer não é apagada: ela é marcada como *substituída* e aponta para a que a substituiu.

| # | Decisão | Status |
| --- | --- | --- |
| [0001](0001-typescript-compilado-para-o-design-component.md) | Fonte em TypeScript, compilada para o Design Component | Aceita |
| [0002](0002-retrato-pre-renderizado.md) | Um retrato pré-renderizado da página no `index.html` | Aceita |
| [0003](0003-3d-como-melhoria-progressiva.md) | 3D como melhoria progressiva, só com WebGL 2 por hardware | Aceita |
| [0004](0004-oficina-gerada-no-blender-por-script.md) | A oficina modelada e iluminada no Blender, por script | Aceita |
| [0005](0005-fontes-proprias-declaradas-no-load.md) | Fontes próprias, declaradas depois do `load` | Aceita |
| [0006](0006-animacoes-de-interface-em-css.md) | Animações de interface em CSS, no compositor | Aceita |
| [0007](0007-membro-animado-em-camada-rigida.md) | Membro animado em camada rígida, sobre figura recortada | Substituída pela 0009 |
| [0008](0008-orcamento-de-peso-no-ci.md) | Orçamento de peso testado no CI | Aceita |
| [0009](0009-despedida-pre-renderizada.md) | Despedida pré-renderizada no Blender, como vídeo | Aceita |
| [0010](0010-desenho-tecnico-no-lugar-de-efeitos.md) | Linguagem de desenho técnico no lugar dos efeitos de terminal | Aceita |
| [0011](0011-tipografia-de-oficina.md) | Tipografia de oficina: Big Shoulders, Instrument Sans e Martian Mono | Aceita |
| [0012](0012-abertura-e-terminal-de-comandos.md) | Abertura em terminal e terminal de comandos | Aceita |

## Modelo

```markdown
# NNNN. Título no infinitivo ou como afirmação

- **Status:** proposta | aceita | substituída por NNNN
- **Data:** mês de ano
- **Onde:** arquivos principais

## Contexto
O problema e as restrições, sem a solução.

## Decisão
O que foi escolhido, em uma ou duas frases afirmativas.

## Consequências
O que fica mais fácil, o que fica mais difícil e o que precisa ser vigiado.
```
