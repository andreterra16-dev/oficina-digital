# A despedida (contato)

No fim da página, o personagem respira e acena. A animação é **pré-renderizada no Blender**, no tamanho em que a página a mostra, e chega ao navegador como um vídeo curto. Nada é deformado nem reamostrado na máquina do visitante. Era isso que deixava as versões anteriores, em tempo real, sem nitidez ([ADR 0009](decisoes/0009-despedida-pre-renderizada.md)).

## A técnica: um boneco 2.5D com esqueleto

Não existe modelo 3D do personagem, só a ilustração. Modelar por script um rosto e um cabelo cacheado nesse estilo daria um resultado bem mais tosco que o desenho. Por isso a ilustração vira um **boneco de recorte com esqueleto**, a técnica de animação 2D profissional:

1. **Recorte** (`scripts/despedida/recorte.py`, Python). Separa a figura do fundo cinza com um matte de borda descontaminada, e define as partes que o esqueleto move:
   - a cabeça, acima do pescoço;
   - o braço levantado, dividido no cotovelo e no pulso: braço, antebraço e mão;
   - o corpo, que é o resto.

   Cada pixel, inclusive o fundo transparente, pertence à parte mais próxima, e essa divisão é borrada em alguns pixels, virando um mapa de peso por osso.
2. **Boneco** (`scripts/despedida/boneco.py`, Blender). A imagem vira uma malha fina, de uma célula a cada 4 px. Cada vértice recebe o peso do osso da sua parte, e cinco ossos (corpo, cabeça, braço, antebraço e mão) deformam a malha. O cotovelo e o pulso **dobram**: não é uma camada rígida girando.
3. **Movimento**, em curvas escritas à mão no script, a 30 quadros por segundo:
   - **respira** (4 s, em loop): o corpo se estica 0,45 %, e a cabeça e a mão levantada derivam devagar. Toda curva tem 4 s de período, então o loop fecha sem emenda;
   - **aceno** (4 s): a mesma respiração, mais o gesto:
     - uma pequena antecipação (a mão recua);
     - cerca de três balanços do antebraço;
     - a mão um tempo atrás do antebraço (*follow-through*);
     - o braço subindo um pouco;
     - a cabeça inclinando na direção da mão.

     O aceno começa e termina exatamente no primeiro quadro da respiração, então a página corta de um para o outro sem salto.
4. **Render** com Eevee, de câmera ortográfica, em 768×768 px. São as cores exatas do desenho, sem curva fílmica e com filtro de 0,9 px.
5. **Vídeo** (`scripts/despedida/run.ts`, ffmpeg). Cada clipe é posto sobre o disco que a própria página desenha atrás do retrato, capturado do CSS uma vez por tema. Cada um é codificado em AV1 e em H.264.

Para rodar tudo:

```bash
npm run build                 # o passo do disco fotografa a página atual
npm run assets:despedida      # recorte → Blender → disco → vídeos (~2 min)
npm run assets:despedida -- --encode   # só refaz os vídeos, com os quadros já renderizados
```

Isso exige Python com `pillow numpy scipy` (`$PYTHON` aponta outro executável), o Blender e o ffmpeg (`$FFMPEG`). Os intermediários ficam em `scripts/despedida/.build/`, fora do git.

## Arquivos

| Arquivo | O que é | Tamanho |
| --- | --- | --- |
| `assets/despedida/forja-respira.av1.mp4` | Respiração, tema Warm Forge, AV1 | ~60 KB |
| `assets/despedida/forja-aceno.av1.mp4` | Aceno, tema Warm Forge, AV1 | ~83 KB |
| `assets/despedida/forja-respira.h264.mp4` | Respiração, tema Warm Forge, H.264 | ~104 KB |
| `assets/despedida/forja-aceno.h264.mp4` | Aceno, tema Warm Forge, H.264 | ~139 KB |
| `assets/despedida/aco-respira.av1.mp4` | Respiração, tema Cold Steel, AV1 | ~61 KB |
| `assets/despedida/aco-aceno.av1.mp4` | Aceno, tema Cold Steel, AV1 | ~84 KB |
| `assets/despedida/aco-respira.h264.mp4` | Respiração, tema Cold Steel, H.264 | ~106 KB |
| `assets/despedida/aco-aceno.h264.mp4` | Aceno, tema Cold Steel, H.264 | ~141 KB |
| `assets/despedida/parado.webp` | O recorte parado, no mesmo enquadramento dos vídeos | ~50 KB |

Um visitante baixa **dois** desses vídeos: os do tema atual, no codec que o navegador decodifica (AV1 quando dá, ~145 KB no total). O download só começa quando o contato está a uma tela de distância.

## `<aceno-despedida>`

```html
<div class="contact-portrait">            <!-- o disco, pintado em CSS -->
  <aceno-despedida src="./assets/despedida/">
    <img src="./assets/despedida/parado.webp" alt="" …>   <!-- a imagem parada -->
  </aceno-despedida>
</div>
```

- **Estados (`data-state`):**
  - sem atributo: a imagem parada;
  - `live`: o vídeo está rodando;
  - `slot`: o vídeo falhou, e fica a imagem parada.

  O vídeo só aparece quando o primeiro quadro está de fato rodando. Como o enquadramento é idêntico, a troca não salta.
- **Quando acena:** quando o vídeo aparece pela primeira vez, quando o contato volta à tela depois de mais de 1,5 s fora, e quando o ponteiro chega ao retrato. Um aceno por vez. Durante o aceno, a respiração fica parada no primeiro quadro. Ao terminar, os dois clipes mostram o mesmo quadro, e a respiração segue.
- **`character-wave`:** cada aceno emite esse evento, que sobe pelo DOM. O `<zdog-orbit>` ao lado responde com um pulso.
- **Tema:** a troca de tema carrega os clipes do novo tema. A imagem parada cobre a troca até o novo vídeo rodar.
- **Sem vídeo:** com "reduzir movimento", no modo leitura, sem JavaScript, ou se o navegador recusar o autoplay (economia de energia no iOS), fica a imagem parada.
- **Pausa:** nada toca fora da tela nem com a aba em segundo plano.

## Mudando a animação

| Quero… | Onde |
| --- | --- |
| Outro enquadramento | `FRAME` em `recorte.py` (vale para a imagem parada e para o vídeo) |
| Juntas em outro lugar | `PIVOT`, `WRIST` e `NECK_Y` em `recorte.py`; `JOINTS` em `boneco.py` |
| Outro gesto | `idle()` e `wave()` em `boneco.py`: rotação de cada osso em função do tempo |
| Mais ou menos qualidade de vídeo | `-crf` em `run.ts` (o AV1 em 34 e o H.264 em 22, hoje) |
| Outro tema de cor | `THEMES` em `run.ts`, e o nome do arquivo em `aceno-despedida.ts` |

Depois de mudar o disco no CSS (`.contact-portrait`), rode `npm run build` e `npm run assets:despedida -- --encode`, para o vídeo e o disco continuarem iguais.
