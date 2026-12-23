# list-picker state

A snapshot of what exists in this repository now, not a history: the code wins over this file (if
they disagree, fix this file), and `git log` keeps the history. Every slice's pull request updates
it (SESSION §3.7). "Last session" keeps the three newest entries; CI fails a fourth,
and fewer than three once `docs/HISTORY.md` has three slices (`scripts/check-docs.py`).

## Capabilities
An npm workspace with `packages/core`, `packages/vanilla` and `packages/react`, with core 1.0.0's
whole API rewritten: the linked list and its Index, the Board's lists and cards (added, changed,
moved, swapped and removed), its events and the Snapshot. It builds, and `npm run verify` (Biome,
`tsc`, Vitest with the 80% line floor, the build, `scripts/check-pack.ts` on the packed packages,
the browser tests, then the site's) is CI's `gate` job; lint and types run before each commit
(`.agents/gate.json`). Besides it, keel's docs, skills, hooks and CI checks, and the documentation
site in `site/`, keel's Astro template, the workspace's last: the package pages from the READMEs,
the home's board in three skins, the Board and Player demos in vanilla and React, the playground
and the about page, deployed to GitHub Pages from `main` (`pages.yml`). npm has the rewrite since
M11: `@list-picker/core` 1.0.1, `@list-picker/vanilla` 1.1.0 and `@list-picker/react` 1.0.0, each
tagged at its release commit (`core-v1.0.1`, `vanilla-v1.1.0`, `react-v1.0.0`); the versions before
them came from the old code (REWRITE.md §4). `packages/vanilla` holds the drag engine's rewrite
(M8): so far a card is dragged by pointer to any list, and a list by its handle among the lists
(scrolling a list or the board near its edges), its Clone following the pointer and a Placeholder at
the drop target, dropped on the Board and in the DOM (or on the Board alone, `moveElements: false`),
or abandoned with Esc; a focused card, or a list by its focused handle, moves with the keyboard
(Space, the arrows, Space or Esc); both are announced in a live region; checked in Chrome by
Playwright (`e2e/`) in `npm run verify` (in WebKit and Firefox by hand), on a demo page whose Board
`mount` draws. `mount` draws a Board from the user's Renderers in that markup and follows its
changes by id, redrawing a changed value. `packages/react` (M10) so far gives a component the
Board's Snapshot as React state (`useBoard`) and runs the engine on the markup it draws
(`useListPicker`, `moveElements: false`): a drop or a keyboard step changes the Board and React
draws it, checked in Chrome on a React test page (`e2e/react.html`, bundled by esbuild); it is 1.0.0
on npm.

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
- `mount` drops a Board change made by a focus or blur listener during its own redraw
  (`packages/vanilla/src/mount.ts`, `write()`: the loop of `drag.replace` meets the new entry when
  its old element is already gone, then `replaced.clear()` drops it): the page keeps the earlier
  value. Found by #245's review, through the playground's name field (its blur saved during the
  redraw; the playground no longer does). The owner wants it fixed in a slice after M12
  (2026-12-23): a vanilla patch release.

## Last session
- **2026-12-23, L12.16, the deploy:** `.github/workflows/pages.yml`, keel's template on Node 26,
  builds the site from `main` on every merge and deploys it to GitHub Pages; its merge, the
  owner's, replaced the old site at https://fabiomrosa.github.io/list-picker/.
- **2026-12-23, L12.15, the whole site, checked:** every page against SITE §2, by my pass and an
  independent one. Fixed: the sticky header hid the focus (`html`'s `scroll-padding-top`, WCAG
  2.4.11); wide tables scroll by keyboard (R-41); the playground's placeholders (AA) and selects'
  arrows; the packages' ledes shortened to SITE's 20–35 words (npm shows them at the next
  release), their code within 80 columns, the tables' headers named; the about page's wording.
  axe (WCAG A, AA): no violation on any page, 320 and 1280px, light and dark, each skin. Merged
  after the owner's local test of the whole site (checkpoint 3).
- **2026-12-23, L12.14, the playground: editing the board:** "Edit the board" adds lists and cards,
  moves and removes them through the Board's API, saying each call or the library's error; a click
  or Enter renames a card in a dialog and a list in place (`onActivate`), `mount` redrawing it with
  its focus.
- **Next:** the `mount` fix the owner asked for (Known issues: a vanilla patch release), then M13's
  plan.
