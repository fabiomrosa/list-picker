# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L9.1 · `mount` draws a Board
- **Status:** next
- **Goal:** `mount(root, board, renderers)` draws a Board from the user's Renderers and drags it.
- **Depends on:** M8 (done).
- **In scope:** per list a `[data-lp-list]` holding the list Renderer's element (marked
  `data-lp-list-handle`, focusable) and a `[data-lp-cards]` of its cards (each the card Renderer's
  element, marked `data-lp-card`, focusable); a Renderer must return a new, detached element, or
  `mount` throws with its id; `createDrag` started on `root`; `destroy()` removes the containers
  and every listener (DEC-39).
- **Out of scope:** following later Board changes (L9.2 to L9.4); the options (L9.6 to L9.8).
- **Public API:** `mount(root, board, renderers, options?)`, `Mount` (`destroy()`), `Renderers`
  (`renderList`, `renderCard`), as 1.0.1 has them; `options` is `DragOptions`.
- **Acceptance criteria:**
  1. A Board of lists and cards is drawn in order, in the engine's markup, the Renderers' elements
     themselves (no wrapper), cards and handles focusable unless the Renderer set `tabindex`.
  2. A Renderer returning an attached or reused element throws `list-picker: …` naming the id.
  3. `destroy()` leaves `root` as it was and drags nothing.
- **Files:** ~7: `mount.ts`, its test, `index.ts`, the CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L3.1 (#36); DEC-32, DEC-39.

### L9.2 · `mount` follows the Board by id
- **Status:** waiting (L9.1)
- **Goal:** each Board change shows in the page, kept elements moved, never redrawn.
- **Depends on:** L9.1.
- **In scope:** on `change`, the Renderers run for new lists and cards only (their errors throw
  from the Board call and write nothing); the DOM writes follow in a microtask (after a drop's own
  write), moving only what is out of order (the longest run in order stays), removing what left.
- **Out of scope:** a change during a drag (L9.3); a changed value (L9.4).
- **Public API:** none.
- **Acceptance criteria:**
  1. After adds, removes, moves and swaps the DOM equals the Snapshot, and a kept element is the
     same element (its focus and input state kept).
  2. A Renderer that throws on an add: the error reaches the caller of `addCard`, the DOM is
     unchanged.
- **Files:** ~6: `mount.ts`, its test, the CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L3.2 (#37), L4.1 (#45); GOTCHAS (`MutationObserver`
  records).

### L9.3 · `mount` during a drag
- **Status:** waiting (L9.2)
- **Goal:** a Board change during a drag waits for the drag's end, and one that removes the
  dragged item (or the list the Placeholder is in) cancels it.
- **Depends on:** L9.2.
- **In scope:** `mount`'s writes wait while a drag is active and run when it ends; the engine tells
  `mount` what is dragged and when a drag ends, and cancels on request (internal, not exported);
  the drop skips elements the Board no longer holds (L8.6 does).
- **Out of scope:** `moveElements: false` under `mount` (L9.9).
- **Public API:** none.
- **Acceptance criteria:**
  1. A card added and one removed during a drag show after the drop, the DOM equal to the Board.
  2. Removing the dragged card, or its Placeholder's list, during a drag cancels it.
- **Files:** ~7: `mount.ts`, `drag.ts`, their tests, the CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.1 (#45); GOTCHAS (during an active drag `mount` writes
  nothing).

### L9.4 · `mount` draws a changed value
- **Status:** waiting (L9.3)
- **Goal:** `updateList` or `updateCard` redraws that item alone, and the focus, a keyboard
  pick-up and a press follow the new element.
- **Depends on:** L9.3.
- **In scope:** a Renderer runs again for a value that is another object than the one it drew; the
  new element takes the old one's place; the engine's `replace(current, next)` moves the focus, a
  pick-up and a press to it (internal).
- **Out of scope:** content changes inside the user's element (the Renderer's own business).
- **Public API:** none.
- **Acceptance criteria:**
  1. `updateCard` redraws that card only; the same value object redraws nothing.
  2. In Chrome, renaming a focused, picked-up card keeps the focus and the pick-up on its new
     element.
- **Files:** ~9: `mount.ts`, `drag.ts`, `keyboard.ts`, their tests, `drag.e2e.ts`, the CHANGELOG,
  PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.8 (#53), L4.9 (#54).

### L9.5 · The test page drawn by `mount`
- **Status:** waiting (L9.4)
- **Goal:** the browser tests drive a Board drawn by `mount`, the demo page CONVENTIONS waits for.
- **Depends on:** L9.4.
- **In scope:** `e2e/board.html` draws its Board with `mount` and the user's Renderers (no
  hand-written markup, no `tabindex` of its own); every M8 browser test still passes on it;
  CONVENTIONS §2 and §5 say so.
