# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L7.2 · The product and its decisions
- **Status:** waiting (DEC-30)
- **Goal:** PRODUCT, the product decisions and AGENTS' library rules are back, for core's slices.
- **Depends on:** DEC-30.
- **In scope:**
  - PRODUCT as the owner wrote it, in keel's sections.
  - DEC-31 to DEC-43 under "This project's decisions", each ending "(from `list-picker-legacy`
    DEC-nn)", their references renumbered.
  - AGENTS: the project's paragraph and the library's non-negotiables (DEC-31 to DEC-33).
- **Out of scope:** the records 0001 (L7.13) and 0002 (M9); any code.
- **Public API:** none.
- **Acceptance criteria:**
  1. PRODUCT's language and invariants are the old ones; a change is listed in the pull request.
  2. No old number (DEC-06 to DEC-18) is cited outside a "(from `list-picker-legacy` DEC-nn)".
- **Files:** ~6: PRODUCT, DECISIONS, AGENTS; PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy`'s PRODUCT, DECISIONS and AGENTS; DEC-30.
- **Review:** owner (PRODUCT is the owner's).

### L7.3 · Runnable skeleton
- **Status:** waiting (L7.2)
- **Goal:** an empty workspace that builds, formats, tests and runs, with its gate in CI.
- **Depends on:** L7.2.
- **In scope:**
  - The npm workspace with `packages/core` empty, at ARCHITECTURE's versions (its Stack and Modules
    filled), and `.gitignore` (`node_modules/`, `dist/`, `coverage/`, the browser tests' output).
  - Biome, strict TypeScript, Vitest with coverage failing below CONVENTIONS §5's floor (80% of
    lines), one smoke test.
  - `npm run verify` as the gate, in CI's `gate` job (replacing L7.1's stand-in) and its fast part
    in `.agents/gate.json`.
  - core's `CHANGELOG.md`: `## Unreleased`, then `## 1.0.0 - 2026-11-24` (published from the old
    code); every later core slice adds its line (`check-changelog.py`).
  - GOTCHAS' toolchain traps "(from `list-picker-legacy`)", once checked; README's Requirements and
    Running.
- **Out of scope:** any feature; `site/` joins the workspace in M12.
- **Public API:** none.
- **Acceptance criteria:**
  1. `npm run verify` passes from a clean clone.
  2. A badly formatted file, a broken smoke test and coverage below the floor each fail the gate
     (seen once).
  3. CI is green.
- **Files:** ~12: the build files, the smoke test, `ci.yml`, `gate.json`, ARCHITECTURE, GOTCHAS,
  README, core's CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L0.1 (#1); CONVENTIONS §1 to §7.

### L7.4 · The linked list
- **Status:** waiting (L7.3)
- **Goal:** a doubly linked list with its Index: append, insert before, remove, read in order and by
  id.
- **Depends on:** L7.3.
- **In scope:** `LinkedList` and `Node`, as core 1.0.0 has them (DEC-31).
- **Out of scope:** `replace` (L7.11).
- **Public API:** `LinkedList`, `Node`.
- **Acceptance criteria:** 1. Each operation keeps the order and the Index, tested.
- **Files:** ~6: `linked-list.ts`, its test, `index.ts`, core's CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L1.1 to L1.3 (#5 to #7); DEC-31.

### L7.5 · The list's invariants against an array model
- **Status:** waiting (L7.4)
- **Goal:** every PRODUCT invariant of a list holds after any sequence of operations.
- **Depends on:** L7.4.
- **In scope:** a fast-check property test of the list against an array model.
- **Out of scope:** the Board's (L7.8).
- **Public API:** none.
- **Acceptance criteria:** 1. Every invariant is checked, and the test fails when one is broken
  (seen once).
- **Files:** ~5: the property test, core's `package.json`; PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L1.4 (#8); PRODUCT's invariants.

### L7.6 · Lists and cards on a Board
- **Status:** waiting (L7.5)
- **Goal:** a Board holds lists of cards, added, read and removed by id.
- **Depends on:** L7.5.
- **In scope:** `Board` with `addList`, `addCard`, `removeList`, `removeCard`, `getList`, `getCard`,
  `listOf`, `cards`.
- **Out of scope:** moves (L7.7, L7.8), events (L7.9).
- **Public API:** `Board` (those methods, as in 1.0.0).
- **Acceptance criteria:** 1. Each method's cases, the errors included, tested.
- **Files:** ~6: `board.ts`, its test, `index.ts`, core's CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L1.5 and L1.6 (#9, #10); DEC-31.

### L7.7 · Moving a card
- **Status:** waiting (L7.6)
- **Goal:** a card moves within its list and across lists.
- **Depends on:** L7.6.
- **In scope:** `moveCard(id, toListId, beforeCardId)` and what it returns.
- **Out of scope:** its event (L7.9).
- **Public API:** `Board.moveCard`.
- **Acceptance criteria:** 1. Moves within and across lists, to the end, and refused moves, tested.
- **Files:** ~5: `board.ts`, its test, core's CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L1.7 (#11).

