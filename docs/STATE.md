# list-picker state

A snapshot of what exists in this repository now, not a history: the code wins over this file (if
they disagree, fix this file), and `git log` keeps the history. Every slice's pull request updates
it (SESSION §3.7). "Last session" keeps the three newest entries; CI fails a fourth
(`scripts/check-docs.py`).

## Capabilities
- `LinkedList`: `insertBefore(value, beforeId | null)` (unknown `beforeId` throws), `remove(id)`,
  `replace(value)` (the node with that id; unknown throws),
  `get`, `has`, `size`, `first`, `last`, ordered iteration; duplicate ids throw. A property test
  checks every PRODUCT invariant of the list against an array model over 1000 random operation
  sequences.
- `Board<L, C>`: `addList(list, beforeListId | null)`, `addCard(listId, card, beforeCardId | null)`,
  `moveCard(id, toListId, beforeCardId | null)` (returns whether the order changed; validates
  everything before unlinking), `moveList(id, beforeListId | null)` (same rules), `removeCard`,
  `removeList` (with its cards), `updateList(list)` and `updateCard(card)` (replace the value with
  that id in place, return the old one; `change` only), `swapCards(a, b)` (two cards exchange
  places in O(1): a `move` per moved card, replayable with `moveCard(id, toListId, nextId)`, then
  one `change`), `getList`, `getCard`, `listOf(cardId)`, `neighbours(cardId)` (`{ prev, next }` in
  its List, O(1)), `lists()`, `cards(listId)`. Card ids are unique across the Board, list ids
  across the Lists; bad input throws and changes nothing. A property test runs random sequences of
  every Board operation from a populated Board against a nested-array model.
- Board events: `on("move" | "change", listener)` returns an unsubscribe function. `move` carries
  `{ kind, id, fromListId, toListId, prevId, nextId }` (DEC-11); `change` follows every change.
  Nothing is emitted for a no-op or a throw; a throwing listener does not undo the change, and the
  other listeners still run (the first error is rethrown).
- `Board.snapshot()`: a frozen `{ lists: [{ list, cards }] }` in Board order holding the user's own
  values; the same object until the Board changes (already fresh inside listeners).
