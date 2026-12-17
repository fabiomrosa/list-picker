# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L9.18 · The drag's trace and record 0002
- **Status:** next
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
