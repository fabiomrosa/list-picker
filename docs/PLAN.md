# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

## M16 · What M15 left
The defects M15 left in PLAN's "Later" and one more M16's spikes found (a playground card's dialog
under a held Enter), each reproduced first by a spike (the table in #301): Enter on a button handle
and on an input button card, a form-associated element's Clone in a form, a browser test that
could pass with its bug in, and the playground's held Enter; fixed test-first, then released as
vanilla 1.1.6 by the owner's publish (P9).

### L16.6 · After the publish
- **Status:** waiting (P9)
- **Goal:** what npm has is checked, and tagged.
- **Depends on:** L16.5; P9.
- **In scope:** check-pack's npm mode with vanilla 1.1.6; the tag `vanilla-v1.1.6` on its
  `gitHead`; STATE says what npm has; ROADMAP marks P9 done.
- **Out of scope:** nothing else is released.
- **Public API:** None.
- **Acceptance criteria:**
  1. `CHECK_PACK_FROM=npm node scripts/check-pack.ts` passes with vanilla 1.1.6.
  2. `git ls-remote --tags origin` shows the tag on the publish's `gitHead`.
- **Files:** about 5, 50 lines: ROADMAP, PLAN, HISTORY, STATE (GOTCHAS if a trap shows).
- **References:** L15.6 (#299).

## Later
Ideas not planned yet, from list-picker (DEC-30); a milestone's planning picks from here.
- A list handle that is a link: Enter follows it, while its pointer click goes to the list in the
  three browsers (GOTCHAS; M16's plan review, measured in L16.1's).
- A single move emitted without `#emitMoves`' arrays and closures: since legacy's L4.24 they cost
  about 0.05 µs per move, a third of a small board's move (`docs/decisions/0001`); `npm run bench`
  measures the fix.
- Click to select several cards, then click a target list to move them all (from list-picker-js).
- A "keep original order" mode: a card returning to a list goes back to its original position.
- A grab-side state attribute, so the user can tilt the Clone.
- Fractional ranks (LexoRank-like) computed from a move event, as a helper for persistence.
- Virtualised lists for very long boards.
- `addList` and `addCard` generating the id when the value has none, and returning it.
