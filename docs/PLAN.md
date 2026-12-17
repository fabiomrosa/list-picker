# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L9.1 · `mount` draws a Board
- **Status:** next
- **Goal:** `mount(root, board, renderers)` draws a Board from the user's Renderers and drags it.
- **Depends on:** L8.13; DEC-39.
- **In scope:** per list a `[data-lp-list]` holding the list Renderer's element (marked
  `data-lp-list-handle`, focusable) and a `[data-lp-cards]` of its cards (each the card Renderer's
  element, marked `data-lp-card`, focusable unless it sets `tabindex`); `mount` throws without a
  root element, and when a Renderer returns no element, an attached one or one it returned before;
  `createDrag` started on `root`; `destroy()` removes the containers and every listener; the
  README's example becomes `mount`'s.
- **Out of scope:** following later Board changes (L9.2 to L9.6); the options (L9.7 to L9.12).
- **Public API:** `mount(root, board, renderers, options?)`, `Mount` (`destroy()`), `Renderers`
  (`renderList`, `renderCard`), as 1.0.1 has them; `options` is `DragOptions`.
- **Acceptance criteria:**
  1. A Board of lists and cards is drawn in order, in the engine's markup, the Renderers' elements
     themselves (no wrapper).
  2. A missing root, or a Renderer returning a non-element, an attached or a reused element, throws
     `list-picker: …` naming the id.
  3. `destroy()` leaves `root` as it was and drags nothing.