- `@list-picker/vanilla`: `createDrag(root, board)` returns `{ destroy }`. A press on a
  `[data-lp-card]` (not on a control inside it) captures the pointer; past 4 px it shows a Clone
  (inside `root`, ids removed) over the card and a Placeholder of its size in its place, and hides
  the card (inline `display: none`, `data-lp-dragging`). A release drops: `board.moveCard` to the
  Placeholder's list, before its next card or at the end, and the card takes the Placeholder's
  place; if the Board rejects it, the card goes back and the error is rethrown. Esc (a `keydown`
  listener on `document` only during a drag), `pointercancel` or `destroy()` cancel: the card is
  shown where it was and nothing moves.
  Auto-scroll: within 40 px of the visible edge of a scrollable container around the pointer (a list
  vertically, the board horizontally; a container cut off by the window uses the window's edge), it
  scrolls each frame, faster closer to the edge, and keeps going while the pointer rests, until
  there is nothing left to scroll that way.
  Lists drag the same way, pressed by a `[data-lp-list-handle]` inside a `[data-lp-list]`:
  horizontally among the sibling lists, dropped with `board.moveList`; a press on a card inside a
  list still drags the card. The Clone follows the pointer: moves only
  store it, one `requestAnimationFrame` per frame writes `translate` (applied before a skin's
  `rotate` or `scale`, so a tilted Clone stays under the pointer). Each frame the Placeholder
  goes, in the list container under the pointer (off every container: the list hovered, else the
  nearest list above the pointer in its column, and below a list to its end), before the first
  visible card whose vertical
  middle is below the pointer, or to the end; gaps between cards follow the same rule, and the DOM
  is written only when its place changes.
  Keyboard (DEC-15, a `keydown` listener on `root`): Space on a focused card picks it up
  (`data-lp-grabbed`); ↑ ↓ ← → move it (to the same position or the end of the neighbouring list),
  each a `board.moveCard`, the element following with the focus; Space drops, Esc puts it
  back, the focus leaving drops. A list moves the same way by its focused handle, with ← → only
  (`board.moveList`). It never runs with a pointer drag.
  Activation (DEC-17): `options.onActivate({ kind, id })` (type `Activation`) runs on a click on a
  card or a list's handle (not on a control inside it) that started no drag, and on Enter on a
  focused one when nothing is picked up and no press is pending. A capture-phase `click` listener
  on `root` swallows a click after a drag, until the next press (a capture-phase `pointerdown`
  clears it); Chrome and WebKit fire no such click.
  Rules (DEC-17): `options.canMove({ kind, id, toListId, beforeId })` (type `ProposedMove`;
  `toListId` `null` for a list) is asked each frame before the Placeholder goes to a place, again
  at the drop with the ids it applies (refused: the drop cancels), and before each keyboard step;
  where the item was picked up is always allowed while shown. The keyboard skips to the next allowed place in
  that direction (within a container, or the next list across), or does nothing.
  `createDrag`'s `options.moveElements: false` (DEC-18, vanilla 1.1.0) is for a renderer that draws
  from the Snapshot: a pointer drop only changes the Board and shows the element again where it was;
  a Board change that removes the dragged item or the Placeholder's list cancels the drag. With it,
  a keyboard step and Esc change only the Board too; the pick-up is kept by id: a `MutationObserver`
  on `root` (while a card or a list is picked up) finds its element again after each redraw and puts
  `data-lp-grabbed` and the focus back on it, and a `focusout` is decided after a `setTimeout(0)`
  (a redraw's blur is not the focus leaving). `playground/redraw.html` (browser tests only, not
  built) redraws from the Snapshot in the change listener or in a microtask.
  Announcements (DEC-16, `src/announce.ts`): a visually hidden `[data-lp-live]`
  `aria-live="assertive"` region in the document's body, not in `root` (removed by `destroy()`) says pick up, drop and cancel
  of a pointer drag, and also each keyboard step: "Picked up Design the model. To do, position 1
  of 2." The label is the item's `aria-label`, else its text (which runs block contents together:
  "Designthe model"), else its id (a list's from its handle); the position comes from the Board. `createDrag(root, board, { messages })` and
  `mount(..., { messages })` replace any of `pickUp`, `move`, `drop`, `cancel` (types `Messages`,
  `Announcement` `{ kind, label, listLabel, position, count }`; `DragOptions`, in `src/drag.ts`,
  holds `messages` and `onActivate`).
- `mount(root, board, { renderList, renderCard })` (`@list-picker/vanilla`) returns `{ destroy }`:
  it appends to `root`, per list in Board order, a `div[data-lp-list]` holding the list Renderer's
  element (marked `data-lp-list-handle`, focusable like each card) and a `div[data-lp-cards]` of the card Renderer's elements
  (each marked `data-lp-card`, and `tabindex="0"` unless it has one), then starts `createDrag`. Every Renderer runs and is checked first: a
  missing `root`, or a Renderer result that is not a new, detached `HTMLElement` (not in the
  document, not returned twice), throws and changes nothing; `destroy()` stops the drag and removes what it
  added. It follows the Board by id: on each `change` it renders the new lists and cards at once,
  and again any whose value is another object than the one it drew (`updateList`, `updateCard`)
  (a Renderer error throws from the Board operation and writes nothing); then, in a microtask (so a
  drop's own DOM write comes first; several changes write once) and only when no drag is active (else
  when it ends), it swaps each redrawn element in (focus and keyboard pick up follow), removes
  the gone ones, and moves into Board order only the elements outside the longest run already in
  order, leaving the user's other
  children of `root`, the Clone and the Placeholder where they are. After a drop it writes nothing.
  A change that removes the dragged card or list, or the list under its Placeholder, abandons the
  drag; the Placeholder does not enter a list the Board no longer holds, a drop skips the items
  the DOM still shows but the Board no longer holds there, and a card removed between the press
  and the drag's start is not dragged.
- Browser tests (`npm run e2e`, part of the gate): Playwright drags cards in the playground in
  Chrome: within a list, across lists, into an empty list, to the end of a tall list by
  auto-scroll (downward, and upward without ever being pushed back), a list by its title; a click
  changes nothing; a click or Enter opens a card's dialog, and a drag (back in place or away) opens
  none; a renamed list and a picked-up card updated from code. And the site's home
  (`e2e/home.e2e.ts`, the site served on 5181): its board by pointer and keyboard, in the skin's
  look, Doing refusing a fourth card, and the three skins.
- `npm run trace` drags cards and a list on the demo in Chrome with a performance trace and counts
  forced layouts by where they ran; the result is in `docs/decisions/0002-drag-layout-trace.md`
  (none in `pointermove`; one per auto-scroll frame, and at most one in a drag's first frame).
- `npm run bench` compares the Board with an array board on seeded random moves; the result is in
  `docs/decisions/0001-linked-lists-vs-arrays.md` (about equal at 10 cards per list, ~3× faster at
  100, ~8× at 500).
- The playground (`playground/`, `npm run dev`) is drawn by `mount` with its own Renderers: each
  card shows its neighbours and ↑ ↓ ← → × buttons, each list header (the drag handle) its card count
  and ← → ×; positions are read at click time and the neighbours, counts and button states refresh
  after every change. Forms add lists and cards at the end or before a chosen one and move cards
  (showing "same place" when nothing changed); the page logs every `move` event and the `change`
  count. A click or Enter on a list's header edits its name in place (Enter
  or leaving saves, Esc cancels; `updateList`), and on a card opens a dialog that renames it
  (`updateCard`), both through `onActivate`; no browser prompt; Doing takes at most 3 cards
  (`canMove`); `window.board` is the Board. A tall Backlog list (14 cards, lists scroll past 22rem) and a
  board that scrolls sideways when the window is narrower than its lists (under ~1040px; the
  auto-scroll tests and the trace use 900px) show auto-scroll both ways. Its look is the site's
  (`site/style.css`, then `playground/demo.css`); the package ships no styles. Its nav links are
  relative to the site (`../`), so under `npm run dev` they stay on the playground.

An npm workspace with one package, `@list-picker/core`, that builds, and the gate
(`npm run verify`: Biome, `tsc`, Vitest with an 80% line floor, build) locally and in CI, plus the
title, review-section, size, frozen-files and secret checks.
- React (L5.3, L5.4; unpublished): `useBoard(board)` gives the Snapshot as React state;
  `useListPicker(board, options)` attaches the engine with `moveElements: false` to a board React
  draws, by a `ref` and the `data-lp-*` getters; cards and lists move by pointer and keyboard.

## Modules
- `packages/core`: `LinkedList`, `Node` (`src/linked-list.ts`); `Board`, `MoveEvent`, `BoardEvents`,
  `Snapshot` (`src/board.ts`); `Emitter` (`src/emitter.ts`, internal).
- `playground/`: the playground, a Vite page over the packages' source; not published, outside
  coverage.
- `packages/vanilla`: `createDrag` (`src/drag.ts`, with `src/keyboard.ts` and `src/landed.ts`,
  internal), `mount` (`src/mount.ts`); imports only types
  from `core`.
- `packages/react` (L5.3): `useBoard` (`src/use-board.ts`: `useSyncExternalStore` over the Board's
  `change`, its Snapshot as the value, the server's too); `useListPicker` (L5.4,
  `src/use-list-picker.ts`: a callback `ref` for the root and getters `list`, `listHandle`, `cards`,
  `card` for the `data-lp-*` attributes and focusability; the engine starts with `moveElements:
  false` when the root mounts, in `useEffect`, and is destroyed when it unmounts or changes; its
  options are the latest render's (kept in a ref after each commit, read by the engine through
  wrappers and a `messages` object of getters), and only giving or removing `onActivate` or
  `canMove` restarts it, ending a drag in progress (L5.5); `StrictMode` leaves one engine; checked
  once on React 18.3.1); `react` `^18.3.0 || ^19.0.0` as a peer,
  core and vanilla as dependencies; tests with React Testing Library in happy-dom (`cleanup()` by
  hand: Vitest runs without globals). Root `workspaces` list the packages in build order (core,
  vanilla, react); `tsconfig.json`'s `paths` and `vitest.config.ts`'s aliases resolve the three
  names to their source; `"jsx": "react-jsx"`.