- **Out of scope:** the site's demos (M12).
- **Public API:** none.
- **Acceptance criteria:**
  1. The whole browser suite passes on the page drawn by `mount`.
  2. A drop, then a keyboard step, leave the DOM equal to the Board (the page's own check).
- **Files:** ~6: `board.html`, `drag.e2e.ts`, CONVENTIONS, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L3.3 (#38); CONVENTIONS §5.

### L9.6 · Live announcements
- **Status:** waiting (L9.5)
- **Goal:** a screen reader hears each pick-up, move, drop and cancel, in English unless the
  `messages` option replaces a message.
- **Depends on:** L9.5.
- **In scope:** an `aria-live="assertive"` region (`data-lp-live`) appended to `body`, removed by
  `destroy()`; the label from `aria-label`, else the text, else the id (a list's from its handle);
  the position and count from the Board; pointer and keyboard both announce (DEC-41).
- **Out of scope:** other languages than the defaults (the user's `messages`).
- **Public API:** `DragOptions.messages?: Partial<Messages>`, `Messages`, `Announcement`, as 1.0.1.
- **Acceptance criteria:**
  1. A keyboard pick-up, step, drop and Esc, and a pointer drop and cancel, each set the region's
     text to the default message, with label, list and position.
  2. A replaced message is used; `destroy()` removes the region.
- **Files:** ~9: `announce.ts`, its test, `drag.ts`, `keyboard.ts`, `index.ts`, `drag.e2e.ts`, the
  CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.4 (#48); DEC-41.

### L9.7 · Activating a card or a list
- **Status:** waiting (L9.6)
- **Goal:** a click that started no drag, or Enter, on a card or a list's handle calls
  `onActivate`; the click ending a drag reaches neither the item nor the page.
- **Depends on:** L9.6.
- **In scope:** `onActivate({ kind, id })`; not on the item's controls; Enter never picks up or
  drops (DEC-40 amended); the click a list's handle sends to the list (pointer capture, GOTCHAS)
  still activates it; the click after a drag swallowed.
- **Out of scope:** what the app opens (the user's).
- **Public API:** `DragOptions.onActivate?`, `Activation`, as 1.0.1.
- **Acceptance criteria:**
  1. A click without moving, or Enter, on a card and on a handle calls `onActivate` once with its
     kind and id; on a control inside, or after a drag, never.
  2. In Chrome, the click that ends a drag opens nothing.
- **Files:** ~8: `drag.ts`, `keyboard.ts`, their tests, `index.ts`, `drag.e2e.ts`, the CHANGELOG,
  PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.10 (#55, #57); DEC-40, DEC-42.

### L9.8 · Rules for where items may move
- **Status:** waiting (L9.7)
- **Goal:** `canMove` lets the app refuse a place; a refused place is never shown or applied.
- **Depends on:** L9.7.
- **In scope:** `canMove({ kind, id, toListId, beforeId })` asked in each pointer frame before the
  Placeholder goes there, again at the drop (a refused drop cancels), and before each keyboard
  step (the next allowed place, or none); where the item was picked up is always allowed.
- **Out of scope:** asynchronous rules.
- **Public API:** `DragOptions.canMove?`, `ProposedMove`, as 1.0.1.
- **Acceptance criteria:**
  1. A full list (at most 3 cards) refuses a fourth by pointer and by keyboard; the origin stays
     allowed.
  2. In Chrome, the Placeholder never shows in a refused list.
- **Files:** ~9: `drag.ts`, `keyboard.ts`, their tests, `index.ts`, `drag.e2e.ts`, `board.html`,
  the CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.11 (#56); DEC-42.

### L9.9 · A keyboard pick-up surviving a redraw
- **Status:** waiting (L9.8)
- **Goal:** with `moveElements: false`, a keyboard step only changes the Board, and the pick-up and
  the focus follow the item's id to the element the renderer draws.
- **Depends on:** L9.8.
- **In scope:** a step moves the Board only; a `MutationObserver` while picked up finds the item by
  id again and puts the pick-up and the focus back (only right after a step, so a click away still
  drops it); Esc's refocus after the renderer draws it back; no timer outlives `destroy()` (the bug
  DEC-30 places here).
- **Out of scope:** React (M10).
- **Public API:** none.
- **Acceptance criteria:**
  1. With a renderer that redraws from the Snapshot (in sync or in a microtask), Space, ↓, → and
     Space move the card with the focus and the pick-up following it.
  2. Esc puts it back and the focus on its new element; after `destroy()` no timer runs.
  3. In Chrome, the same on a redrawing page.
- **Files:** ~8: `keyboard.ts`, its test, `drag.e2e.ts`, a redrawing test page, the CHANGELOG,
  PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L5.2 (#112, #113); GOTCHAS (focus on `body` after a
  redraw).

### L9.10 · A Board change from outside keeps a pick-up
- **Status:** waiting (L9.9)
- **Goal:** a picked-up card that `mount` moves for a change made outside the engine (an app
  putting back a failed save's order) keeps the focus and the pick-up (a bug DEC-30 places here).
- **Depends on:** L9.9.
- **In scope:** `mount`'s write moves a focused element without the engine reading the blur as
  the focus leaving, and gives the focus back.
- **Out of scope:** the bugs PLAN's Later keeps (radio buttons, `destroy()` in a listener).
- **Public API:** none.
- **Acceptance criteria:**
  1. In Chrome, a picked-up card moved by an outside `moveCard` keeps the focus and the pick-up,
     and the next arrow moves it.
- **Files:** ~8: `mount.ts`, `keyboard.ts`, their tests, `drag.e2e.ts`, the CHANGELOG, GOTCHAS,
  PLAN, HISTORY, STATE.
- **References:** DEC-30 ("the open items"); `list-picker-legacy` GOTCHAS (a Board change made
  outside the engine).

### L9.11 · Esc is the engine's alone
- **Status:** waiting (L9.10)
- **Goal:** Esc that cancels a drag or a pick-up reaches no other Esc handler of the page (a bug
  DEC-30 places here).
- **Depends on:** L9.10.
- **In scope:** the engine's Esc calls `stopPropagation` and `preventDefault`, for a pointer drag
  (its `document` listener, capture phase) and a keyboard pick-up; any other Esc goes on.
- **Out of scope:** Esc while nothing is dragged or picked up.
- **Public API:** none.
- **Acceptance criteria:**
  1. A page's own Esc handler does not run for the engine's Esc, and does for any other.
- **Files:** ~7: `drag.ts`, `keyboard.ts`, their tests, the CHANGELOG, PLAN, HISTORY, STATE.
- **References:** DEC-30 ("the open items").

### L9.12 · vanilla's README
- **Status:** waiting (L9.11)
- **Goal:** the README documents everything vanilla does again, as 1.0.1's did, and saving the
  order.
- **Depends on:** L9.11.
- **In scope:** a `mount` example (check-pack type-checks it), the markup and its attributes, the
  styling hooks (`data-lp-dragging`, `-grabbed`, `-clone`, `-placeholder`, `touch-action`), the
  keyboard, the options, saving the order from the `move` event (and putting it back on failure).
- **Out of scope:** the site's pages (M12).
- **Public API:** none.
- **Acceptance criteria:**
  1. `npm run verify`'s check-pack type-checks every `ts` block of the README.
  2. Every option and attribute the code has is documented, and nothing it doesn't.
- **Files:** ~5: the README, the CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` 1.0.1's README, L5.13 (#134).

### L9.13 · The drag's trace and record 0002
- **Status:** waiting (L9.12)
- **Goal:** a measured answer to "does a drag force layouts?", redone on the rewrite.
- **Depends on:** L9.12.
- **In scope:** `npm run trace` (`bench/drag-trace.ts`): five drags in headless Chrome on the test
  page, a `devtools.timeline` trace, forced layouts and style recalculations counted inside each
  `pointermove` and animation frame; record 0002 with today's numbers next to legacy's.
- **Out of scope:** a trace in CI.
- **Public API:** none.
- **Acceptance criteria:**
  1. `npm run trace` prints the counts and fails if it finds no `pointermove` or no frame.
  2. Record 0002 states the method, the machine and the numbers.
- **Files:** ~7: `bench/drag-trace.ts`, `package.json`, `docs/decisions/0002`, GOTCHAS, PLAN,
  HISTORY, STATE.
- **References:** `list-picker-legacy` L3.4 (#39), its record 0002; DEC-30 (records 0001, 0002).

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
- A card holding a checked radio button: its Clone (`cloneNode`) joins the same radio group and
  unchecks the original, which the end doesn't restore (in legacy too; L8.3's review).
- A `move` or `change` listener that calls `destroy()` during a drop ends the drag inside
  `moveCard`, so the card never takes the Placeholder's place: the DOM and the Board disagree (in
  legacy too; L8.6's review).
- A card that is itself a control (`<button data-lp-card>`) starts no drag, and a `root` that is
  itself a `[data-lp-list]` would hide itself when its handle drags, or move itself with the
  keyboard (L8.9's and L8.12's reviews; legacy too).
