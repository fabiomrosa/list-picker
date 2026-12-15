# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L7.14 · core's package
- **Status:** next
- **Goal:** `@list-picker/core` is ready to publish again.
- **Depends on:** L7.13.
- **In scope:**
  - `package.json` at version 1.0.0 with CONVENTIONS §7's fields (`repository`, `homepage`,
    `sideEffects`, `publishConfig`, `prepublishOnly`); M11 sets the next version.
  - Its `LICENSE` and README, the README's examples checked by `scripts/check-pack.ts`, wired into
    `npm run verify`.
- **Out of scope:** the publish (M11).
- **Public API:** none.
- **Acceptance criteria:** 1. The packed package passes `check-pack.ts`; nothing is published.
- **Files:** ~7: core's `package.json`, README, LICENSE, the root `package.json`; PLAN, HISTORY,
  STATE.
- **References:** `list-picker-legacy` L4.5, L4.7 and L4.22 (#49, #51, #84), core's part;
  CONVENTIONS §7.

## Later
Ideas not planned yet, from list-picker (DEC-30); a milestone's planning picks from here.
- A single move emitted without `#emitMoves`' arrays and closures: since legacy's L4.24 they cost
  about 0.05 µs per move, a third of a small board's move (`docs/decisions/0001`); `npm run bench`
  measures the fix.
- When a package first imports another by name (M8): `vitest.config.ts`'s aliases and the root
  tsconfig's `paths` to each package's `src`, with `paths: {}` in each package's tsconfig
  (CONVENTIONS §2, GOTCHAS), left out of L7.3 while nothing imports by name.
- Click to select several cards, then click a target list to move them all (from list-picker-js).
- A "keep original order" mode: a card returning to a list goes back to its original position.
- A grab-side state attribute, so the user can tilt the Clone.
- Fractional ranks (LexoRank-like) computed from a move event, as a helper for persistence.
- Virtualised lists for very long boards.
- `addList` and `addCard` generating the id when the value has none, and returning it.
- Bugs for M9: a Board change from outside ends a keyboard pick-up (the focus is lost); Esc during a
  drag also reaches the page's other Esc handlers; the keyboard's two `setTimeout(…, 0)` outlive
  `destroy()`.
