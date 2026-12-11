/** The page's revision, printed in the footer's title block like the
 *  revision field of a technical drawing. Kept by hand and bumped with each
 *  phase's CHANGELOG entry: a git hash would change the build output on every
 *  commit, and the build output is committed (and checked by the CI). */
export const REVISAO = {
  numero: 13,
  data: { pt: '11/12/2026', en: '2026-12-11' },
  /** Machine-readable date for `<time datetime>`. */
  iso: '2026-12-11',
  changelog: 'https://github.com/andreterra16-dev/oficina-digital/blob/main/CHANGELOG.md',
} as const;
