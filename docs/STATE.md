# list-picker state

A snapshot of what exists in this repository now, not a history: the code wins over this file (if
they disagree, fix this file), and `git log` keeps the history. Every slice's pull request updates
it (SESSION §3.7). "Last session" keeps the three newest entries; CI fails a fourth
(`scripts/check-docs.py`).

## Capabilities
An npm workspace with `packages/core`, with core 1.0.0's whole API rewritten: the linked list and
its Index, the Board's lists and cards (added, changed, moved, swapped and removed), its events and
the Snapshot. It builds, and `npm run verify` (Biome, `tsc`, Vitest with the 80% line floor, the
build) is CI's `gate` job; lint and types run before each commit (`.agents/gate.json`). Besides
it, keel's docs, skills, hooks and CI checks, and the Astro site template in `site/`, outside the
workspace until M12. The published packages (`@list-picker/core` 1.0.0, `@list-picker/vanilla`
1.0.1) come from the old code; the rewrite continues their versions (REWRITE.md §4).

## Modules
`packages/core`: `LinkedList` (`linked-list.ts`), `Board` (`board.ts`) and its `Emitter`
(`emitter.ts`); `bench/` times the Board against an array board (`npm run bench`, record 0001); the
package comes in L7.14.

## Public API
`@list-picker/core`: `LinkedList`, `Node`, and `Board` (add, remove and read lists and cards,
`updateList`, `updateCard`, `moveCard`, `moveList`, `swapCards`, `neighbours`, `on`, `snapshot`),
`MoveEvent`, `BoardEvents` and `Snapshot`.

## Known issues
- The published packages' READMEs on npm link to `packages/core` and `packages/vanilla` on `main`,
  which 404 until the rewrite brings the packages back.
- `.github/workflows/pages.yml` is left out until the site's milestone (REWRITE.md §6), although
  CONVENTIONS and SITE.md describe it: the live site stays as last deployed.

## Last session
- **2026-12-15, L7.13, the benchmark against arrays:** `bench/` from legacy L1.11, record 0001 and
  README's "The lab's question" with today's numbers. Arrays now win at 10 cards per list (0.8×):
  legacy's L4.24 made every move pay for `#emitMoves`, measured at legacy's commits (PLAN Later).
- **2026-12-15, L7.12, neighbours and swaps:** `Board.neighbours` and `Board.swapCards` from legacy
  L4.23 and L4.24 test-first. A swap emits a `move` per moved card, replayable with `moveCard`, then
  one `change`. The property test runs swaps too, at 1000 runs. Core has 1.0.0's whole API again.
- **2026-12-15, L7.11, changing a value:** `LinkedList.replace`, `Board.updateList` and
  `Board.updateCard` from legacy L4.8 test-first: the value changes in place, the position and the
  cards stay, one `change` and no `move`; an unknown id at its level throws.
- **Next:** L7.14, core's package.
