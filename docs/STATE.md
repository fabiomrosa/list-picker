# list-picker state

A snapshot of what exists in this repository now, not a history: the code wins over this file (if
they disagree, fix this file), and `git log` keeps the history. Every slice's pull request updates
it (SESSION §3.7). "Last session" keeps the three newest entries; CI fails a fourth
(`scripts/check-docs.py`).

## Capabilities
None yet: the repository holds only docs, skills, hooks and the CI checks (size, frozen files, docs,
secrets). The published packages (`@list-picker/core` 1.0.0, `@list-picker/vanilla` 1.0.1) come
from the old code; the rewrite continues their versions (REWRITE.md §4).

## Modules
None yet.

## Public API
None yet.

## Known issues
None.

## Last session
- **2026-12-15, L7.1, the restart:** list-picker is redone from zero on keel (REWRITE.md). The old
  tree was removed (`git rm -r`) and keel's lib scaffold written; the old code is a reference in
  `labs/list-picker-legacy`, ported test-first. Until L7.2 the `gate` job runs the docs and plan
  checks, and the Pages workflow is left out, so the live site stays as last deployed. Milestones
  and slices go on from M7 and L7.1.
- **Next:** the M7 plan (the survey, DEC-30, the rewrite's milestones), then L7.2.
