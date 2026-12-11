# Como contribuir

Este é um portfólio pessoal, então mudanças de conteúdo partem do autor. Correções de bug, de acessibilidade e de desempenho são bem-vindas por issue ou pull request. Este guia também registra o fluxo que o próprio autor segue.

## Ambiente

- **Node 22** (o mesmo do CI) e npm.
- **Edge ou Chromium** para os testes. Localmente os scripts usam o Edge. Com `BROWSER_CHANNEL=` (vazio), usam o Chromium do Playwright: `npx playwright-core install chromium`.
- **Opcional:**
  - Python 3 com `pillow numpy scipy`, para regerar os mapas de profundidade (`scripts/depth/`) e o recorte da despedida (`scripts/despedida/`);
  - Blender, para regerar os modelos 3D e a despedida (`npm run assets:*`);
  - ffmpeg, para os vídeos da despedida.

```bash
npm ci
npm run verify     # typecheck estrito + build
npm test           # a página num navegador headless
```

Para ver a página, sirva a pasta por um servidor estático local (por exemplo `npx serve .`) e abra o `index.html`. O React vem por CDN, então é preciso estar online.

## Onde mexer

| Quero mudar… | Arquivo |
| --- | --- |
| Um texto, em português ou inglês | `src/data/translations.ts` |
| Um projeto do mapa | `src/data/projects.ts` |
| Uma habilidade da Bancada de IA, ou sua ilustração | `src/data/skills.ts`, `src/data/pixel-sprites.ts` |
| Layout, CSS, a ordem das seções | `Portfolio Andre Ricco.dc.html` (template e `<style>`) |
| O comportamento da página | `src/logic/component.ts` |
| Um componente visual | `src/components/<nome>.ts` |
| Uma cena 3D | `src/oficina/`, com o doc em [docs/oficina-3d.md](docs/oficina-3d.md) |

**Não edite à mão:**

- `components/`, `index.html` e o `<script data-dc-script>` do `.dc.html`: são saída do build;
- `prerender/pt.html`: é gerado por `npm run prerender`.

## Antes de abrir um PR

1. `npm run verify` passa.
2. Se o template ou o CSS mudou: `npm run build` e **depois** `npm run prerender`. O prerender renderiza a página já construída.
3. `npm test` passa, inclusive o axe e o orçamento de peso.
4. A saída do build está commitada. O CI roda `git diff --exit-code` depois do build.
5. O diff não traz dados pessoais, credenciais nem endereços internos. Arquivos `.env` nunca entram.

O CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) confere os quatro primeiros itens em cada PR.

## Branch, commit e PR

- **Branch** por mudança, saindo da `main` (`feat/…`, `fix/…`, `docs/…`). A `main` é publicada no Netlify a cada merge, então ela precisa estar sempre publicável.
- **Commits atômicos** no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/) (`feat`, `fix`, `perf`, `docs`, `test`, `chore`), em português. O corpo diz o porquê. Código gerado com ajuda de IA leva o trailer `Co-Authored-By`.
- **PR** com o template do repositório: o que muda, por quê, e como foi verificado.
- **Squash merge.** Um commit por PR na `main`, com o título do PR.
- **Decisões que mudam a arquitetura** ganham um registro em [docs/decisoes/](docs/decisoes/). A entrada no [CHANGELOG](CHANGELOG.md) acompanha o PR. A cada fase nova, atualize também a revisão e a data do carimbo do rodapé em `src/data/revisao.ts`.

## Convenções do código

- TypeScript estrito, sem `any`.
- Componentes visuais são custom elements que desenham em shadow DOM (veja [a armadilha do runtime](docs/arquitetura.md#custom-elements-e-o-runtime)).
- Todo efeito tem uma versão para "reduzir movimento" e para o modo leitura.
- Animação infinita em CSS só com `transform` e `opacity` ([ADR 0006](docs/decisoes/0006-animacoes-de-interface-em-css.md)).
- O que é pesado carrega sob demanda e só perto da tela ([ADR 0003](docs/decisoes/0003-3d-como-melhoria-progressiva.md)).
- Comentários explicam o porquê. O quê, o código já diz.