### L7.8 · Moving a list, and the Board's invariants
- **Status:** waiting (L7.7)
- **Goal:** lists reorder, and every Board invariant holds after any sequence.
- **Depends on:** L7.7.
- **In scope:** `moveList`; the Board's property test against an array model.
- **Out of scope:** its event (L7.9).
- **Public API:** `Board.moveList`.
- **Acceptance criteria:** 1. Every PRODUCT invariant of the Board is in the property test, seen
  failing once.
- **Files:** ~6: `board.ts`, its tests, core's CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L1.8 (#12); PRODUCT's invariants.

### L7.9 · Events
- **Status:** waiting (L7.8)
- **Goal:** a Board says what changed: moves name their neighbours.
- **Depends on:** L7.8.
- **In scope:** the emitter, `Board.on`, `MoveEvent` and `BoardEvents`.
- **Out of scope:** the Snapshot (L7.10).
- **Public API:** `Board.on`, `MoveEvent`, `BoardEvents`.
- **Acceptance criteria:** 1. Each operation emits its event once, tested; an unsubscribed listener
  hears nothing.
- **Files:** ~7: `emitter.ts`, its test, `board.ts`, its test, `index.ts`, core's CHANGELOG, PLAN,
  HISTORY, STATE.
- **References:** `list-picker-legacy` L1.9 (#13); DEC-36.

### L7.10 · The Snapshot
- **Status:** waiting (L7.9)
- **Goal:** a Board's whole state, read at once, for saving and drawing.
- **Depends on:** L7.9.
- **In scope:** `snapshot()` and `Snapshot`.
- **Out of scope:** persistence helpers (PLAN's Later).
- **Public API:** `Board.snapshot`, `Snapshot`.
- **Acceptance criteria:** 1. The Snapshot matches the Board after any sequence (in the property
  test).
- **Files:** ~6: `board.ts`, its tests, `index.ts`, core's CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L1.10 (#14).

### L7.11 · Changing a value
- **Status:** waiting (L7.10)
- **Goal:** a list's or a card's value changes in place, keeping its position.
- **Depends on:** L7.10.
- **In scope:** `updateList`, `updateCard`, `LinkedList.replace`, and their change event.
- **Out of scope:** neighbours and swaps (L7.12).
- **Public API:** `Board.updateList`, `Board.updateCard`, `LinkedList.replace`.
- **Acceptance criteria:** 1. Each method's cases tested, an unknown id refused.
- **Files:** ~6: `board.ts`, `linked-list.ts`, their tests, core's CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.8 (#53), core's part; DEC-42.

### L7.12 · Neighbours and swaps
- **Status:** waiting (L7.11)
- **Goal:** a card names its neighbours, and two cards swap.
- **Depends on:** L7.11.
- **In scope:** `neighbours` and `swapCards`, and the swap's events.
- **Out of scope:** the engine's use of them (M9).
- **Public API:** `Board.neighbours`, `Board.swapCards`.
- **Acceptance criteria:** 1. Each method's cases tested; the property test covers swaps.
- **Files:** ~5: `board.ts`, its tests, core's CHANGELOG, PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L4.23 and L4.24 (#81, #82), core's part.

### L7.13 · The benchmark against arrays
- **Status:** waiting (L7.12)
- **Goal:** the lab's question answered again, with numbers from this code.
- **Depends on:** L7.12.
- **In scope:**
  - `bench/`: the Board against an array board on the same moves, `npm run bench`.
  - The record 0001 and README's "The lab's question", with the new numbers.
- **Out of scope:** the drag's trace and the record 0002 (M9).
- **Public API:** none.
- **Acceptance criteria:** 1. `npm run bench` prints both; the array board passes the same tests.
- **Files:** ~8: `bench/`, the record, README, the root `package.json`; PLAN, HISTORY, STATE.
- **References:** `list-picker-legacy` L1.11 (#15) and L4.6 (#50).

### L7.14 · core's package
- **Status:** waiting (L7.13)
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
- Click to select several cards, then click a target list to move them all (from list-picker-js).
- A "keep original order" mode: a card returning to a list goes back to its original position.
- A grab-side state attribute, so the user can tilt the Clone.
- Fractional ranks (LexoRank-like) computed from a move event, as a helper for persistence.
- Virtualised lists for very long boards.
- `addList` and `addCard` generating the id when the value has none, and returning it.
- Bugs for M9: a Board change from outside ends a keyboard pick-up (the focus is lost); Esc during a
  drag also reaches the page's other Esc handlers; the keyboard's two `setTimeout(…, 0)` outlive
  `destroy()`.
