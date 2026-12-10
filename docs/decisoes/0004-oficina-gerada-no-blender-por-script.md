# 0004. A oficina modelada e iluminada no Blender, por script

- **Status:** aceita
- **Data:** dezembro de 2026
- **Onde:** `scripts/blender/`, `assets/3d/oficina/`

## Contexto

A oficina de corte e dobra precisava de uma sala crível, com luz de luminárias e sombras, mas leve o bastante para rodar num celular. Iluminação em tempo real com sombras seria cara demais, e um modelo feito à mão na interface do Blender não teria como ser revisado nem regerado.

## Decisão

A sala, as ferramentas e a esteira são modeladas por scripts Python do Blender, rodados sem interface (`npm run assets:*`). A luz é assada numa textura de quatro canais, um por grupo de luminárias, e o shader da página a combina. Por isso as luminárias acendem uma a uma, e o tema troca a cor da luz ao vivo.

## Consequências

- O modelo é código: revisável num diff e regerável do zero.
- A luz custa uma consulta de textura por pixel, sem sombras em tempo real.
- Regerar exige o Blender instalado, e por isso não faz parte do build. Os arquivos gerados são commitados.
