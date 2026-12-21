# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L10.6 · React's README
- **Status:** next
- **Goal:** a React user can build a board from the README alone.
- **Depends on:** L10.5.
- **In scope:** the install, a full `tsx` example (type-checked by `check-pack`), the markup,
  keyboard and announcements pointing to vanilla's README, saving the order (the Board made at
  module level, not in an effect, which StrictMode runs twice), the API (`useBoard`, the getters'
  table, the restart on `onActivate`, a card's local state lost when it moves to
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