- `bench/`: the array board, seeded move fixtures, their equivalence test, the runner, and the drag
  trace (`drag-trace.ts`).

## Packaging
- Each package has a README (install, a complete example, the API; vanilla's also the `data-lp-*`
  hooks, the keys and the announcements), the MIT `LICENSE`, and `description`, `license`,
  `repository`, `keywords`, `sideEffects: false`; `npm pack --dry-run` lists only `dist`, the
  README, the license and `package.json`. Core `1.0.0`, vanilla `1.0.1` on npm (published 2026-11-25,
  tag `v1.0.1`) and `1.1.0` in the repository (unpublished until L6.8), public (`publishConfig.access`),
  vanilla depending on core `^1.0.0`; `prepublishOnly` builds. **Published on npm** (2026-11-24,
  L4.26): `@list-picker/core@1.0.0` and `@list-picker/vanilla@1.0.0`, by the owner from their
  account (the `list-picker` org, 2FA: `npm publish --otp=<code>`), core first, from `main`; the
  tag `v1.0.0` marks the published commit (publishing traps: GOTCHAS).

## Site
- `site/` (`npm run site`, `npm run site:build` into `dist-site/`): home (intro, a table of the
  four packages, React linked to its page and Angular "coming soon"; an Install chooser of radios
  with no script, where React and Angular show no command until published; the lab's answer from
  the root README; links), `core.html`, `vanilla.html` and `react.html` rendered from the packages'
  READMEs at build time, and the
  playground (`playground/`, in the site's look: its stylesheet and nav, `playground/demo.css`; its
  board in the same three skins as the home, with the same chooser) in `demo/`; the vanilla Board
  demo (`board.html`, L5.12); and the player
  (`player.html`, a playlist on `neighbours` and `swapCards`, with a pretend play that goes on to
  the next track by `neighbours`). The skins
  (`site/home.css`) style any board by `[data-skin]` and the `hb-*` classes its Renderers set.
  Every `site/*.html` is a page, so a package's page is one more `<name>.html`, and a README link
  to `packages/<name>` goes to it.
  A package's page has an index of its README's `##` sections beside it (`main.doc`, sticky,
  hidden below 52rem). The look: monospace headings and navigation, a warm palette in light and
  dark (the accent passes WCAG AA on both backgrounds), code blocks as a terminal; system fonts only.
  The home opens with a hero and a live board (`site/home.ts`, drawn by `mount`; To do, Doing
  capped at 3 with `canMove`, Done) and a skin chooser (Cards, Terminal, Pop) that changes only
  the board's `data-skin` (`site/home.css`): the same elements, restyled, Clone and Placeholder
  included. `.github/workflows/pages.yml`
  deploys it to GitHub Pages on every push to `main`: <https://fabiomrosa.github.io/list-picker/>.
