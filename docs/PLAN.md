# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L11.5 · After the publish
- **Status:** waiting (L11.4, P4)
- **Goal:** what npm has is checked from npm itself, tagged and written down.
- **Depends on:** L11.4; P4, the owner's publish.
- **In scope:** check-pack gets a mode that installs each package's version from npm instead of
  the packed tarballs (`CHECK_PACK_FROM=npm`), run once GOTCHAS' two minutes of 404 are over; the
  tags `core-v1.0.1`, `vanilla-v1.1.0` and `react-v1.0.0`, each on its version's `gitHead` (`npm
  view <package>@<version> gitHead`, the release commit), pushed (DEC-43); STATE says what npm
  has; ROADMAP's P4 done.
- **Out of scope:** GitHub releases; deprecating anything; the site (M12).
- **Public API:** None.
- **Acceptance criteria:**
  1. `npm view` shows the three versions, each `latest`.
  2. `CHECK_PACK_FROM=npm node scripts/check-pack.ts` passes: from npm, react's install gets
     vanilla 1.1.0 and core 1.0.1, and every README program type-checks.
  3. Each tag points at its version's `gitHead`, the release commit.
- **Files:** 5, about 60 lines: `scripts/check-pack.ts`, STATE, ROADMAP, PLAN, HISTORY.
- **References:** DEC-43 (the tags); REWRITE §4; GOTCHAS "Publishing".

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
- `onActivate` given or removed during a pointer drag restarts React's engine, which ends the drag;
  the release's click may then activate the card, since the new engine never saw the drag (a
  hypothesis from L10.3's review, not shown).
- A card that is itself a control (`<button data-lp-card>`) starts no drag, and a `root` that is
  itself a `[data-lp-list]` would hide itself when its handle drags, or move itself with the
  keyboard (L8.9's and L8.12's reviews; legacy too).
