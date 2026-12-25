# list-picker state

A snapshot of what exists in this repository now, not a history: the code wins over this file (if
they disagree, fix this file), and `git log` keeps the history. Every slice's pull request updates
it (SESSION §3.7). "Last session" keeps the three newest entries; CI fails a fourth,
and fewer than three once `docs/HISTORY.md` has three slices (`scripts/check-docs.py`).

## Capabilities
An npm workspace of `packages/core`, `vanilla`, `react` and `angular`, with core 1.0.0's
whole API rewritten: the linked list and its Index, the Board's lists and cards (added, changed,
moved, swapped and removed), its events and the Snapshot. It builds, and `npm run verify` (Biome,
`tsc`, Vitest with the 80% line floor, the build, `scripts/check-pack.ts` on the packed packages,
the browser tests, then the site's) is CI's `gate` job; lint and types run before each commit
(`.agents/gate.json`). Besides it, keel's docs, skills, hooks and CI checks, and the documentation
site in `site/`, keel's Astro template, the workspace's last: the package pages from the READMEs,
the home's board in three skins, the Board and Player demos in vanilla and React, the playground
and the about page, deployed to GitHub Pages from `main` (`pages.yml`). npm has the rewrite since
M11: `@list-picker/core` 1.0.1, `@list-picker/vanilla` 1.1.1 and `@list-picker/react` 1.0.0, each
tagged at its release commit (`core-v1.0.1`, `vanilla-v1.1.1`, `react-v1.0.0`); the versions before
them came from the old code (REWRITE.md §4). `main` holds vanilla 1.1.2 (L13.6's Esc fix) and
angular 0.1.0, checked and waiting for the owner's publish (P5). `packages/vanilla` holds the drag
engine's rewrite (M8): so far a card is dragged by pointer to any list, and a list by its handle
among the lists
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
on npm. `packages/angular` (M13, 0.1.0, not published yet) so far gives Angular code the Board's
Snapshot as a signal (`injectBoard`) and four directives that mark a template's elements for the
engine (`[lpList]`, `[lpListHandle]`, `[lpCards]`, `[lpCard]`), and runs the engine on the
markup Angular draws (`[lpBoard]`, `moveElements: false`, outside the zone): a drop or a keyboard
step changes the Board and Angular draws it, in a zoneless or a zone.js app; `[lpOptions]` are
vanilla's but `moveElements`, the latest called each time. It is built by Angular's `ngc` in
partial mode with its own TypeScript 6; its tests run in TestBed, compiled by that `ngc` in full
mode, in a Vitest project of their own (DEC-47); an Angular test page (`e2e/angular.html`),
compiled ahead of time and linked by esbuild, is dragged and moved with the keyboard in Chrome by
Playwright (in WebKit and Firefox by hand), and so is the README's example
(`e2e/angular-readme.html`).

## Modules
`packages/core`: `LinkedList` (`linked-list.ts`), `Board` (`board.ts`) and its `Emitter`
(`emitter.ts`). `packages/vanilla`: `createDrag` (`drag.ts`), `mount` (`mount.ts`), its keyboard
(`keyboard.ts`), `createAnnouncer` (`announce.ts`) and `landed` (`landed.ts`). Tests and types
resolve the packages' names to their `src` (`vitest.config.ts`, the root tsconfig's `paths`);
angular's tests resolve angular to its compiled `src` (`packages/angular/vitest.config.ts`).
`packages/react`: `useBoard` (`use-board.ts`) and `useListPicker` (`use-list-picker.ts`).
`packages/angular`: `injectBoard` (`inject-board.ts`), the four directives that mark the template
(`marks.ts`) and `[lpBoard]` (`board.ts`).
`bench/` times the Board against an array board (`npm run bench`, record 0001), and traces drags
on the demo page in Chrome (`npm run trace`, record 0002).

## Public API
`@list-picker/core`: `LinkedList`, `Node`, and `Board` (add, remove and read lists and cards,
`updateList`, `updateCard`, `moveCard`, `moveList`, `swapCards`, `neighbours`, `on`, `snapshot`),
`MoveEvent`, `BoardEvents` and `Snapshot`; `@list-picker/vanilla`: `createDrag(root, board,
options?)`, `Drag`, `DragOptions` (`moveElements`, `messages`, `onActivate`, `canMove`),
`Activation`, `ProposedMove`, `Messages`, `Announcement`, `mount(root, board, renderers, options?)`,
`Mount`, `Renderers`; `@list-picker/react`: `useBoard(board)`, `useListPicker(board, options?)`,
`ListPicker`, `ListPickerOptions`, and vanilla's `Activation`, `Announcement`, `Messages`,
`ProposedMove`; `@list-picker/angular`: `injectBoard(board)`, `ListPickerList`,
`ListPickerListHandle`, `ListPickerCards`, `ListPickerCard`, `ListPickerBoard`,
`ListPickerOptions`, and vanilla's `Activation`, `Announcement`, `Messages`, `ProposedMove`.

## Known issues
None.

## Last session
- **2026-12-25, L13.8, the release:** vanilla 1.1.2 (the Esc fix) and angular 0.1.0 on vanilla
  `^1.1.2`, their changelogs dated, angular's `homepage`; checked by the gate, the browser suite in
  WebKit and Firefox, the tarballs, two Angular CLI apps (21.2 and 22) running the packed packages,
  and the owner in real Safari and Firefox.
- **2026-12-25, L13.7, the README:** angular's README as react's (the example, the markup and
  keyboard, the options, saving the order, the API's five directives); check-pack type-checks its
  three programs against the tarball, and its example, as written, is compiled by `ngc` and
  dragged in Chrome (`e2e/angular-readme.html`).
- **2026-12-24, L13.6, an Angular board in Chrome: the keyboard:** the Angular page's keyboard
  tests (steps across Angular's redraws, Esc, an outside change, Enter) and the whole browser
  suite pass in Chrome, WebKit and Firefox. The engine's Esc refocus (`moveElements: false`) now
  tries again a frame after its timer: zoneless Angular in WebKit drew after it.
- **Next:** the owner's publish (P5), then L13.9, after the publish.
