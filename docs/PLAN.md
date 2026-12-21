# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L10.4 · A React board in Chrome: the pointer
- **Status:** next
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
