import type { I18nString, NonEmptyArray } from '../types/domain';
import type { OcticonName } from './github-icons';

/**
 * The six steps of GitHub flow as this portfolio's `<git-flow>` animation
 * walks through them — still GitHub flow's own skeleton (branch, commits, pull
 * request, checks, merge, cleanup), but written for readers who already know
 * it: each step carries the practice that matters when agents write much of
 * the code — worktrees for parallel agents, checkpoint commits rewritten into
 * history, review by risk, machine-first gates, squash, and a recovery path.
 * `cmds` are real commands (git / gh CLI / this repo's `npm run verify`), kept
 * under ~38 characters so they fit a phone's terminal line; `why` is the
 * one-line reason the step exists.
 */
export interface FlowStep {
  id: 'branch' | 'commit' | 'pr' | 'review' | 'merge' | 'clean';
  icon: OcticonName;
  /** Short name — fits the step rail's button. */
  short: I18nString;
  title: I18nString;
  text: I18nString;
  why: I18nString;
  /** Terminal lines typed out when the step is active (without the `$ `). */
  cmds: readonly string[];
  /** Pull-request status line while this step is current. */
  pr: I18nString;
}

export const FLOW_STEPS: NonEmptyArray<FlowStep> = [
  {
    id: 'branch',
    icon: 'gitBranch',
    short: { pt: 'Isolar', en: 'Isolate' },
    title: { pt: 'Uma tarefa, um worktree', en: 'One task, one worktree' },
    text: {
      pt: 'Cada tarefa, minha ou de um agente, ganha branch e worktree próprios. Vários agentes rodam em paralelo sem sobrescrever um ao outro, e nenhum tem caminho até a main.',
      en: 'Every task, mine or an agent’s, gets its own branch and worktree. Several agents run in parallel without overwriting each other, and none of them has a path to main.',
    },
    why: { pt: 'Paralelismo sem colisão.', en: 'Parallelism without collisions.' },
    cmds: ['git worktree add ../flow -b feat/flow', 'cd ../flow'],
    pr: { pt: 'ainda sem pull request', en: 'no pull request yet' },
  },
  {
    id: 'commit',
    icon: 'gitCommit',
    short: { pt: 'Commits', en: 'Commits' },
    title: { pt: 'Checkpoints viram história', en: 'Checkpoints become history' },
    text: {
      pt: 'O agente gera commits de checkpoint. Antes do PR, cada hunk passa por <code>git add -p</code> e o trabalho é reorganizado em commits atômicos, com o trailer <code>Co-Authored-By</code> identificando o que foi gerado por IA.',
      en: 'The agent produces checkpoint commits. Before the PR, every hunk goes through <code>git add -p</code> and the work is reorganized into atomic commits, with a <code>Co-Authored-By</code> trailer identifying what was AI-generated.',
    },
    why: { pt: 'Auditável: IA e humano continuam distinguíveis.', en: 'Auditable: AI and human changes stay distinguishable.' },
    cmds: ['git add -p', 'git commit -m "feat: flow"', 'git rebase -i origin/main'],
    pr: { pt: 'ainda sem pull request', en: 'no pull request yet' },
  },
  {
    id: 'pr',
    icon: 'gitPullRequest',
    short: { pt: 'Pull request', en: 'Pull request' },
    title: { pt: 'Revisão por risco, não por tamanho', en: 'Review by risk, not by size' },
    text: {
      pt: 'Diffs gerados por IA são extensos, e o risco se concentra em poucas linhas. A triagem começa pelo formato (<code>--stat</code>, arquivos alterados, lockfile). Autenticação, migrations, configuração e pacotes novos recebem leitura completa; o restante, testes e revisão pontual.',
      en: 'AI-generated diffs are large, and the risk concentrates in a few lines. Triage starts with the shape (<code>--stat</code>, files changed, lockfile). Authentication, migrations, configuration and new packages get a full read; the rest, tests and a targeted review.',
    },
    why: { pt: 'Atenção de revisão concentrada no que tem risco.', en: 'Review attention focused where the risk is.' },
    cmds: ['git diff origin/main... --stat', 'gh pr create --fill'],
    pr: { pt: 'aberto · aguardando revisão', en: 'open · awaiting review' },
  },
  {
    id: 'review',
    icon: 'comment',
    short: { pt: 'Verificar', en: 'Verify' },
    title: { pt: 'Verificação automática antes da revisão', en: 'Automated checks before review' },
    text: {
      pt: 'Typecheck estrito, testes e build rodam no hook de pre-push e no CI, com varredura de segredos. Falhas retornam ao agente, e a revisão humana só começa com o pipeline verde. Ajustes entram como commits novos, sem force push.',
      en: 'Strict typecheck, tests and build run in the pre-push hook and in CI, with secret scanning. Failures go back to the agent, and human review only starts on a green pipeline. Fixes land as new commits, no force push.',
    },
    why: { pt: 'Código gerado por IA e código escrito à mão passam pelos mesmos portões.', en: 'AI-generated and hand-written code go through the same gates.' },
    cmds: ['npm run verify', 'gh pr checks --watch'],
    pr: { pt: 'aberto · verificação ok', en: 'open · checks passing' },
  },
  {
    id: 'merge',
    icon: 'gitMerge',
    short: { pt: 'Merge', en: 'Merge' },
    title: { pt: 'Squash na main', en: 'Squash into main' },
    text: {
      pt: 'Squash merge: a main recebe um commit por mudança, com o título do PR, e permanece linear. Branch e worktree são removidos em seguida, e o histórico segue fácil de bisseccionar.',
      en: 'Squash merge: main receives one commit per change, titled like the PR, and stays linear. The branch and worktree are removed right after, and the history stays easy to bisect.',
    },
    why: { pt: 'Main linear, uma mudança por commit.', en: 'A linear main, one change per commit.' },
    cmds: ['gh pr merge --squash --delete-branch', 'git worktree remove ../flow'],
    pr: { pt: 'merged na main', en: 'merged into main' },
  },
  {
    id: 'clean',
    icon: 'tag',
    short: { pt: 'Recuperação', en: 'Recovery' },
    title: { pt: 'Recuperação e rollback', en: 'Recovery and rollback' },
    text: {
      pt: 'Se uma regressão chegar à main: <code>bisect run</code> isola o commit que a introduziu, <code>revert</code> desfaz sem reescrever o histórico e o <code>reflog</code> recupera o que um agente tenha apagado. Force push só com <code>--force-with-lease</code>, em branch própria.',
      en: 'If a regression reaches main: <code>bisect run</code> isolates the commit that introduced it, <code>revert</code> undoes it without rewriting history, and the <code>reflog</code> recovers anything an agent deleted. Force push only with <code>--force-with-lease</code>, on a branch of its own.',
    },
    why: { pt: 'Toda mudança é rastreável e reversível.', en: 'Every change is traceable and reversible.' },
    cmds: ['git bisect run npm test', 'git revert <sha>', 'git reflog -5'],
    pr: { pt: 'merged · branch apagada', en: 'merged · branch deleted' },
  },
];

