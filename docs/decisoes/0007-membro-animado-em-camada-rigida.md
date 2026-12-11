# 0007. Membro animado em camada rígida, sobre figura recortada

- **Status:** substituída pela [0009](0009-despedida-pre-renderizada.md)
- **Data:** novembro de 2026; recorte em dezembro de 2026
- **Onde:** `scripts/depth/make-arm.py`, `src/components/three-stage.ts`, [3d-character.md](../3d-character.md)

## Contexto

O personagem do contato se despede acenando. Não existe modelo 3D dele, só uma ilustração com relevo (*depth photo*).

- **Primeira tentativa:** entortar a malha em volta do braço. Arrastava o fundo e a manga, e a mão borrava.
- **Segunda versão:** o braço como camada rígida. Deixou a mão nítida, mas o fundo claro da ilustração continuava na textura. A malha inclinava junto com ele, e o contorno pálido da figura, uma mistura de pele e cinza, deixava um rastro a cada quadro.

## Decisão

1. **Animação por recortes.** O antebraço e a mão são uma camada separada, que gira como corpo rígido em torno do cotovelo. Mover uma camada não reamostra os pixels.
2. **Figura recortada.** Um matte (alfa suave, contorno contraído, cores da borda descontaminadas) remove o fundo da ilustração. A página pinta um disco parado atrás do retrato, nas cores do tema, e as texturas sobem pré-multiplicadas.
3. **Gesto, não oscilação.** O aceno é um gesto com começo e fim, disparado ao entrar na tela, ao voltar a ela e com o ponteiro.

## Consequências

- Só a figura se move. Não sobra contorno claro para borrar, nos dois temas.
- O recorte é segmentação clássica (sem modelo de IA) e depende de a ilustração estar sobre fundo liso. Imagem nova pede rodar `make-arm.py` e conferir as bordas.
- As texturas com alfa são ~40 KB maiores. Elas só baixam perto do contato, fora do orçamento da primeira tela.
