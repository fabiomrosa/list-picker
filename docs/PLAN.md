# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L8.1 · The vanilla package and a card picked up
- **Status:** next
- **Goal:** `createDrag(root, board)` picks up a card: a press moved past the threshold hides it
  until the release.
- **Depends on:** M7 (done).
- **In scope:**
  - `@list-picker/vanilla` in the workspace: its build files, LICENSE, a README opening with its
    lede and a `createDrag` example, a CHANGELOG with `## Unreleased`, then 1.0.1 and 1.0.0 as
    npm has them; `version` 1.0.1 (REWRITE §4, as core did). STATE's "404 until M9" issue goes.
  - The first import by name (PLAN's Later, now here): a `vitest.config.ts` aliasing each package
    to its `src`, the root tsconfig's `paths` too, vanilla's tsconfig `paths: {}` (core imports
    nothing by name); `happy-dom` joins.
  - A `[data-lp-card]` in a `[data-lp-cards]` under `root`: `pointerdown` captures the pointer
    (the browser releases it at the release); past 4 px the card is hidden (inline
    `display: none`) and marked `data-lp-dragging`; the release shows it again with the author's
    own inline `display` (DEC-38). `destroy()` removes every listener.
- **Out of scope:** `options` (L8.13); a browser test (L8.2); the Clone and the Placeholder (L8.3);
  the drop (L8.6); the presses that start nothing (L8.7); lists (L8.9).
- **Public API:** `@list-picker/vanilla`: `createDrag(root, board)`, `Drag` (`destroy()`).
- **Acceptance criteria:**
  1. A press moved 4 px or less hides nothing; past 4 px the card is hidden and marked; the release
     restores its own inline `display` and removes the mark.
  2. After `destroy()` a press starts nothing.
  3. `npm run verify` passes from a clean clone (the alias, not a stale `dist`).
- **Files:** ~14, about 370 lines (a package start counts its build files, SESSION §0): the
  package's `package.json`, `tsconfig.json`, CHANGELOG, LICENSE, README, `src/index.ts`,
  `src/drag.ts`, `test/drag.test.ts`; the root `package.json`, `vitest.config.ts`,
  `tsconfig.json`; PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L2.1 (#21); DEC-35, DEC-38; REWRITE §4; GOTCHAS (imports by
  name).

### L8.2 · Drags in a real browser
- **Status:** waiting (L8.1)
- **Goal:** a card is picked up in Chrome, by Playwright, in the gate; every later drag slice adds
  its browser test.
- **Depends on:** L8.1.
- **In scope:**
  - Playwright in the installed Chrome (WebKit by hand, `E2E_BROWSER=webkit`), real scrollbars
    (`--hide-scrollbars` off), against a test page `e2e/board.html` that imports the packages'
    `dist` through an import map, served from the repository by `python3 -m http.server` (no
    bundler); `npm run e2e` builds first, and `npm run verify` and CI run it.
  - The first test: a card pressed and moved is hidden, and shown again at the release.
- **Out of scope:** the demo page (M9) and the site's (M12).
- **Public API:** none.
- **Acceptance criteria:**
  1. `npm run verify` runs the browser test, and CI passes.
  2. A broken pick-up fails it (seen once).
- **Files:** ~10: `playwright.config.ts`, `e2e/board.html`, `e2e/drag.e2e.ts`, the root
  `package.json`, `tsconfig.json`, `.gitignore`, CONVENTIONS (§2, §5: the test page), PLAN,
  HISTORY, STATE.
- **References:** `list-picker-legacy` L2.6 (#26), its `playwright.config.ts`; GOTCHAS (Vitest's
  `*.spec.ts`).

### L8.3 · The Clone and the Placeholder
- **Status:** waiting (L8.2)
- **Goal:** a picked-up card shows its Clone, and a Placeholder holds its place.
- **Depends on:** L8.2.
- **In scope:**
  - The Clone: a deep copy of the card, in `root`, without the card's attribute or any `id`,
    marked `data-lp-clone`, `inert` and `aria-hidden` (legacy's #100), fixed at the card's box
    with `pointer-events: none`.
  - The Placeholder: an element of the card's tag, `data-lp-placeholder`, the card's height and
    margins, the width of the list it is in (legacy's #29); before the card.
  - Both removed at the release and on `destroy()`.
  - R-08 (RETRO): GOTCHAS' scrollbar traps (macOS's overlay scrollbars, headless Chrome hiding
    them); R-08's line leaves RETRO.
- **Out of scope:** moving them (L8.4, L8.5).
- **Public API:** none.
- **Acceptance criteria:**
  1. A drag start puts one Clone in `root` and one Placeholder before the card, as above.
  2. The release and `destroy()` remove both and leave the user's markup as it was.
  3. In Chrome, the Placeholder takes the width of a list with a scrollbar, and the Clone's
     controls are not reachable.
- **Files:** ~10: `drag.ts`, its test, `drag.e2e.ts`, `board.html`, the CHANGELOG, GOTCHAS, RETRO,
  PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L2.1 (#21), its fixes #29 and #100; DEC-33; RETRO R-08.

### L8.4 · The Clone follows the pointer
- **Status:** waiting (L8.3)
- **Goal:** the Clone moves with the pointer, once per frame.
- **Depends on:** L8.3.
- **In scope:**
  - `pointermove` stores the position; one `requestAnimationFrame` writes the Clone's `translate`
    property (not `transform`, so an author's `rotate` keeps it under the pointer: legacy's #69).
  - A frame still pending at the release runs first (legacy's #102: WebKit fires the moves and the
    release in one frame); the end cancels a pending frame.
  - GOTCHAS: `translate` before `rotate`, and WebKit's pacing.
- **Out of scope:** what is under the pointer (L8.5).
- **Public API:** none.
- **Acceptance criteria:**
  1. Several moves in one frame write the Clone once, at the latest position.
  2. A release with a frame pending applies that frame first; after the end no frame runs.
  3. In Chrome, a tilted Clone stays under the pointer on a long drag.
- **Files:** ~8: `drag.ts`, its test, `drag.e2e.ts`, the CHANGELOG, GOTCHAS, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L2.2 (#22), the fixes #69 and #102; DEC-33; AGENTS (no
  layout read after a write).

### L8.5 · The Placeholder follows the drop target
- **Status:** waiting (L8.4)
- **Goal:** the Placeholder shows where the card would drop, in any list.
- **Depends on:** L8.4.
- **In scope:**
  - In each frame, read first, then write: the list container under the pointer (`elementFromPoint`,
    through a card or the Placeholder), and before the first card whose middle is past the pointer,
    or at the end; the DOM written only when the place changes.
  - Off every container: the list under the pointer, else the nearest list above it in its column;
    below a list, its end (legacy's #76). Outside `root`: it stays.
  - GOTCHAS: `elementFromPoint` returns the Clone unless it has `pointer-events: none`.
- **Out of scope:** the drop (L8.6), auto-scroll (L8.8).
- **Public API:** none.
- **Acceptance criteria:**
  1. Over a card's upper half the Placeholder goes before it, over its lower half after it, over an
     empty list into it, below a short list at its end.
  2. A frame whose place is unchanged writes no DOM.
  3. In Chrome, the Placeholder follows the pointer across two lists.
- **Files:** ~8: `drag.ts`, its test, `drag.e2e.ts`, the CHANGELOG, GOTCHAS, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L2.3 (#23) and its fix (#76); DEC-33.

### L8.6 · The drop
- **Status:** waiting (L8.5)
- **Goal:** releasing a card moves it on the Board and in the DOM, where the Placeholder was.
- **Depends on:** L8.5.
- **In scope:**
  - `board.moveCard(id, listId, beforeId)` from the Placeholder's list and next card (past the
    hidden card and the Clone, and past elements the Board no longer holds there), then the card
    takes the Placeholder's place (DEC-38).
  - The Board refuses (an unknown id): the card goes back, the error is rethrown. A listener throws
    after the move: the DOM follows the Board, the error is rethrown (legacy's `landed`).
  - ARCHITECTURE's drag flow; GOTCHAS: `setPointerCapture`, and `change` emitted before the card
    moves in the DOM.
- **Out of scope:** the click ending a drag and `onActivate`, `canMove` (M9).
- **Public API:** none.
- **Acceptance criteria:**
  1. A drop emits exactly one move event and the DOM order equals the Board's (PRODUCT's
     invariant); a drop where it was picked up emits none.
  2. A refused move leaves the Board and the DOM as they were; a throwing listener leaves them in
     step; both rethrow.
  3. In Chrome, a card dropped in its list, in another list before a card, into an empty list,
     below a short list.
- **Files:** ~10: `drag.ts`, `landed.ts`, its test, `drag.e2e.ts`, the CHANGELOG, ARCHITECTURE,
  GOTCHAS, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L2.4 (#24); DEC-36, DEC-38.

### L8.7 · Cancel, and what starts nothing
- **Status:** waiting (L8.6)
- **Goal:** Esc or a cancelled pointer abandons a drag, and presses that are not drags start none.
- **Depends on:** L8.6.
- **In scope:**
  - A `keydown` listener on `document` only during a drag (AGENTS); Esc and `pointercancel` end it
    as if never started.
  - No drag from a press on a control inside the card (button, input, link…), a press of another
    button than the main one, or a second pointer.
  - AGENTS' rule (ROADMAP M8): what the engine writes on the user's elements (an inline `display`,
    `data-lp-dragging`, the pointer capture) only during a Drag, restored at its end and on
    `destroy()`; the Clone and the Placeholder are its own elements.
- **Out of scope:** the announcement (M9); Esc reaching the page's other handlers (M9, DEC-30).
- **Public API:** none.
- **Acceptance criteria:**
  1. Esc or `pointercancel` during a drag restores the DOM and emits no event.
  2. No listener is on `document` before a drag or after its end.
  3. A press on a control, a right press and a second pointer start nothing; in Chrome, a click
     without moving changes nothing.
- **Files:** ~8: `drag.ts`, its test, `drag.e2e.ts`, the CHANGELOG, AGENTS, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L2.5 (#25); DEC-35.

### L8.8 · Auto-scroll
- **Status:** waiting (L8.7)
- **Goal:** a drag near a scrollable container's edge scrolls it.
- **Depends on:** L8.7.
- **In scope:** each scrollable container from the element under the pointer up to `root`, both
  axes, within 40 px of its visible edge, up to 20 px per frame, faster closer; the frames go on
  while the pointer rests there; the scroll written after the Placeholder (GOTCHAS: legacy L3.4's
  scroll anchoring).
- **Out of scope:** scrolling the window outside `root`.
- **Public API:** none.
- **Acceptance criteria:**
  1. Near a tall list's bottom it scrolls down, near its top up, near a board's side sideways, and
     stops at its limits.
  2. In Chrome, a card dropped at the end of a tall list, and steadily at its top.
- **Files:** ~9: `drag.ts`, its test, `drag.e2e.ts`, `board.html`, the CHANGELOG, GOTCHAS, PLAN,
  HISTORY, STATE.
- **References:** `list-picker-legacy` L2.7 (#27), L3.4 (#39); GOTCHAS.

### L8.9 · Drag lists by a handle
- **Status:** waiting (L8.8)
- **Goal:** a list pressed by its `[data-lp-list-handle]` is dragged among the lists, like a card.
- **Depends on:** L8.8.
- **In scope:** the same Drag for a `[data-lp-list]` along its parent, horizontally by the middles
  of its sibling lists, `board.moveList` at the drop; its Placeholder keeps the list's width; the
  drop target skips the cards inside a list's Clone; a handle that is itself a control still drags.
- **Out of scope:** the keyboard (L8.12).
- **Public API:** none.
- **Acceptance criteria:**
  1. A list dragged past its neighbour's middle drops after it, with one move event.
  2. In Chrome, a list dragged by its title to after the next list.
- **Files:** ~8, about 340 lines: `drag.ts`, its test, `drag.e2e.ts`, `board.html`, the
  CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L2.8 (#28); DEC-38.

### L8.10 · A card picked up with the keyboard
- **Status:** waiting (L8.9)
- **Goal:** on a focused card, Space picks it up, ↑ ↓ move it in its list, Space drops it.
- **Depends on:** L8.9.
- **In scope:** a `keydown` listener on `root` (DEC-40), for keys on the card itself (its controls
  keep theirs); a held Space repeats nothing; a handled key is `preventDefault`ed; each step one
  `board.moveCard`, then the card moves and keeps the focus; `data-lp-grabbed` while picked up; no
  pick-up during a pointer press, and a press drops a picked-up card first; GOTCHAS: Chrome's
  `focusout` on a moved element.
- **Out of scope:** ← →, Esc and the focus leaving (L8.11); lists (L8.12); making cards focusable,
  Enter and announcements (M9).
- **Public API:** none.
- **Acceptance criteria:**
  1. Space, ↓, Space moves the card one place down with one move event; at the list's end ↓ does
     nothing.
  2. In Chrome, the card keeps the focus after each step, and Space does not scroll the page.
- **Files:** ~10, about 290 lines: `keyboard.ts`, its test, `drag.ts`, `drag.e2e.ts`,
  `board.html` (focusable cards), the CHANGELOG, GOTCHAS, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.2 (#46); DEC-40.

### L8.11 · The keyboard across lists, and Esc
- **Status:** waiting (L8.10)
- **Goal:** a picked-up card moves to the neighbouring lists with ← →, and Esc puts it back.
- **Depends on:** L8.10.
- **In scope:** ← → to the same position (or the end) in the neighbouring list; Esc moves it back
  to where it was picked up; the focus leaving drops it.
- **Out of scope:** lists (L8.12).
- **Public API:** none.
- **Acceptance criteria:**
  1. → moves the card to the next list at its position or the end; at the last list it does nothing.
  2. Esc after steps leaves the Board as at the pick-up; the focus leaving keeps the steps.
- **Files:** ~7: `keyboard.ts`, its test, `drag.e2e.ts`, the CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.2 (#46); DEC-40.

### L8.12 · A list moved with the keyboard
- **Status:** waiting (L8.11)
- **Goal:** a list's focused handle picks the list up; ← → move it; Space drops; Esc puts it back.
- **Depends on:** L8.11.
- **In scope:** the same steps for a list, by `board.moveList`, `data-lp-grabbed` on the list.
- **Out of scope:** making handles focusable (M9).
- **Public API:** none.
- **Acceptance criteria:**
  1. Space, →, Space on a handle moves its list one place right with one move event.
  2. In Chrome, the handle keeps the focus; Esc puts the list back.
- **Files:** ~8: `keyboard.ts`, its test, `drag.e2e.ts`, `board.html` (focusable handles), the
  CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.3 (#47); DEC-40.

### L8.13 · A pointer drop left to the renderer
- **Status:** waiting (L8.12)
- **Goal:** with `moveElements: false`, a pointer drop only changes the Board, for a renderer that
  draws from the Snapshot.
- **Depends on:** L8.12.
- **In scope:** `createDrag`'s `options`; the drop calls the Board and leaves the element where it
  was; a Board change that removes the dragged item, or the list its Placeholder is in, cancels the
  drag; `true` stays the default.
- **Out of scope:** the keyboard with `moveElements: false` (a pick-up surviving a redraw, M9).
- **Public API:** `createDrag(root, board, options?)`, `DragOptions` with `moveElements?: boolean`.
- **Acceptance criteria:**
  1. With `false`, a drop emits one move event and writes no DOM besides removing the Clone and the
     Placeholder.
  2. Removing the dragged card from the Board during a drag cancels it.
- **Files:** ~8: `drag.ts`, its test, `index.ts`, the README, the CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L5.1 (#111); DEC-38, DEC-43.

## Later
Ideas not planned yet, from list-picker (DEC-30); a milestone's planning picks from here.
- A single move emitted without `#emitMoves`' arrays and closures: since legacy's L4.24 they cost
  about 0.05 µs per move, a third of a small board's move (`docs/decisions/0001`); `npm run bench`
  measures the fix.
- Click to select several cards, then click a target list to move them all (from list-picker-js).
- A "keep original order" mode: a card returning to a list goes back to its original position.
- A grab-side state attribute, so the user can tilt the Clone.
- Fractional ranks (LexoRank-like) computed from a move event, as a helper for persistence.
- Virtualised lists for very long boards.
- `addList` and `addCard` generating the id when the value has none, and returning it.
- Bugs for M9: a Board change from outside ends a keyboard pick-up (the focus is lost); Esc during a
  drag also reaches the page's other Esc handlers; the keyboard's two `setTimeout(…, 0)` outlive
  `destroy()`.
