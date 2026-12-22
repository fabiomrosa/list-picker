# Changelog

All notable changes to `@list-picker/vanilla` are documented here, in the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format; versions follow
[Semantic Versioning](https://semver.org/).

## Unreleased
- `createDrag(root, board)` rewritten from zero, test-first: a press on a `[data-lp-card]` moved
  past 4 px picks the card up, hidden and marked `data-lp-dragging` until the release, which shows
  it again with its own inline `display`; `destroy()` removes every listener.
- A picked-up card shows its Clone, an inert copy without ids, fixed over it in `root`
  (`data-lp-clone`), and a Placeholder of its height holds its place in its list's width
  (`data-lp-placeholder`); both go at the release.
- The Clone follows the pointer, written once per animation frame with the `translate` property
  (an author's `rotate` keeps it under the pointer); a frame still pending at the release runs
  first.
- The Placeholder follows the drop target: in the list under the pointer (or, off every list, the
  list in the pointer's column), before the first card whose middle is below the pointer, or at
  the end; the DOM is written only when its place changes.
- The release drops the card: `board.moveCard` into the Placeholder's list, before its next card
  (past any the Board no longer holds there), then the card takes the Placeholder's place. If the
  Board refuses, the card goes back; if a listener throws after the move, the DOM still follows;
  both rethrow.
- Esc (listened to on the document only during a drag) and `pointercancel` abandon a drag with
  nothing moved; a press on a control inside a card, of another button than the main one, or of a
  second pointer starts no drag.
- Auto-scroll: during a drag, each scrollable container around the pointer (up to `root`, on
  both axes) scrolls while the pointer is within 40 px of its visible edge, up to 20 px per frame,
  faster closer, and stops at its limits.
- Lists drag too: a `[data-lp-list]` pressed by a `[data-lp-list-handle]` inside it (a handle that
  is itself a button included) moves among its sibling lists by their horizontal middles, its
  Placeholder its width and height, and drops with `board.moveList`.
- The keyboard: on a focused card, Space picks it up (`data-lp-grabbed`), ↑ ↓ move it one place
  in its list (each step one `board.moveCard`, the card keeping the focus), and Space drops it; a
  pointer press drops it first, and nothing is picked up during a press.
- ← → move a picked-up card to the same position (or the end) in the neighbouring list, Esc puts
  it back where it was picked up, and the focus leaving it (not to its own controls) drops it.
- A list moves the same way by its focused `[data-lp-list-handle]`: Space, ← →, Space or Esc, with
  `board.moveList` and `data-lp-grabbed` on the list.
- `createDrag(root, board, options?)` and `DragOptions`: `moveElements: false` leaves a pointer
  drop to a renderer that draws from the Snapshot (the Board changes, the element stays), and a
  Board change that removes the dragged item, or its Placeholder's list, cancels the drag.
- `mount(root, board, renderers, options?)`, `Mount` and `Renderers` rewritten: the Board drawn
  from the Renderers' own elements in the engine's markup (headers and cards focusable), each result
  checked before anything is written, then dragged; `destroy()` removes the containers, with the
  elements, and every listener.
- `mount` follows the Board by id: on each change a Renderer runs only for a new list or card (or,
  below, a changed value), and the DOM follows in a microtask, moving only what is out of place
  (kept elements are never redrawn) and removing what left.
- A Renderer's error reaches the caller of the Board operation, and `mount` writes nothing until a
  later change renders every item (each change in between throws again, a drop's too).
- During a drag `mount` writes nothing until the drag ends; a change that removes the dragged item,
  or the list its Placeholder is in, cancels the drag. The Placeholder never goes into a list the
  Board removed, and a press on a card removed before 4 px drags nothing.
- `updateList` or `updateCard` redraws that item alone (the same value object redraws nothing): its
  Renderer's new element takes the old one's place, and the focus, a keyboard pick-up and a press
  follow it.
- Live announcements for the keyboard (DEC-41): each pick-up, step, drop and cancel is announced in
  an `aria-live` region on `body` (removed by `destroy()`), in English unless `messages` replaces
  a text; `Messages` and `Announcement` as 1.0.1 has them.
- A pointer drag's pick-up, drop and cancel are announced too (not each pointer move); a message
  that throws leaves a drag Esc still cancels, and `mount` still follows the Board.
- `onActivate({ kind, id })` and `Activation`, as 1.0.1: a click on a card or a list's handle, or
  Enter on a focused one, activates it (never its controls, nor during a press); Enter never picks
  up or drops.
- The click that ends a drag reaches no listener inside `root` nor a bubbling one on the page (a
  keyboard's click is never swallowed), and a click on a list's handle activates the list even
  though the pointer capture sends it to the list.
- `canMove(move)` and `ProposedMove`, as 1.0.1, for a pointer drag: asked in each frame before the
  Placeholder goes to a place, and again at the drop (a refused drop cancels); the origin is always
  allowed.
- `canMove` for the keyboard too: a step skips to the next place it allows (within a list, or to
  a further list), or does nothing; where the item was picked up is always allowed.
- `moveElements: false` for the keyboard too: a step only changes the Board, and the pick-up and
  the focus follow the item's id to the element the renderer draws (a click away still drops it).
- With `moveElements: false`, Esc gives the focus back to the card once the renderer draws it,
  unless the focus has moved meanwhile; no keyboard timer runs after `destroy()`.
- A card `mount` moves for a Board change made outside the engine keeps the focus (the page
  scrolls to it, as for any focus), and a keyboard pick-up stays (it ended in Chrome).
- The Esc that cancels a drag or a keyboard pick-up no longer reaches the page's own Esc
  handlers (a dialog's); any other Esc does.
- The README documents the markup and styling hooks, styling a board, the keyboard and saving
  the order, as 1.0.1's did.
- With `moveElements: false`, a picked-up item a renderer draws anew for a Board change made
  outside the engine (React's commit) keeps the focus, as well as the pick-up.
- With `moveElements: false`, a picked-up item removed from the Board by the app ends the pick-up,
  also where the browser fires no `focusout` for it (WebKit): added back, it takes no focus.
- A press puts an inline `user-select: none` on the pressed item until it ends, then gives back the
  item's own: in Firefox, a press after a drop out of a list that scrolls went to that list when
  the renderer replaced the dropped card (React does).

## 1.0.1 - 2026-11-25
- The Clone is `inert` and hidden from assistive technology.
- A release runs the last move's pending frame before the drop (a quick flick in WebKit).

## 1.0.0 - 2026-11-24
- The first release, from the code before the rewrite (`list-picker-legacy`, tag `v1.0.0`):
  `mount` (the containers drawn from Renderers, kept in step with the Board by id) and
  `createDrag` (pointer and keyboard moves of cards and lists, the Clone and the Placeholder,
  auto-scroll, live announcements), with the `messages`, `onActivate` and `canMove` options.
