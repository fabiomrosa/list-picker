# list-picker state

A snapshot of what exists in this repository now, not a history: the code wins over this file (if
they disagree, fix this file), and `git log` keeps the history. Every slice's pull request updates
it (SESSION §3.7). "Last session" keeps the three newest entries; CI fails a fourth
(`scripts/check-docs.py`).

## Capabilities
An npm workspace with `packages/core`: the linked list and its Index, and the Board's lists and
cards, so far. It builds, and `npm run verify` (Biome, `tsc`, Vitest with the 80% line floor, the
build) is CI's `gate` job; lint and types run before each commit (`.agents/gate.json`). Besides it,
keel's docs, skills, hooks and CI checks, and the Astro site template in `site/`, outside the
workspace until M12. The published packages (`@list-picker/core` 1.0.0, `@list-picker/vanilla`
1.0.1) come from the old code; the rewrite continues their versions (REWRITE.md §4).

## Modules
`packages/core`: `LinkedList` (`linked-list.ts`) and `Board` (`board.ts`); moves come in L7.7.

## Public API
`@list-picker/core`: `LinkedList`, `Node`, and `Board` (add, remove and read lists and cards).

## Known issues
- The published packages' READMEs on npm link to `packages/core` and `packages/vanilla` on `main`,
  which 404 until the rewrite brings the packages back.
- `.github/workflows/pages.yml` is left out until the site's milestone (REWRITE.md §6), although
  CONVENTIONS and SITE.md describe it: the live site stays as last deployed.

## Last session
- **2026-12-15, L7.6, lists and cards on a Board:** `Board` ported from legacy L1.5 and L1.6
  test-first: add, remove and read lists and cards, a card-to-list map for O(1) lookups, and
  1.0.0's errors (an unknown list in `cards` or `addCard` is "unknown list"). No moves or events
  yet.
- **2026-12-15, L7.5, the list's invariants:** a fast-check property test runs random inserts
  and removes on a `LinkedList` and an array model side by side, and checks PRODUCT's list
  invariants after each, the Index's nodes by identity. It counts each outcome (append, insert
  before, remove, and the three errors), and fails below 500 of any in 1000 runs.
- **2026-12-15, L7.4, the linked list:** `LinkedList` and `Node` ported from legacy L1.1 to L1.3
  test-first: append, insert before, remove, read in order and by id, the errors on a duplicate or
  unknown id. `replace` waits for L7.11. The smoke test is gone.
- **Next:** L7.7, moving a card.
