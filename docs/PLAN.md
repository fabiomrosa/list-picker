# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

## Later
Ideas not planned yet, from list-picker (DEC-30); a milestone's planning picks from here.
- In a `<form>`, a Clone's named controls join the form's elements while it is shown, so a
  `FormData` taken during a drag holds them twice (not shown red; L14.1's spike).
- Cards that are themselves controls (L14.3's review, not shown red): a link card activates and
  navigates on a click but only activates on Enter; the Placeholder copies the card's tag, so a
  `<button>` card's is an empty focusable button during a drag; an `<input>` card (unsupported)
  gets an `<input>` Placeholder, and a radio card's Clone keeps its `name` (L14.1 clears only the
  Clone's descendants).
- `@list-picker/angular` 1.0.0 once the site's demos (L13.11, L13.12), its first app, have used
  the API unchanged: the owner's call (CONVENTIONS §7; their choice of 0.1.0 for P5, 2026-12-25).
- A single move emitted without `#emitMoves`' arrays and closures: since legacy's L4.24 they cost
  about 0.05 µs per move, a third of a small board's move (`docs/decisions/0001`); `npm run bench`
  measures the fix.
- Click to select several cards, then click a target list to move them all (from list-picker-js).
- A "keep original order" mode: a card returning to a list goes back to its original position.
- A grab-side state attribute, so the user can tilt the Clone.
- Fractional ranks (LexoRank-like) computed from a move event, as a helper for persistence.
- Virtualised lists for very long boards.
- `addList` and `addCard` generating the id when the value has none, and returning it.
