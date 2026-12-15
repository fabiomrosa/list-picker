# list-picker state

A snapshot of what exists in this repository now, not a history: the code wins over this file (if
they disagree, fix this file), and `git log` keeps the history. Every slice's pull request updates
it (SESSION §3.7). "Last session" keeps the three newest entries; CI fails a fourth
(`scripts/check-docs.py`).

## Capabilities
An npm workspace with `packages/core`: the linked list and its Index, and the Board's lists and
cards, changing, moving cards and lists, the events and the Snapshot, so far. It builds, and `npm
run verify` (Biome, `tsc`, Vitest with the 80% line floor, the build) is CI's `gate` job; lint and
types run before each commit (`.agents/gate.json`). Besides it, keel's docs, skills, hooks and CI
checks, and the Astro site template in `site/`, outside the workspace until M12. The published
packages (`@list-picker/core` 1.0.0, `@list-picker/vanilla` 1.0.1) come from the old code; the
rewrite continues their versions (REWRITE.md §4).

## Modules
`packages/core`: `LinkedList` (`linked-list.ts`), `Board` (`board.ts`) and its `Emitter`
(`emitter.ts`); neighbours and swaps come in L7.12.

## Public API
`@list-picker/core`: `LinkedList`, `Node`, and `Board` (add, remove and read lists and cards,
`updateList`, `updateCard`, `moveCard`, `moveList`, `on`, `snapshot`), `MoveEvent`, `BoardEvents`
and `Snapshot`.

## Known issues
- The published packages' READMEs on npm link to `packages/core` and `packages/vanilla` on `main`,
  which 404 until the rewrite brings the packages back.
- `.github/workflows/pages.yml` is left out until the site's milestone (REWRITE.md §6), although
  CONVENTIONS and SITE.md describe it: the live site stays as last deployed.

## Last session
- **2026-12-15, L7.11, changing a value:** `LinkedList.replace`, `Board.updateList` and
  `Board.updateCard` from legacy L4.8 test-first: the value changes in place, the position and the
  cards stay, one `change` and no `move`; an unknown id at its level throws.
- **2026-12-15, L7.10, the Snapshot:** `Board.snapshot()` from legacy L1.10 test-first: frozen at
  every level the library creates, cached until the Board changes, dropped before any listener
  runs. The Board's property test checks it after every step.
- **2026-12-15, L7.9, events:** the `Emitter` (`emitter.ts`) and `Board.on` from legacy L1.9
  test-first: `move` names the new neighbours (DEC-36), then `change`; adds and removes emit
  `change`. Every listener runs, the first error is rethrown after, and the change stays.
- **Next:** L7.12, neighbours and swaps.