- **Files:** ~8, about 230 lines: `mount.ts`, `test/mount.test.ts`, `index.ts`, the README, the
  CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L3.1 (#36); DEC-32, DEC-39.

### L9.2 · `mount` follows the Board by id
- **Status:** waiting (L9.1)
- **Goal:** each Board change shows in the page, kept elements moved, never redrawn.
- **Depends on:** L9.1.
- **In scope:** on `change`, the Renderers run for new lists and cards only; the DOM writes follow
  in a microtask, once per tick (after a drop's own write), moving only what is out of order (the
  longest run in order stays), removing what left; a card removed and added back before the write
  keeps its element if the value is the same object; GOTCHAS: `mount` writes in a microtask, and
  `MutationObserver` records.
- **Out of scope:** Renderer errors (L9.3); a change during a drag (L9.4); a changed value (L9.6).
- **Public API:** none.
- **Acceptance criteria:**
  1. After adds, removes, moves and swaps the DOM equals the Snapshot, and a kept element is the
     same element (its focus and input state kept).
  2. After a drop `mount` writes nothing (the engine already moved the element).
- **Files:** ~7, about 250 lines: `mount.ts`, `test/mount.test.ts`, the CHANGELOG, GOTCHAS, PLAN,
  HISTORY, STATE.
- **References:** `list-picker-legacy` L3.2 (#37); DEC-39.

### L9.3 · Renderer errors
- **Status:** waiting (L9.2)
- **Goal:** a Renderer that throws makes the Board call throw and writes nothing.
- **Depends on:** L9.2.
- **In scope:** the Renderers run inside the `change` listener, before any write, so their error
  reaches the caller of the Board operation; after one, `mount` writes nothing until a later change
  renders every item, and each later change (a drop's too) throws again; GOTCHAS.
- **Out of scope:** recovering the item (the Board keeps it; the user removes it or fixes the
  Renderer).
- **Public API:** none.
- **Acceptance criteria:**
  1. A Renderer that throws on an add: `addCard` throws its error, the DOM is unchanged.
  2. The next changes throw again and write nothing, until the Renderer succeeds; then the DOM
     equals the Board.
- **Files:** ~7, about 150 lines: `mount.ts`, `test/mount.test.ts`, the CHANGELOG, GOTCHAS, PLAN,
  HISTORY, STATE.
- **References:** `list-picker-legacy` L4.1 (#45); its GOTCHAS (after a Renderer error).

### L9.4 · `mount` during a drag
- **Status:** waiting (L9.3)
- **Goal:** a Board change during a drag waits for the drag's end, and one that removes the
  dragged item (or the list the Placeholder is in) cancels it.
- **Depends on:** L9.3.
- **In scope:** `mount`'s writes wait while a drag is active and run when it ends; the engine tells
  `mount` what is dragged and when a drag ends, and cancels on request (internal, not exported);
  the Placeholder never goes into a list the Board removed during the drag; a press whose card
  `mount` removed before the threshold starts no drag; with `moveElements: false` under `mount`,
  `mount` moves the dropped element; GOTCHAS (during a drag `mount` writes nothing).
- **Out of scope:** the keyboard with `moveElements: false` (L9.13).
- **Public API:** none.
- **Acceptance criteria:**
  1. A card added and one removed during a drag show after the drop, the DOM equal to the Board.
  2. Removing the dragged card, or its Placeholder's list, during a drag cancels it; a removed
     list takes no Placeholder; a press on a card removed before 4 px drags nothing.
  3. With `moveElements: false`, a drop under `mount` changes the Board and `mount` moves the card.
- **Files:** ~9, about 290 lines: `mount.ts`, `drag.ts`, `test/mount.test.ts`, `test/drag.test.ts`,
  the CHANGELOG, GOTCHAS, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.1 (#45), its `mount.test.ts`; DEC-39.

### L9.5 · The test page drawn by `mount`
- **Status:** waiting (L9.4)
- **Goal:** the browser tests drive a Board drawn by `mount`, M9's demo page.
- **Depends on:** L9.4.
- **In scope:** `e2e/board.html` draws its Board with `mount` and Renderers (no hand-written
  markup, no `tabindex` of its own); every M8 browser test still passes on it; a card removed with
  its × during a drag leaves the page and the Board in step; CONVENTIONS §2 and §5 say so.
- **Out of scope:** the site's demos (M12).
- **Public API:** none.
- **Acceptance criteria:**
  1. The whole browser suite passes on the page drawn by `mount`.
  2. In Chrome, a card removed with its × during a drag: after the drop the DOM equals the Board.
- **Files:** ~6, about 200 lines: `board.html`, `drag.e2e.ts`, CONVENTIONS, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L3.3 (#38), its #98 test; CONVENTIONS §5.

### L9.6 · `mount` draws a changed value
- **Status:** waiting (L9.5)
- **Goal:** `updateList` or `updateCard` redraws that item alone, and the focus, a keyboard pick-up
  and a press follow the new element.
- **Depends on:** L9.5.
- **In scope:** a Renderer runs again for a value that is another object than the one it drew; the
  new element takes the old one's place; the engine's `replace(current, next)` moves the focus, a
  pick-up and a press to it (internal).
- **Out of scope:** content changes inside the user's element (the Renderer's own business).
- **Public API:** none.
- **Acceptance criteria:**
  1. `updateCard` redraws that card only; the same value object redraws nothing.
  2. In Chrome, renaming a focused, picked-up card keeps the focus and the pick-up on its new
     element.
- **Files:** ~10, about 300 lines: `mount.ts`, `drag.ts`, `keyboard.ts`, `test/mount.test.ts`,
  `test/keyboard.test.ts`, `drag.e2e.ts`, the CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.8 (#53), L4.9 (#54).

### L9.7 · Announcements for the keyboard
- **Status:** waiting (L9.6)
- **Goal:** a screen reader hears each keyboard pick-up, move, drop and cancel, in English unless
  the `messages` option replaces a message (DEC-41).
- **Depends on:** L9.6.
- **In scope:** an `aria-live="assertive"` region (`data-lp-live`) appended to `body`, removed by
  `destroy()`; the label from `aria-label`, else the text, else the id (a list's from its handle);
  the position and count from the Board; an item off the Board is not announced; the README's
  option.
- **Out of scope:** the pointer's announcements (L9.8).
- **Public API:** `DragOptions.messages?: Partial<Messages>`, `Messages`, `Announcement`, as 1.0.1.
- **Acceptance criteria:**
  1. A keyboard pick-up, step, drop and Esc each set the region's text to the default message, with
     label, list and position.
  2. A replaced message is used; `destroy()` removes the region.
- **Files:** ~10, about 260 lines: `announce.ts`, `test/announce.test.ts`, `keyboard.ts`,
  `drag.ts`, `index.ts`, the README, the CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.4 (#48); DEC-41.

### L9.8 · Announcements for the pointer
- **Status:** waiting (L9.7)
- **Goal:** a pointer pick-up, drop and cancel are announced too.
- **Depends on:** L9.7.
- **In scope:** the drag says `pickUp`, `drop` and `cancel` (a throwing listener's drop announced
  only if the Board moved the item); a user's message that throws leaves a drag Esc still cancels.
- **Out of scope:** announcing each frame (no `move` for the pointer).
- **Public API:** none.
- **Acceptance criteria:**
  1. A pointer pick-up, drop and Esc set the region's text.
  2. In Chrome, a drag's drop is in the live region.
- **Files:** ~7, about 150 lines: `drag.ts`, `test/announce.test.ts`, `drag.e2e.ts`, the CHANGELOG,
  PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.4 (#48).

### L9.9 · Activating a card or a list
- **Status:** waiting (L9.8)
- **Goal:** a click that started no drag, or Enter, on a card or a list's handle calls `onActivate`.
- **Depends on:** L9.8.
- **In scope:** `onActivate({ kind, id })`; not on the item's controls; Enter never picks up or
  drops (DEC-40 amended); none during a press; the README's option.
- **Out of scope:** the click that ends a drag, and a handle's click under pointer capture (L9.10).
- **Public API:** `DragOptions.onActivate?`, `Activation`, as 1.0.1.
- **Acceptance criteria:**
  1. A click without moving, or Enter, on a card and on a handle calls `onActivate` once with its
     kind and id; on a control inside, never.
- **Files:** ~9, about 220 lines: `drag.ts`, `keyboard.ts`, `test/activate.test.ts`, `index.ts`,
  the README, the CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.10 (#55); DEC-40, DEC-42.

### L9.10 · The click that ends a drag
- **Status:** waiting (L9.9)
- **Goal:** the click that ends a drag reaches neither the item nor the page, and a list's handle
  pressed with the pointer captured still activates the list.
- **Depends on:** L9.9.
- **In scope:** the click after a drag swallowed (capture phase) in a browser that fires one; a
  keyboard's click (`detail` 0) never swallowed; the click a captured handle sends to the list
  activates it; a press followed across `replace` (#57); GOTCHAS (Chrome fires no click after a
  drag).
- **Out of scope:** what the app opens.
- **Public API:** none.
- **Acceptance criteria:**
  1. A click dispatched after a drag reaches no listener of the item or the page, and calls no
     `onActivate`; the next click does.
  2. In Chrome, a click on a list's title, without moving, activates the list.
- **Files:** ~9, about 180 lines: `drag.ts`, `test/activate.test.ts`, `board.html`, `drag.e2e.ts`,
  the CHANGELOG, GOTCHAS, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.10 (#55, #57).

### L9.11 · Rules for where a pointer drag may go
- **Status:** waiting (L9.10)
- **Goal:** `canMove` lets the app refuse a place; a refused place is never shown, nor dropped on.
- **Depends on:** L9.10.
- **In scope:** `canMove({ kind, id, toListId, beforeId })` asked in each frame before the
  Placeholder goes there (read before any write) and again at the drop (refused: the drag cancels);
  where the item was picked up is always allowed; the test page refuses a fourth card in Doing
  only; the README's option.
- **Out of scope:** the keyboard (L9.12); asynchronous rules.
- **Public API:** `DragOptions.canMove?`, `ProposedMove`, as 1.0.1.
- **Acceptance criteria:**
  1. With Doing full, a card's Placeholder never goes into it and a drop there moves nothing; the
     origin stays allowed.
  2. In Chrome, the Placeholder never shows in a refused list.
- **Files:** ~10, about 250 lines: `drag.ts`, `test/can-move.test.ts`, `index.ts`, `board.html`,
  `drag.e2e.ts`, the README, the CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.11 (#56); DEC-42.

### L9.12 · Rules for keyboard steps
- **Status:** waiting (L9.11)
- **Goal:** a keyboard step skips to the next place `canMove` allows, or does nothing.
- **Depends on:** L9.11.
- **In scope:** before each step, `canMove` for the next place, then the one after (within a list,
  across lists), the origin always allowed.
- **Out of scope:** asynchronous rules.
- **Public API:** none.
- **Acceptance criteria:**
  1. With Doing full, → from To do skips Doing to Done; Esc puts the card back.
- **Files:** ~6, about 150 lines: `keyboard.ts`, `test/can-move.test.ts`, the CHANGELOG, PLAN,
  HISTORY, STATE.
- **References:** `list-picker-legacy` L4.11 (#56).

### L9.13 · A keyboard pick-up follows a redraw
- **Status:** waiting (L9.12)
- **Goal:** with `moveElements: false`, a keyboard step only changes the Board, and the pick-up and
  the focus follow the item's id to the element the renderer draws.
- **Depends on:** L9.12.
- **In scope:** `drag.ts` passes `moveElements` to the keyboard; a step moves the Board only; a
  `MutationObserver` while picked up finds the item by id again and puts the pick-up and the focus
  back (only right after a step: a click away still drops it); a redrawing test page; under
  `mount`, a step changes the Board and `mount` moves the element, the pick-up and the focus
  staying; GOTCHAS (the focus on `body` after a redraw); the README's option.
- **Out of scope:** Esc's refocus and the timers (L9.14); React (M10).
- **Public API:** none.
- **Acceptance criteria:**
  1. With a renderer that redraws from the Snapshot (in sync or in a microtask), Space, ↓, → and
     Space move the card with the focus and the pick-up following it.
  2. The same under `mount` with `moveElements: false`.
  3. In Chrome, the same on the redrawing page.
- **Files:** ~11, about 300 lines: `keyboard.ts`, `drag.ts`, `test/keyboard.test.ts`, `redraw.html`,
  `drag.e2e.ts`, the README, the CHANGELOG, GOTCHAS, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L5.2 (#112); its GOTCHAS.

### L9.14 · Esc's refocus after a redraw, and no stray timer
- **Status:** waiting (L9.13)
- **Goal:** Esc puts a redrawn card back with the focus on its new element, and nothing of the
  keyboard runs after `destroy()` (a bug DEC-30 places here).
- **Depends on:** L9.13.
- **In scope:** Esc's move by id, the focus following once the renderer draws it back (unless the
  user moved it meanwhile); the `focusout` decision after a redraw; no timer, or one cleared by
  `destroy()`.
- **Out of scope:** React (M10).
- **Public API:** none.
- **Acceptance criteria:**
  1. With `moveElements: false`, Esc after steps puts the card back and the focus on its new
     element.
  2. After `destroy()` no timer or observer of the keyboard runs.
- **Files:** ~7, about 150 lines: `keyboard.ts`, `test/keyboard.test.ts`, `drag.e2e.ts`, the
  CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L5.2's fix (#113); DEC-30.

### L9.15 · A Board change from outside keeps a pick-up
- **Status:** waiting (L9.14)
- **Goal:** a picked-up card that `mount` moves for a change made outside the engine (an app
  putting back a failed save's order) keeps the focus and the pick-up (a bug DEC-30 places here).
- **Depends on:** L9.14.
- **In scope:** `mount`'s write moves a focused element without the engine reading the blur as the
  focus leaving, and gives the focus back.
- **Out of scope:** the bugs PLAN's Later keeps (radio buttons, `destroy()` in a listener).
- **Public API:** none.
- **Acceptance criteria:**
  1. In Chrome, a picked-up card moved by an outside `moveCard` keeps the focus and the pick-up,
     and the next arrow moves it.
- **Files:** ~9, about 150 lines: `mount.ts`, `keyboard.ts`, `test/mount.test.ts`, `drag.e2e.ts`,
  the CHANGELOG, GOTCHAS, PLAN, HISTORY, STATE.
- **References:** DEC-30 ("the open items"); `list-picker-legacy` GOTCHAS (a Board change made
  outside the engine).

### L9.16 · Esc is the engine's alone
- **Status:** waiting (L9.15)
- **Goal:** the Esc that cancels a drag or a pick-up reaches no other Esc handler of the page (a bug
  DEC-30 places here).
- **Depends on:** L9.15.
- **In scope:** the drag's `document` listener moved to the capture phase, and the keyboard's Esc,
  call `stopPropagation` and `preventDefault`; any other Esc goes on.
- **Out of scope:** Esc while nothing is dragged or picked up; a page's `window` capture handler,
  which runs first.
- **Public API:** none.
- **Acceptance criteria:**
  1. A page's own Esc handlers on `document` and `window` (bubble phase) do not run for the
     engine's Esc, and do for any other.
- **Files:** ~8, about 120 lines: `drag.ts`, `keyboard.ts`, `test/drag.test.ts`,
  `test/keyboard.test.ts`, the CHANGELOG, PLAN, HISTORY, STATE.
- **References:** DEC-30 ("the open items").

### L9.17 · vanilla's README
- **Status:** waiting (L9.16)
- **Goal:** the README documents vanilla as 1.0.1's did, and saving the order.
- **Depends on:** L9.16.
- **In scope:** the markup and its attributes, the styling hooks (`data-lp-dragging`, `-grabbed`,
  `-clone`, `-placeholder`, `touch-action`, the list's Clone), the keyboard, saving the order from
  the `move` event and putting it back on failure (the options and `mount`'s example came with
  their slices).
- **Out of scope:** the site's pages (M12).
- **Public API:** none.
- **Acceptance criteria:**
  1. `npm run verify`'s check-pack type-checks every `ts` block of the README.
  2. Every option and attribute the code has is documented, and nothing it doesn't.
- **Files:** ~5, about 250 lines: the README, the CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` 1.0.1's README, L5.13 (#134).

### L9.18 · The drag's trace and record 0002
- **Status:** waiting (L9.17)
- **Goal:** a measured answer to "does a drag force layouts?", redone on the rewrite.
- **Depends on:** L9.17.
- **In scope:** `npm run trace` (`npm run build`, then `bench/drag-trace.ts`): a static server of
  its own, five drags in headless Chrome on the test page (within a list, into another, into the
  empty one, auto-scrolling To do, a list by its title), a `devtools.timeline` trace, forced
  layouts and style recalculations counted inside each `pointermove` and animation frame; record
  0002 with today's numbers and the claim compared with legacy's.
- **Out of scope:** a trace in CI.
- **Public API:** none.
- **Acceptance criteria:**
  1. `npm run trace` prints the counts and fails if it finds no `pointermove` or no frame.
  2. Record 0002 states the method, the machine and the numbers: no forced layout in `pointermove`.
- **Files:** ~7, about 200 lines: `bench/drag-trace.ts`, `package.json`, `docs/decisions/0002`,
  GOTCHAS, PLAN, HISTORY, STATE.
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