- The demos' code (L5.15): under each demo, its files, highlighted at build time, with copy
  buttons.
- Saving the order (L5.13, L5.14): both Board demos load from and save to one pretend server
  (`site/fake-server.ts`, through `site/saving.ts`), each with a panel of its requests; vanilla's README shows the pattern
  ("Saving the order").
- The React Player (L5.11, `site/player-react.html` and `.tsx`): the player written with
  `@list-picker/react` in the same markup; the same e2e suite runs on both.
- The demos switcher (L5.10): above each demo page (`board.html` since L5.12, `react-demo.html`,
  `player.html`, `player-react.html`), the
  demo (Board, Player) and the framework (Vanilla, React, Angular "soon"), built by the site build's
  `demos()` from its `DEMOS` table; a page's `<!-- nav … -->` or `<!-- demos … -->` marker that is
  not understood fails the build.
- The React demo (L5.6, `site/react-demo.html` and `.tsx`): the home's kanban board written with
  `@list-picker/react` under `StrictMode`, in the markup `mount` draws, so `home.css`'s skins style
  it; Doing capped at 3 (`canMove`), a click or Enter opens a card (`onActivate`). The site build
  resolves the packages' names to their source (`site/vite.config.ts`). Since L5.9 the nav (one partial,
  `site/partials/nav.html`) has one `demos` link, to the vanilla Board (`board.html` since L5.12). `e2e/react.e2e.ts` drives it.
