# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L7.2 · The product and its decisions
- **Status:** waiting: owner (DEC-30)
- **Goal:** PRODUCT and the product decisions are back, so core's slices have their language and
  rules.
- **Depends on:** DEC-30.
- **Ports:** list-picker's `docs/shared/PRODUCT.md` and its DEC-06 to DEC-18.
- **In scope:**
  - PRODUCT as the owner wrote it, in keel's sections.
  - DEC-31 to DEC-43 under "This project's decisions", each ending "(from list-picker DEC-nn)",
    their references to one another renumbered.
- **Out of scope:** the records 0001 and 0002 (L7.12, M8); any code.
- **Public API:** none.
- **Acceptance criteria:**
  1. PRODUCT's language and invariants are the old ones; a change is listed in the pull request.
  2. No old number (DEC-06 to DEC-18) is cited outside a "(from list-picker DEC-nn)".
- **Files:** ~5: PRODUCT, DECISIONS, PLAN, HISTORY, STATE.
- **Review:** owner (PRODUCT is the owner's).

### L7.3 · Runnable skeleton
- **Status:** waiting (L7.2)
- **Goal:** an empty project that builds, formats, tests and runs, with its gate in CI.
- **Depends on:** L7.2.
- **Ports:** list-picker L0.1 (#1): the npm workspace with `packages/core` empty.
- **In scope:**
  - The build tool and the toolchain at the ARCHITECTURE versions.
  - `.gitignore`: `node_modules/`, `dist/`, `coverage/` and the browser tests' output.
  - The formatter and linter, wired into the gate.
  - One smoke test.
  - Coverage in the gate, failing below the floor of `docs/CONVENTIONS.md` §5 (fill it in: start
    at 80% of lines, or what the skeleton reaches if higher).
  - CI: the `gate` job in `.github/workflows/ci.yml` running `npm run verify`, replacing L7.1's
    stand-in.
  - `README.md`: Tech references, Requirements, Running locally, Config (as far as the skeleton
    goes).
  - The gate as one command (`npm run verify`), the same one CI runs, and its fast part (lint,
    types) in `.agents/gate.json`, which the commit hook runs.
- **Out of scope:** any feature; `site/` joins the workspace in M12.
- **Also:** ARCHITECTURE "Stack" at the current versions, and GOTCHAS' toolchain traps "(from
  list-picker)", once checked against them.
- **Public API:** none.
- **Acceptance criteria:**
  1. `npm run verify` passes from a clean clone.
  2. A badly formatted file fails the gate (seen once).
  3. The smoke test passes, and fails when broken (seen once).
  4. Coverage below the floor fails the gate (seen once).
  5. CI is green on the pull request.
- **Files:** ~12: ARCHITECTURE, GOTCHAS, the build files, the entry point, the smoke test, `ci.yml`,
  `README.md`; then PLAN, HISTORY, STATE and CONVENTIONS.
- **References:** ARCHITECTURE "Stack", GOTCHAS.

### L7.4 · The linked list
- **Status:** waiting (L7.3)
- **Goal:** a doubly linked list with its Index: append, insert before, remove, read in order and by
  id.
- **Depends on:** L7.3.
- **Ports:** list-picker L1.1 to L1.3 (#5 to #7).
- **In scope:**
  - `LinkedList` and `Node`, as core 1.0.0 has them (DEC-31).
- **Public API:** `LinkedList`, `Node` (as in 1.0.0).
- **Acceptance criteria:**
  1. Each operation keeps the order and the Index, tested.
  2. Coverage stays above the floor.
- **Files:** ~5: `packages/core/src/linked-list.ts`, its test, `src/index.ts`; then PLAN, HISTORY
  and STATE.

### L7.5 · The list's invariants against an array model
- **Status:** waiting (L7.4)
- **Goal:** every PRODUCT invariant of a list holds after any sequence of operations.
- **Depends on:** L7.4.
- **Ports:** list-picker L1.4 (#8).
- **In scope:**
  - A fast-check property test of the list against an array model.
- **Public API:** none.
- **Acceptance criteria:**
  1. The property test runs every invariant, and fails when one is broken (seen once).
- **Files:** ~5: the property test, `package.json` (fast-check); then PLAN, HISTORY and STATE.

### L7.6 · Lists and cards on a Board
- **Status:** waiting (L7.5)
- **Goal:** a Board holds lists of cards: added, read and removed by id.
- **Depends on:** L7.5.
- **Ports:** list-picker L1.5 and L1.6 (#9, #10).
- **In scope:**
  - `Board`: `addList`, `addCard`, `removeList`, `removeCard`, `getList`, `getCard`, `listOf`,
    `cards`.
- **Public API:** `Board` (those methods, as in 1.0.0).
- **Acceptance criteria:**
  1. Each method's cases, the errors included, tested.
- **Files:** ~5: `packages/core/src/board.ts`, its test, `src/index.ts`; then PLAN, HISTORY and
  STATE.

### L7.7 · Moving a card
- **Status:** waiting (L7.6)
- **Goal:** a card moves within its list and across lists.
- **Depends on:** L7.6.
- **Ports:** list-picker L1.7 (#11).
- **In scope:**
  - `moveCard(id, toListId, beforeCardId)` and what it returns (DEC-36).
- **Public API:** `Board.moveCard`.
- **Acceptance criteria:**
  1. Moves within and across lists, to the end, and refused moves, tested.
- **Files:** ~4: `board.ts`, its test; then PLAN, HISTORY and STATE.

### L7.8 · Moving a list, and the Board's invariants
- **Status:** waiting (L7.7)
- **Goal:** lists reorder, and every Board invariant holds after any sequence.
- **Depends on:** L7.7.
- **Ports:** list-picker L1.8 (#12).
- **In scope:**
  - `moveList`.
  - The Board's property test against an array model.
- **Public API:** `Board.moveList`.
- **Acceptance criteria:**
  1. Every PRODUCT invariant of the Board in the property test, seen failing once.
- **Files:** ~5: `board.ts`, its tests; then PLAN, HISTORY and STATE.

### L7.9 · Events
- **Status:** waiting (L7.8)
- **Goal:** a Board says what changed: moves and changes, with the move's neighbours.
- **Depends on:** L7.8.
- **Ports:** list-picker L1.9 (#13).
- **In scope:**
  - The emitter, `MoveEvent` and `BoardEvents` (DEC-36).
- **Public API:** `Board`'s events, `MoveEvent`, `BoardEvents`.
- **Acceptance criteria:**
  1. Each operation emits its event once, tested; an unsubscribed listener hears nothing.
- **Files:** ~6: `emitter.ts`, its test, `board.ts`, its test, `src/index.ts`; then PLAN, HISTORY
  and STATE.

### L7.10 · The Snapshot
- **Status:** waiting (L7.9)
- **Goal:** a Board's whole state, read at once, for saving and drawing.
- **Depends on:** L7.9.
- **Ports:** list-picker L1.10 (#14).
- **In scope:**
  - `snapshot()` and `Snapshot`.
- **Public API:** `Board.snapshot`, `Snapshot`.
- **Acceptance criteria:**
  1. The Snapshot matches the Board after any sequence (in the property test).
- **Files:** ~5: `board.ts`, its tests, `src/index.ts`; then PLAN, HISTORY and STATE.

### L7.11 · The rest of core's v1 API
- **Status:** waiting (L7.10)
- **Goal:** values change, a card names its neighbours, two cards swap.
- **Depends on:** L7.10.
- **Ports:** list-picker L4.8, L4.23 and L4.24 (#53, #81, #82), core's part.
- **In scope:**
  - `updateList`, `updateCard`, `neighbours`, `swapCards`, and their events.
- **Public API:** those four methods (as in 1.0.0).
- **Acceptance criteria:**
  1. Each method's cases tested; the property test covers swaps.
- **Files:** ~5: `board.ts`, its tests; then PLAN, HISTORY and STATE.

### L7.12 · The benchmark against arrays
- **Status:** waiting (L7.11)
- **Goal:** the lab's question answered again, with numbers from this code.
- **Depends on:** L7.11.
- **Ports:** list-picker L1.11 (#15) and its record 0001.
- **In scope:**
  - `bench/`: the Board against an array board, on the same moves.
  - The record 0001, with the new numbers.
- **Public API:** none.
- **Acceptance criteria:**
  1. `npm run bench` prints both, and the array board passes the same tests.
- **Files:** ~8: `bench/`, the record, its README, `package.json`; then PLAN, HISTORY and STATE.

### L7.13 · core's package
- **Status:** waiting (L7.12)
- **Goal:** `@list-picker/core` is ready to publish again, at the version after 1.0.0.
- **Depends on:** L7.12.
- **Ports:** list-picker L4.5, L4.7 and L4.22 (#49, #51, #84), core's part.
- **In scope:**
  - `package.json`: name, version 1.0.0, description, keywords, `exports`, `files` with
    `CHANGELOG.md`.
  - The README from the old one, its examples checked by `scripts/check-pack.ts`.
  - `CHANGELOG.md`: `## Unreleased`, the rewrite; 1.0.0 named as the published one.
- **Public API:** none.
- **Acceptance criteria:**
  1. The packed package passes `check-pack.ts`.
  2. Nothing is published (M11).
- **Files:** ~6: core's `package.json`, README, CHANGELOG, the gate's scripts; then PLAN, HISTORY
  and STATE.

## Later
Ideas not planned yet, from list-picker (DEC-30); a milestone's planning picks from here.
- Click to select several cards, then click a target list to move them all (from list-picker-js).
- A "keep original order" mode: a card returning to a list goes back to its original position.
- A grab-side state attribute, so the user can tilt the Clone.
- Fractional ranks (LexoRank-like) computed from a move event, as a helper for persistence.
- Virtualised lists for very long boards.
- `addList` and `addCard` generating the id when the value has none, and returning it.
- Bugs for M9: a Board change from outside ends a keyboard pick-up (the focus is lost); Esc during
  a drag also reaches the page's other Esc handlers; the keyboard's two `setTimeout(…, 0)` outlive
  `destroy()`.
