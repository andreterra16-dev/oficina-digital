# 0012. Abertura em terminal e terminal de comandos

- **Status:** aceita (revê em parte a [0010](0010-desenho-tecnico-no-lugar-de-efeitos.md))
- **Data:** dezembro de 2026
- **Onde:** `#abertura` no `<head>` e no começo do `<body>` do `Portfolio Andre Ricco.dc.html`, `src/components/terminal-comandos.ts`, `src/data/comandos.ts`, `404.html`

## Contexto

A 0010 tirou a sequência de boot junto com os efeitos de terminal (CRT, glitch, chuva digital). O boot fazia falta: ele abria a página no tom de oficina e de terminal que o resto do site usa. Mas a versão antiga só enfeitava, com linhas genéricas ("carregando a bancada…"). Ela também tocava a cada visita e esperava o runtime.

O terminal da Bancada de IA também ficava preso a uma seção, embora a página inteira use a linguagem de terminal.

## Decisão

- **A abertura volta, e apresenta a página.** As linhas seguem a ordem real das seções (planta, painel, projetos, sobre e contato) e terminam com "oficina aberta". Depois, a tela sobe como um portão de enrolar de oficina. São ~1,5 s.
- **Ela não atrapalha:**
  - é HTML e CSS estáticos, no primeiro desenho, antes do retrato pré-renderizado (o build insere o retrato depois de `<!-- /abertura -->`);
  - aparece uma vez por sessão (`sessionStorage`), nunca num link compartilhado (`#hash`) nem com "reduzir movimento";
  - qualquer tecla, clique, toque ou rolagem a faz subir na hora;
  - fica fora da árvore de acessibilidade (`aria-hidden`).
- **Terminal de comandos.** Ctrl+K (⌘K), `/` ou o botão `>_` do cabeçalho abrem um `<dialog>` modal nativo. Ele leva às seções, abre projetos, escolhe uma ferramenta na Bancada, troca tema, idioma e 3D, e abre os links de contato e o código do site. A busca ordena pelo nome do comando antes das descrições. Os comandos e os textos vêm da lógica da página (`src/data/comandos.ts`), no idioma ativo.
- **404 no estilo terminal** (`404.html`, servida pela Netlify com o status 404). Mostra o endereço pedido como texto e lista as seções.

## Consequências

- **Custo medido** num celular lento simulado (CPU 4×, 1,6 Mbps), contra o `main`: o maior desenho (LCP) passou de ~1,42 s para ~1,52 s. Esse foi o melhor resultado entre as variantes:
  - declarar a Martian Mono no início, para a abertura já sair nela, custava mais ~70 ms. Ela continua no `load`, e a abertura usa a fonte mono do sistema até lá;
  - as ripas do portão eram um gradiente repetido em tela cheia, e isso atrasava o primeiro desenho. Viraram um ladrilho de 50 px;
  - a animação do portão anima só `transform`, no compositor.
- **Tempo de bloqueio (TBT):** ficou ~0,2–0,3 s acima do `main` nas medições. Ele oscila até ±0,4 s entre rodadas da mesma versão, e nenhuma das partes, isolada, explicou a diferença.
- **Testes:**
  - a abertura aparece uma vez e some sozinha, sobe com uma tecla e fica fora de links compartilhados e de "reduzir movimento";
  - o terminal abre pelo teclado e pelo botão, acha e executa, e passa no axe;
  - a 404 responde com o status certo, não interpreta o endereço como HTML, aponta para seções que existem e passa no axe.
- **A vigiar:** a abertura passa a ser o primeiro contato com a página. Se uma mudança futura atrasar o runtime, ela não espera por ele, mas a página por baixo pode ainda estar montando quando o portão sobe.
