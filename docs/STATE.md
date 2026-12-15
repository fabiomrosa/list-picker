# list-picker state

A snapshot of what exists in this repository now, not a history: the code wins over this file (if
they disagree, fix this file), and `git log` keeps the history. Every slice's pull request updates
it (SESSION §3.7). "Last session" keeps the three newest entries; CI fails a fourth
(`scripts/check-docs.py`).

## Capabilities
None yet: the repository holds keel's docs, skills, hooks and CI checks (title, size, frozen
files, review, changelog, docs, plan, secrets), and the Astro site template in `site/`, not built
yet. The published packages (`@list-picker/core` 1.0.0, `@list-picker/vanilla` 1.0.1) come
from the old code; the rewrite continues their versions (REWRITE.md §4).

## Modules
None yet.

## Public API
None yet.

## Known issues
- The published packages' READMEs on npm link to `packages/core` and `packages/vanilla` on `main`,
  which 404 until the rewrite brings the packages back.
- `.github/workflows/pages.yml` is left out until the site's milestone (REWRITE.md §6), although
  CONVENTIONS and SITE.md describe it: the live site stays as last deployed.

## Last session
- **2026-12-15, L7.1, the restart:** list-picker is redone from zero on keel (REWRITE.md). The old
  tree was removed (`git rm -r`) and keel's lib scaffold written; the old code is a reference in
  `labs/list-picker-legacy`, ported test-first. Until L7.2 the `gate` job runs the docs and plan
  checks, and the Pages workflow is left out, so the live site stays as last deployed. Milestones
  and slices go on from M7 and L7.1.
- **Next:** the M7 plan (the survey, DEC-30, the rewrite's milestones), then L7.2.
