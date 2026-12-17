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
target, dropped on the Board and in the DOM (or on the Board alone, `moveElements: false`), or
abandoned with Esc; a focused card, or a list by its focused handle, moves with the keyboard (Space,
the arrows, Space or Esc); checked in Chrome by Playwright (`e2e/`, on a test page) as the last step
of `npm run verify`. `mount` draws a Board from the user's Renderers in that markup and follows its
changes by id (unit-tested; the test page uses it from L9.5).

## Modules
`packages/core`: `LinkedList` (`linked-list.ts`), `Board` (`board.ts`) and its `Emitter`
(`emitter.ts`). `packages/vanilla`: `createDrag` (`drag.ts`), `mount` (`mount.ts`), its keyboard
(`keyboard.ts`) and `landed` (`landed.ts`). Tests and types resolve the packages' names to their
`src` (`vitest.config.ts`, the root tsconfig's `paths`). `bench/` times the Board against an array
board (`npm run bench`, record 0001).

## Public API
`@list-picker/core`: `LinkedList`, `Node`, and `Board` (add, remove and read lists and cards,
`updateList`, `updateCard`, `moveCard`, `moveList`, `swapCards`, `neighbours`, `on`, `snapshot`),
`MoveEvent`, `BoardEvents` and `Snapshot`; `@list-picker/vanilla`: `createDrag(root, board,
options?)`, `Drag`, `DragOptions` (`moveElements`), `mount(root, board, renderers, options?)`,
`Mount`, `Renderers`.

## Known issues
- `.github/workflows/pages.yml` is left out until the site's milestone (REWRITE.md §6), although
  CONVENTIONS and SITE.md describe it: the live site stays as last deployed.

## Last session
- **2026-12-17, L9.2, `mount` follows the Board by id:** on `change` the Renderers run for new items
  only, and a microtask write moves only what is out of place (the longest run in order stays);
  after a drop it writes nothing; a property test over random moves.
- **2026-12-17, L9.1, `mount` draws a Board:** `mount(root, board, renderers, options?)` draws each
  list and card from the Renderers' own elements (checked first), focusable, then `createDrag`;
  the README's example is `mount`'s. M9's first slice.
- **2026-12-17, L8.13, a pointer drop left to the renderer:** `createDrag`'s `options` and
  `DragOptions.moveElements`; with `false` a drop changes the Board alone, and a Board change that
  removes the dragged item or its list cancels the drag. M8's last slice.
- **Next:** L9.3, Renderer errors (PLAN).
