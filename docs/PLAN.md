# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

## M14 · Robustness
The defects PLAN's "Later" listed, each reproduced first by a spike (#276's body), and one more the
spikes found (Firefox's own drag): the engine's pointer drag, its keyboard and the adapters'
options, fixed test-first, then released as patches (vanilla 1.1.4, react 1.0.1, angular 0.1.1) by
the owner's publish (P7).

### L14.9 · After the publish
- **Status:** waiting (P7)
- **Goal:** what npm has is checked, and tagged.
- **Depends on:** L14.8; P7.
- **In scope:** check-pack's npm mode with the three versions; the tags `vanilla-v1.1.4`,
  `react-v1.0.1` and `angular-v0.1.1` on their `gitHead`; STATE says what npm has; ROADMAP marks P7
  done.
- **Out of scope:** nothing else is released.
- **Public API:** None.
- **Acceptance criteria:**
  1. `CHECK_PACK_FROM=npm node scripts/check-pack.ts` passes with the three versions.
  2. `git ls-remote --tags origin` shows the three tags on the publish's `gitHead`.
- **Files:** about 5, 40 lines: ROADMAP, PLAN, HISTORY, STATE (GOTCHAS if a trap shows).
- **References:** L13.15 (#271).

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