/** Static chrome strings the `<git-flow>` element renders itself. */
export const FLOW_UI = {
  repo: 'andreterra16-dev/oficina-digital',
  visibility: { pt: 'público', en: 'public' } satisfies I18nString,
  prTitle: 'feat: github flow',
  prNumber: '#12',
  stepOf: { pt: 'passo', en: 'step' } satisfies I18nString,
  why: { pt: 'por quê', en: 'why' } satisfies I18nString,
  play: { pt: 'Reproduzir', en: 'Play' } satisfies I18nString,
  pause: { pt: 'Pausar', en: 'Pause' } satisfies I18nString,
  prev: { pt: 'Passo anterior', en: 'Previous step' } satisfies I18nString,
  next: { pt: 'Próximo passo', en: 'Next step' } satisfies I18nString,
  steps: { pt: 'Passos do GitHub flow', en: 'GitHub flow steps' } satisfies I18nString,
  graphLabel: {
    pt: 'Grafo de commits mostrando uma branch saindo da main, recebendo commits, passando por pull request e voltando por merge.',
    en: 'Commit graph showing a branch leaving main, collecting commits, going through a pull request and coming back by merge.',
  } satisfies I18nString,
  deleted: { pt: 'branch apagada', en: 'branch deleted' } satisfies I18nString,
  published: { pt: 'publicado', en: 'published' } satisfies I18nString,
} as const;