- `site/react.html` (L5.7) renders `packages/react/README.md`; the nav's Docs list core, vanilla and
  react; two nav rows below 49rem (the brand and buttons, then the pages, down to 320px). A README link to another package's section
  (`packages/vanilla#keyboard`) goes to its page here (`vanilla.html#keyboard`). A package npm does not
  have (404) shows no version; one npm cannot be reached shows its `package.json`'s.

## Public API
The packages' `src/index.ts`: core 1.0.0, vanilla 1.1.0 and react 1.0.0 (the last two
unpublished until L6.8).

## Known issues
None.

## Last session
- **2026-12-13, L6.1:** list-picker on keel (keel's rewrite playbook, "the code stays"): keel's
  hooks, scripts, CI (`checks`, the gate as it was), shared skills, SESSION, RETRO, RUNS, REWRITE,
  HISTORY and the plan viewer, over the tree; `packages/`, `e2e/`, `bench/`, the Vite site and its
  Pages workflow untouched; keel's `check-changelog.py` and `check-pack.ts` left out (no package
  has a CHANGELOG yet; `check-packed.ts` stays). PLAN keeps only L5.8 (paused) and Later; the 64 done slices are lines
  of HISTORY; the full old text is in `../../labs/list-picker`, read-only. Next: the redo's plan
  (the survey, DEC-30, the decisions renumbered; the milestone named there, beside ROADMAP's M6).
- **2026-11-25, L5.15:** the demos' code. `<!-- code <file>… -->` (the site build's `code()`) puts
  "The code" under each demo: its files from `site/`, highlighted at build time by Shiki (a dev
  dependency; `github-dark-default` on the terminal's background), one at a time by a radio per
  file, each in a `.code-block` with its copy button in the corner (`copy.ts` runs every `.copy`; a
  file is copied whole, the install command trimmed). Scripts only: the markup and style are the
  site's skins. Board: `board.ts` or `react-demo.tsx`,
  `saving.ts`, `fake-server.ts`; Player: `player.ts` or `player-react.tsx` (their comments and
  imports written for a reader in #136).
  `e2e/code.e2e.ts` compares each file shown with the repository's. Next: the M5 close, after the
  owner's publish (L5.8).
- **2026-11-25, L5.14:** the React Board saves too. The saving logic is shared, `site/saving.ts`:
  the starting board, one pretend server for both demos (one storage key: a move in one shows in
  the other) and `keepSaved(board)` (`open`, `reset`, `onNotSaved`; each move saved, the server's
  order taken back after a failure once no save is in flight). `board.ts` and `react-demo.tsx`
  keep only their drawing and panel; the React panel is state (`onRequest` and `onNotSaved` return
  their unsubscribe). React's README points to vanilla's "Saving the order". `e2e/saving.e2e.ts`
  runs on both pages. Next: L5.15 (the demos' code).
