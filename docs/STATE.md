# list-picker state

A snapshot of what exists in this repository now, not a history: the code wins over this file (if
they disagree, fix this file), and `git log` keeps the history. Every slice's pull request updates
it (SESSION §3.7). "Last session" keeps the three newest entries; CI fails a fourth
(`scripts/check-docs.py`).

## Capabilities
An npm workspace with `packages/core`, empty: it builds, and `npm run verify` (Biome, `tsc`,
Vitest with the 80% line floor, the build) is CI's `gate` job; lint and types run before each
commit (`.agents/gate.json`). Besides it, keel's docs, skills, hooks and CI checks, and the Astro
site template in `site/`, outside the workspace until M12. The published packages
(`@list-picker/core` 1.0.0, `@list-picker/vanilla` 1.0.1) come from the old code; the rewrite
continues their versions (REWRITE.md §4).

## Modules
`packages/core`: a smoke test only; L7.4 adds the model.

## Public API
None yet.

## Known issues
- The published packages' READMEs on npm link to `packages/core` and `packages/vanilla` on `main`,
  which 404 until the rewrite brings the packages back.
- `.github/workflows/pages.yml` is left out until the site's milestone (REWRITE.md §6), although
  CONVENTIONS and SITE.md describe it: the live site stays as last deployed.

## Last session
- **2026-12-15, L7.3, the runnable skeleton:** the workspace builds, formats and tests, and CI's
  `gate` runs `npm run verify` instead of L7.1's stand-in. The tests' aliases to `src`
  (`vitest.config.ts`, `paths`) wait for the first import of a package by name (M8). README's
  Running, GOTCHAS and the plan view follow in a docs pull request, to keep this one within 15
  files.
- **2026-12-15, L7.2, the product and its decisions:** PRODUCT is back word for word, the old
  DEC-06 to DEC-18 are DEC-31 to DEC-43 (each heading ends "(from `list-picker-legacy` DEC-nn)"),
  and AGENTS has the project's paragraph and the library's non-negotiables.
- **2026-12-15, L7.1, the restart:** list-picker is redone from zero on keel (REWRITE.md). The old
  tree was removed (`git rm -r`) and keel's lib scaffold written; the old code is a reference in
  `labs/list-picker-legacy`, ported test-first. The Pages workflow is left out, so the live site
  stays as last deployed. Milestones and slices go on from M7 and L7.1.
- **Next:** L7.4, the linked list.
