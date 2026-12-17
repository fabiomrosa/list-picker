# list-picker state

A snapshot of what exists in this repository now, not a history: the code wins over this file (if
they disagree, fix this file), and `git log` keeps the history. Every slice's pull request updates
it (SESSION §3.7). "Last session" keeps the three newest entries; CI fails a fourth
(`scripts/check-docs.py`).

## Capabilities
An npm workspace with `packages/core` and `packages/vanilla`, with core 1.0.0's whole API
rewritten: the linked list and
its Index, the Board's lists and cards (added, changed, moved, swapped and removed), its events and
the Snapshot. `@list-picker/core` is ready to publish again at 1.0.0's next version (M11). It
builds, and `npm run verify` (Biome, `tsc`, Vitest with the 80% line floor, the build, and
`scripts/check-pack.ts` on the packed package) is CI's `gate` job; lint and types run before each
commit (`.agents/gate.json`). Besides it, keel's docs, skills, hooks and CI checks, and the Astro
site template in `site/`, outside the workspace until M12. The published packages
(`@list-picker/core` 1.0.0, `@list-picker/vanilla` 1.0.1) come from the old code; the rewrite
continues their versions (REWRITE.md §4). `packages/vanilla` holds the drag engine's rewrite (M8):
so far a card is dragged by pointer to any list, and a list by its handle among the lists (scrolling
a list or the board near its edges), its Clone following the pointer and a Placeholder at the drop
target, dropped on the Board and in the DOM, or abandoned with Esc; a focused card moves in its list
and across lists with the keyboard (Space, the arrows, Space or Esc); checked in Chrome by
Playwright (`e2e/`, on a test page) as the last step of `npm run verify`.

## Modules
`packages/core`: `LinkedList` (`linked-list.ts`), `Board` (`board.ts`) and its `Emitter`
(`emitter.ts`). `packages/vanilla`: `createDrag` (`drag.ts`), its keyboard (`keyboard.ts`) and
`landed` (`landed.ts`). Tests and types resolve the packages' names to their `src`
(`vitest.config.ts`, the root tsconfig's `paths`). `bench/` times the Board against an array board
(`npm run bench`, record 0001).

## Public API
`@list-picker/core`: `LinkedList`, `Node`, and `Board` (add, remove and read lists and cards,
`updateList`, `updateCard`, `moveCard`, `moveList`, `swapCards`, `neighbours`, `on`, `snapshot`),
`MoveEvent`, `BoardEvents` and `Snapshot`; `@list-picker/vanilla`: `createDrag(root, board)`,
`Drag`.

## Known issues
- `.github/workflows/pages.yml` is left out until the site's milestone (REWRITE.md §6), although
  CONVENTIONS and SITE.md describe it: the live site stays as last deployed.

## Last session
- **2026-12-17, L8.11, the keyboard across lists, and Esc:** ← → to the neighbouring list's same
  position or end, Esc back to the pick-up, the focus leaving (not to the card's controls) drops it;
  Chrome checks the focus kept across moves.
- **2026-12-17, L8.10, a card picked up with the keyboard:** `keyboard.ts`: Space on a focused card
  picks it up, ↑ ↓ move it a place (one `board.moveCard` each, the focus kept), Space drops; the
  test page's cards are focusable; GOTCHAS' `focusout` on a moved element.
- **2026-12-17, L8.9, lists by a handle:** a `[data-lp-list]` pressed by its
  `[data-lp-list-handle]` is dragged among its siblings by their horizontal middles and dropped
  with `board.moveList`; the test page's lists have titles as handles.
- **Next:** L8.12, a list moved with the keyboard (PLAN).
