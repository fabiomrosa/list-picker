# list-picker state

A snapshot of what exists in this repository now, not a history: the code wins over this file (if
they disagree, fix this file), and `git log` keeps the history. Every slice's pull request updates
it (SESSION §3.7). "Last session" keeps the three newest entries; CI fails a fourth
(`scripts/check-docs.py`).

## Capabilities
An npm workspace with `packages/core` and `packages/vanilla`, with core 1.0.0's whole API rewritten: the linked list and
its Index, the Board's lists and cards (added, changed, moved, swapped and removed), its events and
the Snapshot. The drag engine's rewrite (M8) has begun: a card pressed and moved past 4 px is
picked up, hidden until the release. `@list-picker/core` is ready to publish again at 1.0.0's next version (M11). It
builds, and `npm run verify` (Biome, `tsc`, Vitest with the 80% line floor, the build, and
`scripts/check-pack.ts` on the packed package) is CI's `gate` job; lint and types run before each
commit (`.agents/gate.json`). Besides it, keel's docs, skills, hooks and CI checks, and the Astro
site template in `site/`, outside the workspace until M12. The published packages
(`@list-picker/core` 1.0.0, `@list-picker/vanilla` 1.0.1) come from the old code; the rewrite
continues their versions (REWRITE.md §4).

## Modules
`packages/core`: `LinkedList` (`linked-list.ts`), `Board` (`board.ts`) and its `Emitter`
(`emitter.ts`). `packages/vanilla`: `createDrag` (`drag.ts`), the drag engine over the user's markup
(DEC-38). Tests and types resolve the packages' names to their `src` (`vitest.config.ts`, the root
tsconfig's `paths`). `bench/` times the Board against an array board (`npm run bench`, record 0001).

## Public API
`@list-picker/core`: `LinkedList`, `Node`, and `Board` (add, remove and read lists and cards,
`updateList`, `updateCard`, `moveCard`, `moveList`, `swapCards`, `neighbours`, `on`, `snapshot`),
`MoveEvent`, `BoardEvents` and `Snapshot`. `@list-picker/vanilla`: `createDrag(root, board)` and
`Drag`.

## Known issues
- `.github/workflows/pages.yml` is left out until the site's milestone (REWRITE.md §6), although
  CONVENTIONS and SITE.md describe it: the live site stays as last deployed.

## Last session
- **2026-12-16, L8.1, the vanilla package:** `@list-picker/vanilla` at npm's 1.0.1, its CHANGELOG
  with 1.0.0's and 1.0.1's entries; `createDrag(root, board)` picks a card up past 4 px (hidden,
  `data-lp-dragging`) until the release; `vitest.config.ts` and the root tsconfig's `paths` point the
  packages' names at their `src`; `happy-dom` joined. M8's first slice.
- **2026-12-16, the first update from keel:** `keel.json` (keel c176cfb, 2026-12-15) and keel's
  `scaffold.py --update` to keel 88e35a9: K8's and K6's lessons, `check-pr-width.py` (R-05) in CI;
  `keel.json` out of Biome; RETRO's 15 upstream lines gone. Updating again: keel's README.
- **2026-12-15, L7.14, core's package:** `@list-picker/core` at 1.0.0 with 1.0.0's README, LICENSE
  and npm fields; `npm run verify` runs `check-pack.ts`, which packs it and type-checks the README's
  example against the tarball. Nothing is published (M11). M7's last slice.
- **Next:** L8.2, drags in a real browser (PLAN).
