# list-picker state

A snapshot of what exists in this repository now, not a history: the code wins over this file (if
they disagree, fix this file), and `git log` keeps the history. Every slice's pull request updates
it (SESSION §3.7). "Last session" keeps the three newest entries; CI fails a fourth,
and fewer than three once `docs/HISTORY.md` has three slices (`scripts/check-docs.py`).

## Capabilities
An npm workspace with `packages/core`, `packages/vanilla` and `packages/react`, with core 1.0.0's
whole API rewritten: the linked list and its Index, the Board's lists and cards (added, changed,
moved, swapped and removed), its events and the Snapshot. `@list-picker/core` is ready to publish
again at 1.0.0's next version (M11). It builds, and `npm run verify` (Biome, `tsc`, Vitest with the
80% line floor, the build, and `scripts/check-pack.ts` on the packed package) is CI's `gate` job;
lint and types run before each commit (`.agents/gate.json`). Besides it, keel's docs, skills, hooks
and CI checks, and the Astro site template in `site/`, outside the workspace until M12. The
published packages (`@list-picker/core` 1.0.0, `@list-picker/vanilla` 1.0.1) come from the old code;
the rewrite continues their versions (REWRITE.md §4). `packages/vanilla` holds the drag engine's
rewrite (M8): so far a card is dragged by pointer to any list, and a list by its handle among the
lists (scrolling a list or the board near its edges), its Clone following the pointer and a
Placeholder at the drop target, dropped on the Board and in the DOM (or on the Board alone,
`moveElements: false`), or abandoned with Esc; a focused card, or a list by its focused handle,
moves with the keyboard (Space, the arrows, Space or Esc); both are announced in a live region;
checked in Chrome by Playwright (`e2e/`) as the last step of `npm run verify`, on a demo page whose
Board `mount` draws. `mount` draws a Board from the user's Renderers in that markup and follows its
changes by id, redrawing a changed value. `packages/react` (M10) so far gives a component the
Board's Snapshot as React state (`useBoard`) and runs the engine on the markup it draws
(`useListPicker`, `moveElements: false`): a drop or a keyboard step changes the Board and React
draws it, checked in Chrome on a React test page (`e2e/react.html`, bundled by esbuild); it is
1.0.0, unpublished.

## Modules
`packages/core`: `LinkedList` (`linked-list.ts`), `Board` (`board.ts`) and its `Emitter`
(`emitter.ts`). `packages/vanilla`: `createDrag` (`drag.ts`), `mount` (`mount.ts`), its keyboard
(`keyboard.ts`), `createAnnouncer` (`announce.ts`) and `landed` (`landed.ts`). Tests and types
resolve the packages' names to their `src` (`vitest.config.ts`, the root tsconfig's `paths`).
`packages/react`: `useBoard` (`use-board.ts`) and `useListPicker` (`use-list-picker.ts`). `bench/`
times the Board against an array board (`npm run bench`, record 0001), and traces drags on the demo
page in Chrome (`npm run trace`, record 0002).

## Public API
`@list-picker/core`: `LinkedList`, `Node`, and `Board` (add, remove and read lists and cards,
`updateList`, `updateCard`, `moveCard`, `moveList`, `swapCards`, `neighbours`, `on`, `snapshot`),
`MoveEvent`, `BoardEvents` and `Snapshot`; `@list-picker/vanilla`: `createDrag(root, board,
options?)`, `Drag`, `DragOptions` (`moveElements`, `messages`, `onActivate`, `canMove`),
`Activation`, `ProposedMove`, `Messages`, `Announcement`, `mount(root, board, renderers, options?)`,
`Mount`, `Renderers`; `@list-picker/react`: `useBoard(board)`, `useListPicker(board, options?)`,
`ListPicker`, `ListPickerOptions`, and vanilla's `Activation`, `Announcement`, `Messages`,
`ProposedMove`.

## Known issues
- `.github/workflows/pages.yml` is left out until the site's milestone (REWRITE.md §6), although
  CONVENTIONS and SITE.md describe it: the live site stays as last deployed.

## Last session
- **2026-12-21, L10.4, a React board in Chrome: the pointer:** `e2e/react.html`, drawn by React
  and bundled by esbuild from the packages' `dist`; drops across lists, a list by its title and a
  refused drop, with no page error; the browser tests' helpers in `e2e/helpers.ts`.
- **2026-12-21, L10.3, activation, messages and StrictMode:** every option from the latest render,
  `onActivate` or `canMove` given or removed restarting the engine; one engine under StrictMode;
  React 18.3 checked once; R-13 (CONVENTIONS §5) and R-14 (GOTCHAS' React section) applied.
- **2026-12-21, L10.2, `useListPicker`:** the root's ref and the getters; the engine on React's
  markup with `moveElements: false`, a pick-up following React's new element, the latest render's
  options with the drag going on; ARCHITECTURE's React flow.
- **Next:** L10.5, a React board in Chrome: the keyboard.
