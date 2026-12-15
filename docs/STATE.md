# list-picker state

A snapshot of what exists in this repository now, not a history: the code wins over this file (if
they disagree, fix this file), and `git log` keeps the history. Every slice's pull request updates
it (SESSION §3.7). "Last session" keeps the three newest entries; CI fails a fourth
(`scripts/check-docs.py`).

## Capabilities
An npm workspace with `packages/core`: the linked list and its Index, and the Board's lists and
cards, and moving cards and lists, so far. It builds, and `npm run verify` (Biome, `tsc`, Vitest
with the 80% line floor, the build) is CI's `gate` job; lint and types run before each commit
(`.agents/gate.json`). Besides it, keel's docs, skills, hooks and CI checks, and the Astro site
template in `site/`, outside the workspace until M12. The published packages (`@list-picker/core`
1.0.0, `@list-picker/vanilla` 1.0.1) come from the old code; the rewrite continues their versions
(REWRITE.md §4).

## Modules
`packages/core`: `LinkedList` (`linked-list.ts`) and `Board` (`board.ts`); events come in L7.9.

## Public API
`@list-picker/core`: `LinkedList`, `Node`, and `Board` (add, remove and read lists and cards,
`moveCard`, `moveList`).

## Known issues
- The published packages' READMEs on npm link to `packages/core` and `packages/vanilla` on `main`,
  which 404 until the rewrite brings the packages back.
- `.github/workflows/pages.yml` is left out until the site's milestone (REWRITE.md §6), although
  CONVENTIONS and SITE.md describe it: the live site stays as last deployed.

## Last session
- **2026-12-15, L7.8, moving a list, and the Board's invariants:** `Board.moveList` from legacy
  L1.8 test-first, and a property test of every Board operation against a nested-array model,
  with a floor on each of its 14 outcomes (each operation's change, refusal and same place).
- **2026-12-15, L7.7, moving a card:** `Board.moveCard` ported from legacy L1.7 test-first: within
  and across lists, to the end, `false` for a move to the same place, and 1.0.0's errors, all
  checked before the card is unlinked. No event yet (L7.9).
- **2026-12-15, L7.6, lists and cards on a Board:** `Board` ported from legacy L1.5 and L1.6
  test-first: add, remove and read lists and cards, a card-to-list map for O(1) lookups, and
  1.0.0's errors (an unknown list in `cards` or `addCard` is "unknown list"). No moves or events
  yet.
- **Next:** L7.9, events.
