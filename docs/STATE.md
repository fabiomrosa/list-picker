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
so far a card pressed and moved past 4 px is picked up until the release, its Clone following the
pointer and a Placeholder in its place, checked in Chrome by Playwright (`e2e/`, on a test page)
as the last step of `npm run verify`.

## Modules
`packages/core`: `LinkedList` (`linked-list.ts`), `Board` (`board.ts`) and its `Emitter`
(`emitter.ts`). `packages/vanilla`: `createDrag` (`drag.ts`). Tests and types resolve the packages'
names to their `src` (`vitest.config.ts`, the root tsconfig's `paths`). `bench/` times the Board
against an array board (`npm run bench`, record 0001).

## Public API
`@list-picker/core`: `LinkedList`, `Node`, and `Board` (add, remove and read lists and cards,
`updateList`, `updateCard`, `moveCard`, `moveList`, `swapCards`, `neighbours`, `on`, `snapshot`),
`MoveEvent`, `BoardEvents` and `Snapshot`; `@list-picker/vanilla`: `createDrag(root, board)`,
`Drag`.

## Known issues
- `.github/workflows/pages.yml` is left out until the site's milestone (REWRITE.md §6), although
  CONVENTIONS and SITE.md describe it: the live site stays as last deployed.

## Last session
- **2026-12-16, L8.4, the Clone follows the pointer:** one `requestAnimationFrame` per burst of
  moves writes the Clone's `translate`; a pending frame runs at the release; the test page tilts
  the Clone; GOTCHAS' `translate` order and WebKit's pacing.
- **2026-12-16, L8.3, the Clone and the Placeholder:** a picked-up card shows its Clone (an inert,
  `aria-hidden` copy without ids, fixed in `root`) and a Placeholder in its list's width; the test
  page's To do list scrolls; GOTCHAS' scrollbar traps (R-08, out of RETRO).
- **2026-12-16, L8.2, drags in a real browser:** Playwright 1.65.1 in the installed Chrome against
  `e2e/board.html`, the packages' `dist` through an import map, served by `python3 -m http.server`;
  `npm run e2e` builds first, `npm run verify` and CI run it. CONVENTIONS §2 and §5 say so.
- **Next:** L8.5, the Placeholder follows the drop target (PLAN).
