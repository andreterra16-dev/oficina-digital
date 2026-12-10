# Changelog

As mudanças do site, por etapa. Cada etapa é um pull request com squash merge na `main`, e o número entre parênteses é o PR. O formato segue a ideia do [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), agrupado por etapa em vez de versão, porque o site é publicado continuamente.

## Não publicado

Fase 10: documentação oficial e despedida sem borrão.

- **Documentação.** README reorganizado como apresentação, com a referência técnica movida para `docs/`. Novos: arquitetura, registros de decisão (ADR), este changelog, guia de contribuição, licença e templates de PR e issue.
- **Despedida.** O retrato do contato é recortado do fundo (matte com borda descontaminada) e desenhado sobre um disco parado, nas cores do tema. O borrão do contorno no movimento acabou.
- **Aceno.** Virou um gesto com começo e fim: ao fim da entrada, ao voltar à tela e com o ponteiro. Os objetos em Zdog respondem com um pulso.
- **Animações.** Os loops infinitos que repintavam a cada quadro (scanlines, brilho do terminal, batida do mapa) passaram para o compositor ou ficaram estáticos.

## Dezembro de 2026

- **Mapa animado, textos técnicos e página mais leve** (#14). O mapa de projetos ganha animação em CSS guiada pela rolagem. Textos de versionamento mais técnicos. Fontes próprias declaradas no `load`, capas e efeitos carregados perto da tela, orçamento de peso no CI. LCP de ~1,9 s para ~1,4 s num celular lento.
- **Mapa de projetos e um tom de estudante** (#13). Os projetos viram um mapa com o Salomão Select no centro, com textos revisados.
- **A página chega pronta** (#12). Retrato pré-renderizado no `index.html`, `<head>` com previews e dados estruturados, acessibilidade (axe sem violações), testes no navegador e CI.
- **Caso do Salomão Select por dentro** (#11). Mapa da IA no produto, linha de triagem em 3D, decisões técnicas e um Kanban operável por teclado.
- **Polimento da Oficina** (#10). Monitor remodelado e desempenho.
- **Prancheta, fim do expediente e tema na iluminação** (#9). A trajetória como desenho técnico no "Sobre", a luz do contato que baixa com a rolagem, e as cenas 3D trocando de luz com o tema.
- **Linha de produção 3D na seção de Projetos** (#8).
- **Painel de ferramentas 3D na Bancada de IA** (#7).
- **A Oficina** (#6). Experiência 3D de corte e dobra guiada pela rolagem, com a sala modelada e iluminada no Blender por script.

## Novembro de 2026

- **Aceno em camadas** (#5). O braço que acena vira uma camada rígida e a mão fica nítida. Primeira documentação do 3D.
- **Animações imediatas e retratos responsivos** (#4). Texto do GitHub flow atualizado para o trabalho com agentes de IA.
- **Projetos principais em destaque** (#3). Calculadora de Contratação e o aceno do personagem.
- **Personagem em 3D** (#2). Three.js e Zdog, e a ilustração central no terminal.
- **Terminal com ilustrações em pixel e GitHub flow animado** (#1).

## Setembro de 2026

- A Bancada de IA reconstruída como um terminal de verdade. Camada visual de terminal: sequência de boot, CRT e glitch.
- README reescrito para quem recruta.

## Agosto de 2026

- Primeira versão do portfólio (Oficina Digital): página única, bilíngue, dois temas, publicada no Netlify.
