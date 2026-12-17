# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L8.13 · A pointer drop left to the renderer
- **Status:** next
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
- A card holding a checked radio button: its Clone (`cloneNode`) joins the same radio group and
  unchecks the original, which the end doesn't restore (in legacy too; L8.3's review).
- A `move` or `change` listener that calls `destroy()` during a drop ends the drag inside
  `moveCard`, so the card never takes the Placeholder's place: the DOM and the Board disagree (in
  legacy too; L8.6's review).
- A card that is itself a control (`<button data-lp-card>`) starts no drag, and a `root` that is
  itself a `[data-lp-list]` would hide itself when its handle drags, or move itself with the
  keyboard (L8.9's and L8.12's reviews; legacy too).
- Bugs for M9: a Board change from outside ends a keyboard pick-up (the focus is lost); Esc during a
  drag also reaches the page's other Esc handlers; the keyboard's two `setTimeout(…, 0)` outlive
  `destroy()`.
