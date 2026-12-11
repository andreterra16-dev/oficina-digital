# 0009. Despedida pré-renderizada no Blender, como vídeo

- **Status:** aceita (substitui a [0007](0007-membro-animado-em-camada-rigida.md))
- **Data:** dezembro de 2026
- **Onde:** `scripts/despedida/`, `src/components/aceno-despedida.ts`, [despedida.md](../despedida.md)

## Contexto

A despedida do contato era um *depth photo* em tempo real (Three.js): a ilustração numa malha com relevo, o braço que acena numa camada rígida e a figura recortada sobre um disco parado ([0007](0007-membro-animado-em-camada-rigida.md)). O recorte acabou com o rastro no contorno, mas a imagem continuava sem nitidez. Quatro fatores se somavam:

- a fonte tem só 813×799 px;
- a cena inclinava e deformava a textura a cada quadro, com filtro trilinear;
- o canvas tem um teto de pixels;
- as scanlines da página passavam por cima do rosto.

Além disso, o braço girava duro, sem dobrar o cotovelo nem o pulso.

## Decisão

A despedida passa a ser **renderizada offline** e entregue como vídeo:

- Um boneco 2.5D com esqueleto no Blender: a ilustração numa malha fina, com pesos por osso, e cinco ossos. O cotovelo e o pulso dobram.
- O movimento é escrito em curvas no script: respiração em loop e aceno com antecipação, *follow-through* e acomodação.
- O render sai em 768×768 px, no tamanho em que a página mostra o retrato, sobre o disco do próprio CSS, um vídeo por tema.
- Os vídeos vão em AV1 com H.264 de reserva. O navegador só reproduz quadros.

## Consequências

- **Nitidez:** cada pixel é o do render, sem reamostragem no navegador.
- **Mais leve:** o contato deixa de baixar o Three.js e as texturas da cena. Baixa ~145 KB de vídeo, e só perto da seção.
- **Sem ponteiro:** a cena não acompanha mais o mouse. Em troca, o aceno responde ao ponteiro.
- **O disco fica fixo no vídeo:** mudar o CSS do `.contact-portrait` exige rodar `npm run assets:despedida -- --encode`.
- **Regerar exige ferramentas:** Python, Blender e ffmpeg. Por isso não faz parte do build, e os vídeos são commitados.
- **A fonte continua sendo o limite:** com uma ilustração maior, o mesmo pipeline renderiza em resolução maior.
