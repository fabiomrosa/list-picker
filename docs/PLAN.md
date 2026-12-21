# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L10.1 · The package and `useBoard`
- **Status:** next
- **Goal:** `@list-picker/react` exists, and `useBoard(board)` gives a component the Board's
  Snapshot as React state.
- **Depends on:** L9.18; DEC-43.
- **In scope:** `packages/react` as core's and vanilla's (ESM, `sideEffects: false`, `exports`,
  `files`, LICENSE, CHANGELOG, README with the install and `useBoard`), `version` 1.0.0
  (unpublished: M11 publishes it, DEC-43), core and vanilla as dependencies at the workspace's
  versions, `react` `^18.3.0 || ^19.0.0` as a peer; the root's `workspaces` listed in build order
  (npm builds a glob alphabetically, so react would build before vanilla's `dist` exists); `jsx:
  react-jsx` and the package's `paths` in the root tsconfig, its alias in Vitest; react, react-dom,
  their types, `@testing-library/react` and its peer `@testing-library/dom` as pinned dev
  dependencies; `useBoard` over `useSyncExternalStore`, the Snapshot the same object until the Board
  changes, the server snapshot the current one; CONVENTIONS' layout, build order and test row.
- **Out of scope:** the engine (L10.2); ARCHITECTURE's React section (L10.2); the README's full
  example (L10.6).
- **Public API:** `useBoard(board): Snapshot` (a new package).
- **Acceptance criteria:**
  1. A component using `useBoard` renders again after each Board change, with the new Snapshot,
     and not for another Board's change.
  2. After an unmount, a Board change reaches no listener of it.
  3. A server render (`renderToString`) draws the current Snapshot.
  4. From a clean clone, `npm run verify` builds every package; `check-pack` packs react and
     type-checks its README's `tsx` block against the tarball.
- **Files:** 15, about 300 lines (the lockfile excluded): `packages/react/{package.json,
  tsconfig.json, LICENSE, README.md, CHANGELOG.md, src/index.ts, src/use-board.ts,
  test/use-board.test.tsx}`, the root's `package.json`, `tsconfig.json` and `vitest.config.ts`,
  CONVENTIONS, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L5.3 (#114); DEC-43.

### L10.2 · `useListPicker`: the engine on React's markup
- **Status:** waiting (L10.1)
- **Goal:** a React board drags and moves with the keyboard, React drawing every change.
- **Depends on:** L10.1.
- **In scope:** `useListPicker(board, options?)` returns a callback `ref` for the root and the
  getters `list(id)`, `listHandle(id)`, `cards(listId)` and `card(id)`, the engine's attributes
  (`tabIndex: 0` on a handle and a card); the engine starts once the root is set, with
  `moveElements: false`, and is destroyed on unmount or when the root or the Board changes; its
  callbacks read the options of the latest render (a ref set in an effect, never during render);
  vanilla's option types re-exported; ARCHITECTURE's React section.
- **Out of scope:** `onActivate` or `canMove` given or removed later, `messages`, StrictMode
  (L10.3); real Chrome (L10.4, L10.5).
- **Public API:** `useListPicker(board, options?)`, `ListPicker`, `ListPickerOptions` (vanilla's
  `DragOptions` without `moveElements`), and `Activation`, `Announcement`, `Messages`,
  `ProposedMove` re-exported.
- **Acceptance criteria:**
  1. A pointer drop across lists and a keyboard step change only the Board; React draws the item
     in its new place, with no error in the commit (the test fails with `moveElements: true`).
  2. A keyboard pick-up follows React's new element: the focus and `data-lp-grabbed` move to it,
     and the next arrow steps it.
  3. A `canMove` from a later render decides the next move, with the same engine.
  4. An unmount during a drag leaves no Clone, Placeholder or listener.
- **Files:** ~9, about 280 lines: `src/use-list-picker.ts`, `src/index.ts`,
  `test/use-list-picker.test.tsx`, the README, the CHANGELOG, ARCHITECTURE, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L5.4 (#115), L5.5 (#116); DEC-43.

### L10.3 · Activation, messages and StrictMode
- **Status:** waiting (L10.2)
- **Goal:** every option works from any render, and StrictMode runs one engine.
- **Depends on:** L10.2.
- **In scope:** giving or removing `onActivate` or `canMove` restarts the engine, which decides at
  its start whether Enter activates and whether moves are asked (the README says a drag in
  progress ends); `messages` read per announcement from the latest render (getters built with
  `Object.defineProperties`, since a getter that may return `undefined` is no `Partial<Messages>`
  under `exactOptionalPropertyTypes`); StrictMode's double effects; React 18.3, the peer range's
  floor, checked once by hand in a copy (the pull request says how); R-13 in CONVENTIONS §5 (test
  what can break, not what React guarantees) and R-14 in GOTCHAS (a timer in an effect runs on
  every render), their RETRO lines removed.
- **Out of scope:** real Chrome (L10.4, L10.5).
- **Public API:** none.
- **Acceptance criteria:**
  1. `onActivate` given in a later render makes Enter activate; without it, Enter reaches the
     card's own handler.
  2. A `messages` from a later render speaks the next announcement.
  3. Under StrictMode one engine runs after the mount and none after the unmount; the test fails
     if the effect's cleanup is removed.
- **Files:** ~10, about 230 lines: `src/use-list-picker.ts`, its test, the README, the CHANGELOG,
  CONVENTIONS, GOTCHAS, RETRO, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L5.5 (#116), #117's and #129's retros; DEC-43.

### L10.4 · A React board in Chrome: the pointer
- **Status:** waiting (L10.3)
- **Goal:** the React adapter is checked in a real browser, as vanilla is.
- **Depends on:** L10.3.
- **In scope:** a test page, `e2e/react.html`, drawing a board with `useBoard` and `useListPicker`
  from `e2e/react-board.tsx`, bundled by esbuild (a pinned dev dependency: React ships CommonJS,
  which the import map can't load) from the packages' `dist`, as `board.html` imports them, with
  `NODE_ENV` set to development (React's warnings reach the page's console); the bundle is built
  by Playwright's `webServer` command, so `verify`, `e2e` and a bare `playwright test` all get it,
  into an ignored file; browser tests: a card dragged across lists, a list by its handle, a drop
  `canMove` refuses, no error on the page; the bundle holds no `mount` (DEC-43's `sideEffects`);
  CONVENTIONS' scripts and layout.
- **Out of scope:** the keyboard (L10.5); the site's React demos (M12).
- **Public API:** none.
- **Acceptance criteria:**
  1. In Chrome, after each drag, the DOM equals the Board and the page logged no error.
  2. The bundle has none of `mount`'s code.
- **Files:** ~10, about 280 lines: `e2e/react.html`, `e2e/react-board.tsx`, `e2e/react.e2e.ts`,
  the root's `package.json`, `.gitignore`, `playwright.config.ts`, CONVENTIONS, PLAN, HISTORY,
  STATE.
- **References:** `list-picker-legacy` L5.6 (#117); DEC-43.

### L10.5 · A React board in Chrome: the keyboard
- **Status:** waiting (L10.4)
- **Goal:** a keyboard move survives React's commits in a real browser.
- **Depends on:** L10.4.
- **In scope:** browser tests on L10.4's page: keyboard steps of a card and of a list, the focus
  and the pick-up following each commit, Esc putting the item back and the focus on it, a Board
  change from outside during a pick-up, Enter activating; the helpers `drag.e2e.ts` shares with
  them, in a module of their own.
- **Out of scope:** the site's React demos (M12).
- **Public API:** none.
- **Acceptance criteria:**
  1. In Chrome, each step leaves the focus and `data-lp-grabbed` on React's element for the item.
  2. Esc and an outside Board change end as in vanilla's browser tests, with no page error.
- **Files:** ~7, about 250 lines: `e2e/react.e2e.ts`, `e2e/helpers.ts`, `e2e/drag.e2e.ts`,
  `e2e/react-board.tsx`, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L5.6 (#117), L5.2's fix (#113); DEC-43.

### L10.6 · React's README
- **Status:** waiting (L10.5)
- **Goal:** a React user can build a board from the README alone.
- **Depends on:** L10.5.
- **In scope:** the install, a full `tsx` example (type-checked by `check-pack`), the markup,
  keyboard and announcements pointing to vanilla's README, saving the order (the Board made at
  module level, not in an effect, which StrictMode runs twice), the API (`useBoard`, the getters'
  table, the restart on `onActivate` or `canMove`, a card's local state lost when it moves to
  another list); the root README's packages.
- **Out of scope:** the site's pages (M12).
- **Public API:** none.
- **Acceptance criteria:**
  1. `check-pack` type-checks every `tsx` block of the README against the packed tarballs.
  2. Each option and getter the package exports is in the README.
- **Files:** ~6, about 220 lines: the package's README and CHANGELOG, the root README, PLAN,
  HISTORY, STATE.
- **References:** `list-picker-legacy` L5.7 (#119), L5.14 (#135); DEC-43.

## Later
Ideas not planned yet, from list-picker (DEC-30); a milestone's planning picks from here.
- A single move emitted without `#emitMoves`' arrays and closures: since legacy's L4.24 they cost
  about 0.05 µs per move, a third of a small board's move (`docs/decisions/0001`); `npm run bench`
  measures the fix.
- Esc held down: its repeats, after the first cancels a drag or a pick-up, reach the page's own Esc
  handlers (catching them would need a listener past the drag's end, which AGENTS forbids).
- Click to select several cards, then click a target list to move them all (from list-picker-js).
- A "keep original order" mode: a card returning to a list goes back to its original position.
- A grab-side state attribute, so the user can tilt the Clone.
- Fractional ranks (LexoRank-like) computed from a move event, as a helper for persistence.
- Virtualised lists for very long boards.
- `addList` and `addCard` generating the id when the value has none, and returning it.
- A card holding a checked radio button: its Clone (`cloneNode`) joins the same radio group and
  unchecks the original, which the end doesn't restore (in legacy too; L8.3's review).
- A `move` or `change` listener that calls `destroy()` during a drop ends the drag inside
  `moveCard`, so the card never takes the Placeholder's place: the DOM and the Board disagree (in
  legacy too; L8.6's review).
- A card that is itself a control (`<button data-lp-card>`) starts no drag, and a `root` that is
  itself a `[data-lp-list]` would hide itself when its handle drags, or move itself with the
  keyboard (L8.9's and L8.12's reviews; legacy too).
