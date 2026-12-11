<div align="center">

<img src="assets/logo-mark-duotone.svg" width="64" height="64" alt="Marca AR de André Ricco Terra, metade Warm Forge (laranja) metade Cold Steel (azul), os dois temas do site">

<h1>André Ricco Terra</h1>

<b>Desenvolvedor web · Estudante de IA aplicada</b>
<br>
Campo Grande, MS · Brasil · Inglês avançado · Remoto ou híbrido

<br><br>

[![Site](https://img.shields.io/badge/site-portifolioweb--andreterra.netlify.app-1B1917?style=flat-square)](https://portfolioweb-andreterra.netlify.app/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-André%20Ricco-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/andr%C3%A9-ricco-1674b8283/)
[![E-mail](https://img.shields.io/badge/e--mail-andre.terra16%40gmail.com-E4622E?style=flat-square)](mailto:andre.terra16@gmail.com)
[![CI](https://github.com/andreterra16-dev/oficina-digital/actions/workflows/ci.yml/badge.svg)](https://github.com/andreterra16-dev/oficina-digital/actions/workflows/ci.yml)
[![Licença MIT](https://img.shields.io/badge/c%C3%B3digo-MIT-7E8C91?style=flat-square)](LICENSE)

<br>

<img src="assets/andre-portrait-circle.png" width="200" height="200" alt="André Ricco Terra">

</div>

<br>

## Sobre

Minha base é engenharia: análise de projetos, planejamento e controle de produção (PCP) em operação industrial de corte e dobra, projetos mecânicos, elétricos e de construção civil, produzindo laudos e relatórios técnicos. Hoje levo essa forma de pensar para o desenvolvimento web: trabalho como desenvolvedor web na Salomão Santos Consultoria e Tecnologia e estudo IA aplicada, principalmente construindo projetos reais.

Nos projetos trabalho de ponta a ponta: interface em React/Next.js, API em Node.js, dados em PostgreSQL e IA aplicada a problemas de operação, procurando entender o problema antes de escrever a primeira linha de código.

Este repositório é o meu portfólio pessoal, a **Oficina Digital**: o código da página, a documentação de como ela foi construída e as decisões técnicas por trás dela.

## Stack

O que uso no dia a dia nos projetos (ver **Projetos** abaixo), não necessariamente tudo o que roda *este* site.

<p>
  <img src="https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React">
  <img src="https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker">
  <img src="https://img.shields.io/badge/OpenAI%20API-412991?style=flat-square&logo=openai&logoColor=white" alt="OpenAI API">
  <img src="https://img.shields.io/badge/Tailwind%20CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
</p>

Nesta página em si, o 3D usa **Blender** (a oficina, modelada e iluminada por script), **Three.js** (as cenas WebGL), **GSAP** (a coreografia amarrada à rolagem), **Lenis** (rolagem suave), **postprocessing** (bloom) e **Zdog** (objetos flutuantes em pseudo-3D), tudo empacotado no build.

| Frente | O que cobre |
| --- | --- |
| **Engenharia de IA** | Integrar modelos de linguagem (LLMs) a produtos reais: buscar a informação certa antes de responder (RAG), agentes que executam tarefas, automação de processos e avaliação da qualidade das respostas |
| **Desenvolvimento web** | Interfaces e sistemas completos com React, Next.js e Node.js |
| **Dados & infraestrutura** | Bancos de dados (SQL/PostgreSQL), empacotamento de aplicações com Docker e dashboards |

## Projetos

Uma seleção de projetos web, de uma plataforma completa a ferramentas pontuais. O **Salomão Select** é o projeto principal e a minha principal base de aprendizado: é nele que pratico arquitetura, modelagem de dados e IA aplicada. No site, os projetos ficam num mapa com o Select no centro; cada um abre um painel com o contexto, o que eu fiz, como funciona e o que aprendi.

<table>
<tr>
<td width="60"><b>01</b></td>
<td>

**[Salomão Select](https://select.salomaosantosconsultec.com.br/)** · plataforma web · projeto principal
Sistema de recrutamento internacional com etapas revisadas por pessoas: funil de 7 fases, matching por Smart Tags com pesos e Carta de Indicação bilíngue redigida com ajuda de IA.
`Next.js 16` `React 19` `TypeScript` `PostgreSQL + Prisma` `OpenAI GPT-4.1 · 4.1-mini · 4o-mini`
[repositório →](https://github.com/andreterra-lgtm/BANCO-DE-TALENTOS)

</td>
</tr>
<tr>
<td><b>02</b></td>
<td>

**[Portal Salomão Santos](https://salomaosantosconsultec.com.br/)** · site institucional
Site institucional de uma consultoria, com uma página HTML pré-renderizada por rota, textos em dicionários de tradução, testes de navegador com axe e publicação por versão.
`React 18` `TypeScript` `Vite` `Playwright + axe` `Vitest`
[repositório →](https://github.com/andreterra-lgtm/LP-SALOM-O-SANTOS)

</td>
</tr>
<tr>
<td><b>03</b></td>
<td>

**[Calculadora de Contratação](https://calculadoracontratacao.salomaosantosconsultec.com.br/)** · ferramenta web
Quanto custa, de fato, uma contratação CLT, em dois perfis: quem contrata parte do líquido e chega ao custo total, comparando os regimes tributários; o funcionário vê holerite, pacote anual, FGTS e verbas na dispensa. O cálculo roda no servidor.
`React 19` `TypeScript` `Vite` `Netlify Functions` `Vitest`
Código privado.

</td>
</tr>
<tr>
<td><b>04</b></td>
<td>

**[Lojas Frutos de Goiás em Cuiabá](https://lojascuiaba.frutosdegoiasmt.com.br/)** · diretório de lojas
Diretório das 8 lojas de Cuiabá (MT), com uma página por loja (WhatsApp, rota, compartilhar), painel interno com QR codes para o marketing, sitemap e dados estruturados.
`React 19` `React Router 8` `TypeScript` `Vite` `Vercel`
Código privado.

</td>
</tr>
<tr>
<td><b>05</b></td>
<td>

**[Seja um Lojista Frutos de Goiás](https://www.sejafrutosdegoias.com.br/)** · landing page
Site para quem quer abrir uma loja licenciada, com calculadora de investimento, feito sem framework (TypeScript com Vite, até 12 KB de JS na home) e com testes de unidade, ponta a ponta e acessibilidade.
`TypeScript` `Vite` `Vitest` `Playwright` `Vercel Functions`
Código privado.

</td>
</tr>
<tr>
<td><b>06</b></td>
<td>

**[Calculadora de Precificação](https://calculadorasalomaosantos.netlify.app/)** · ferramenta web
Custo da mercadoria (CMV) e preço sugerido para sorveterias, recalculado enquanto a pessoa digita e pensado para um tablet no balcão.
`React 18` `TypeScript` `Vite` `EmailJS` `Netlify Identity`
[repositório →](https://github.com/andreterra-lgtm/Calculadora-Frutos-de-Goi-s)

</td>
</tr>
</table>

## Dentro da página

Algumas partes da página são interativas:

- **Abertura em terminal** · na primeira visita, um terminal lista as seções da página na ordem em que aparecem e a tela sobe como um portão de oficina. Uma vez por sessão; qualquer tecla ou clique a faz subir na hora.
- **Terminal de comandos** · Ctrl+K, `/` ou o botão `>_` do cabeçalho abrem um terminal que leva a qualquer seção, abre um projeto, escolhe uma ferramenta na Bancada de IA, troca tema, idioma e 3D, e abre os links de contato. Um endereço que não existe cai numa página 404 no mesmo terminal.
- **A Oficina (corte e dobra)** · atrás da abertura existe uma oficina em 3D, que acende as luminárias uma a uma quando a página carrega. Ao rolar, a câmera desce até a bancada: um laser recorta uma chapa de aço (com faíscas que só saem enquanto você rola), a sucata sai e a peça é dobrada, dobra a dobra, até virar o monitor que abre a Bancada de IA. É a minha trajetória, do PCP de corte e dobra ao software, contada em uma rolagem. A cena acompanha o tema, tem três níveis de qualidade e um botão **3D** no cabeçalho que a desliga (modo leitura). Detalhes em [docs/oficina-3d.md](docs/oficina-3d.md).
- **Bancada de IA** · um terminal onde cada peça da minha stack (React, RAG, Docker, SQL…) é um comando. Clicar numa peça, ou só digitar o nome dela, monta no centro do terminal uma ilustração em pixel art, pixel por pixel, com a explicação de como uso aquilo na prática logo abaixo. Funciona com toque no celular e com teclado no desktop (`Tab` completa o nome). Acima do terminal, um painel de ferramentas em 3D mostra cada peça como uma ferramenta pendurada (a furadeira é LLM, o martelo é PostgreSQL…): a peça escolhida sai do gancho e gira, e clicar numa ferramenta escolhe a peça no terminal.
- **GitHub flow com agentes de IA** · depois do mapa, uma animação que constrói, etapa por etapa, o caminho de uma mudança até a `main`, com os comandos reais de cada uma: worktree isolado por tarefa, commits de checkpoint reorganizados em commits atômicos, revisão orientada a risco, verificação automática antes da revisão humana, squash merge e recuperação (`bisect`, `revert`, `reflog`). Tem play/pausa e dá para pular para qualquer etapa.
- **Prancheta e fim do expediente** · no "Sobre", a trajetória da engenharia ao código vira uma folha de desenho técnico que se desenha enquanto você rola: uma peça de corte e dobra, com cotas, vira uma janela de software, e a lista de materiais é a própria trajetória. No contato, o expediente da oficina termina: as luzes baixam para um tom quente e uma luminária acende sobre o personagem, que acena se despedindo. A troca de tema também muda a luz das cenas 3D, de forja quente para aço frio, com transição.
- **Mapa de projetos** · os projetos num desenho técnico: o Salomão Select, projeto principal, é o centro, e os demais saem de uma linha ao lado dele, cada um com o tipo de projeto (site institucional, ferramenta web, landing page…). As linhas se desenham conforme o mapa entra na tela, um sinal percorre a linha principal, o centro pulsa, passar o mouse acende a ligação do projeto e o projeto aberto ganha uma ligação tracejada em movimento, tudo em CSS e parado para quem prefere menos movimento. O Select abre aberto; clicar num projeto (ou usar o teclado) abre o painel dele logo abaixo, com contexto, o que eu fiz, como funciona, o que aprendi, as tecnologias e, no Select e no portal, os números contados no repositório. O endereço vira um link para aquele projeto (`#projeto-<id>`). Sem JavaScript, todos os painéis aparecem, um embaixo do outro.
- **Por dentro do Salomão Select** · com o Select aberto no mapa, logo abaixo do painel dele, um bloco que abre sob demanda mostra onde a IA entra no produto e onde ela fica de fora de propósito, cada ponto com o ADR que o explica; a triagem que lê o banco inteiro, numa esteira em 3D em que currículos fictícios passam pelos vetores, pelo modelo barato e pelo forte; cinco decisões técnicas em formato de folha técnica, que se desenham com a rolagem; e um Kanban com cards fictícios e a regra de movimento do produto: arraste (ou toque, ou use o teclado) e veja qual ação a coluna pede, ou por que ela recusa o card.
- **Personagem em 3D** · o meu boneco (na abertura e no "Acabamento") ganha profundidade de verdade: o corpo se destaca do fundo e acompanha o mouse, "respira" e recebe uma luz que se move. Em volta dele flutuam objetos em pseudo-3D (cubo, anel, hexágono e `</>`). Em quem prefere menos movimento, ou sem WebGL por hardware, fica a imagem estática de sempre.
- **A despedida** · no contato, o personagem respira e acena. É um boneco com esqueleto montado no Blender a partir da ilustração: o cotovelo e o pulso dobram, a mão vem um tempo atrás do braço. A animação é renderizada no tamanho em que aparece e chega como um vídeo leve (AV1, ~145 KB). Ele acena quando aparece, quando você volta até ele e quando o ponteiro chega perto.

### Versionamento e revisão de código gerado por IA

É o fluxo que a animação mostra. Agentes de IA produzem diffs grandes em pouco tempo; os controles abaixo mantêm o histórico auditável e a `main` estável:

- **Isolamento por worktree.** Cada tarefa, humana ou de um agente, tem branch e `git worktree` dedicados, o que permite agentes em paralelo sem colisão. Nenhum agente tem acesso direto à `main`, que é protegida.
- **Commits atômicos com autoria rastreável.** Os commits de checkpoint do agente passam por `git add -p` hunk a hunk e são reorganizados em commits atômicos no padrão Conventional Commits (`feat` / `fix` / `docs` / `chore`), com o trailer `Co-Authored-By` identificando o que foi gerado por IA.
- **Revisão orientada a risco.** A triagem começa pelo formato do diff (`--stat`, arquivos alterados, lockfile). Autenticação, migrations, configuração e dependências novas recebem leitura completa; o restante, testes e revisão pontual.
- **Portões automáticos antes da revisão humana.** `npm run verify` (typecheck estrito + build) e a suíte de testes rodam no hook e no CI, com varredura de segredos. Falhas voltam para o agente; dependência nova só entra com o diff do lockfile revisado.
- **Squash merge numa `main` linear**: um commit por mudança, com o título do PR, e a `main` sempre publicável (ela alimenta o deploy no Netlify).
- **Recuperação e rollback.** `git bisect run` isola o commit que introduziu uma regressão, `git revert` desfaz sem reescrever o histórico e o `reflog` recupera o que um agente tenha apagado. Reescrita de histórico só com `--force-with-lease`, em branch própria.
- **Repositório sem ruído**: `node_modules`, ferramentas de agente de IA e material de terceiros ficam no `.gitignore`; arquivos gerados dizem, no topo, de onde vieram.

O padrão de commits dá para conferir no histórico deste repositório.

## Como é feito

Uma página única, sem servidor, publicada no Netlify. O conteúdo é escrito em TypeScript estrito (`src/`), e um build com esbuild gera a página estática. O detalhe está em [docs/arquitetura.md](docs/arquitetura.md). Em resumo:

- **Chega pronta.** O `index.html` traz um retrato pré-renderizado da página, legível sem JavaScript e por buscadores. O primeiro conteúdo caiu de ~3,4 s para ~1,4 s num celular lento.
- **Leve.** O 3D, as capas e os efeitos só baixam perto da tela e nunca para quem desligou o 3D, pede menos movimento ou não tem WebGL por hardware. A primeira tela tem orçamento de peso testado no CI (36 requisições, 300 KB de imagens e fontes).
- **3D gerado por código.** A oficina é modelada e iluminada no Blender por script, com a luz assada numa textura, e renderizada com Three.js ([docs/oficina-3d.md](docs/oficina-3d.md)). O personagem da abertura é uma foto com relevo ([docs/3d-character.md](docs/3d-character.md)), e o da despedida, um boneco com esqueleto renderizado no Blender ([docs/despedida.md](docs/despedida.md)).
- **Acessível.** Teclado nos elementos interativos, versão para "reduzir movimento" e modo leitura, e axe sem violações WCAG 2.1 A/AA nos dois temas.
- **Testada.** Cada PR roda typecheck, build, testes no navegador e a conferência do retrato pré-renderizado.

## Rodando localmente

Requer Node 22.

```bash
npm ci
npm run verify   # typecheck estrito + build
npm test         # a página num navegador headless
```

Depois, sirva a pasta por um servidor estático (por exemplo `npx serve .`) e abra o `index.html`. O guia completo, com o que o CI confere e o fluxo de PR, está em [CONTRIBUTING.md](CONTRIBUTING.md).

## Documentação

| | |
| --- | --- |
| [Arquitetura](docs/arquitetura.md) | Do código ao arquivo publicado: build, pré-renderização, carregamento, componentes, testes |
| [Decisões (ADR)](docs/decisoes/) | O porquê de cada escolha técnica, com contexto e consequências |
| [A Oficina 3D](docs/oficina-3d.md) | A cena de corte e dobra, o painel de ferramentas e a linha de triagem |
| [Personagem 3D](docs/3d-character.md) | O *depth photo* da abertura e do "Acabamento" |
| [A despedida](docs/despedida.md) | O boneco com esqueleto no Blender e o pipeline de vídeo |
| [Changelog](CHANGELOG.md) | O que mudou em cada etapa |
| [Como contribuir](CONTRIBUTING.md) | Ambiente, comandos, convenções e fluxo de PR |

## Licença

O código é [MIT](LICENSE). Retratos, ilustrações e a marca pessoal são © André Ricco Terra, com todos os direitos reservados, e as capturas de projetos pertencem aos respectivos titulares. As fontes são OFL. Os detalhes estão em [assets/README.md](assets/README.md).

## Contato

- **E-mail:** [andre.terra16@gmail.com](mailto:andre.terra16@gmail.com)
- **LinkedIn:** [linkedin.com/in/andré-ricco](https://www.linkedin.com/in/andr%C3%A9-ricco-1674b8283/)
- **GitHub:** [@andreterra16-dev](https://github.com/andreterra16-dev)

Tem um projeto de web, dados ou IA em mente? Sempre aberto a conversar.

<br>

<p align="center"><sub>© 2026 André Ricco Terra · Oficina Digital</sub></p>
