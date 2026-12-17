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
the arrows, Space or Esc); both are announced in a live region; checked in Chrome by Playwright
(`e2e/`) as the last step of `npm run verify`, on a demo page whose Board `mount` draws. `mount`
draws a Board from the user's Renderers in that markup and follows its changes by id, redrawing a
changed value.

## Modules
`packages/core`: `LinkedList` (`linked-list.ts`), `Board` (`board.ts`) and its `Emitter`
(`emitter.ts`). `packages/vanilla`: `createDrag` (`drag.ts`), `mount` (`mount.ts`), its keyboard
(`keyboard.ts`), `createAnnouncer` (`announce.ts`) and `landed` (`landed.ts`). Tests and types
resolve the packages' names to their `src` (`vitest.config.ts`, the root tsconfig's `paths`).
`bench/` times the Board against an array board (`npm run bench`, record 0001).

## Public API
`@list-picker/core`: `LinkedList`, `Node`, and `Board` (add, remove and read lists and cards,
`updateList`, `updateCard`, `moveCard`, `moveList`, `swapCards`, `neighbours`, `on`, `snapshot`),
`MoveEvent`, `BoardEvents` and `Snapshot`; `@list-picker/vanilla`: `createDrag(root, board,
options?)`, `Drag`, `DragOptions` (`moveElements`, `messages`, `onActivate`, `canMove`),
`Activation`, `ProposedMove`, `Messages`, `Announcement`, `mount(root, board, renderers, options?)`,
`Mount`, `Renderers`.

## Known issues
- `.github/workflows/pages.yml` is left out until the site's milestone (REWRITE.md §6), although
  CONVENTIONS and SITE.md describe it: the live site stays as last deployed.

## Last session
- **2026-12-17, L9.12, rules for keyboard steps:** a keyboard step asks `canMove` and skips to the
  next allowed place (in its list, or a further list), the origin always allowed by id; the v1
  options are all back (`messages`, `onActivate`, `canMove`).
- **2026-12-17, L9.11, rules for a pointer drag:** `canMove` asked each frame before the Placeholder
  moves and again at the drop (refused: cancelled), the origin always allowed; the demo page takes
  `?refuse=<list>`, and styles To do's scrollbar so the width test holds on any Mac setting.
- **2026-12-17, L9.10, the click that ends a drag:** swallowed in the capture phase (never a
  keyboard's, `detail` 0); a captured handle's click, sent to the list, activates the list; the
  demo page logs `onActivate`; Chrome checks a title's click; GOTCHAS.
- **Next:** L9.13, a keyboard pick-up follows a redraw (PLAN).
