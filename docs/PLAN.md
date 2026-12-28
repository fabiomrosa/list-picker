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

### L16.1 · Enter on a button handle or an input button card does what a click does
- **Status:** next
- **Goal:** Enter on a list handle that is a button clicks nothing, as its pointer click; Enter on
  a card that is an `<input>` button submits or resets, as its click.
- **Depends on:** M15.
- **In scope:** `keyboard.ts`: one selector for the buttons the browser clicks on Enter (`button`,
  and `input` of type `submit`, `reset`, `image` and `button`). A card that matches it, or is
  `a[href]`, leaves Enter to the browser's click, as L15.4's link and button cards do. A handle
  that matches it is `preventDefault`ed, with or without `onActivate`: its pointer click goes to
  the list (the pointer capture, in the three browsers), so Enter no longer submits or fires the
  author's click listener on it (the owner's choice in #301, a patch). Unit tests in
  `activate.test.ts`; browser tests in `e2e/drag.e2e.ts` (`board.html` modes `?cards=input-<type>`
  and `?activate=false`), seen red in Chrome, WebKit and Firefox; vanilla's CHANGELOG; GOTCHAS
  (Firefox, too, sends a captured pointer's click to the capturing element). The README's Enter
  row waits for L16.5.
- **Out of scope:** a handle that is a link (Later: its pointer click in Firefox is unmeasured);
  sending a pointer's click to the handle (working around the capture); radio and checkbox cards,
  which do nothing on Enter natively.
- **Public API:** None.
- **Acceptance criteria:**
  1. Without `onActivate`, Enter on a submit button handle in a form submits nothing, and no click
     reaches the handle, as with its pointer click (Chrome; WebKit and Firefox by hand).
  2. On a card that is an `<input type=submit>`, `image` or `reset` in a form, Enter activates once
     and submits or resets once, as a click does; held down, too (L15.3's guard).
  3. A guard, not seen red by this slice: Space on such a card picks it up and clicks nothing (red
     with the pick-up's `preventDefault` taken out, on a copy).
- **Files:** about 8, 130 lines: `keyboard.ts`, `activate.test.ts`, `e2e/drag.e2e.ts`,
  `e2e/board.html`, vanilla's CHANGELOG, GOTCHAS, PLAN, HISTORY, STATE.
- **References:** L15.4 (#297) and its review; the spike's diff in #301.

### L16.2 · The Clone's form-associated copies have no form
- **Status:** waiting (L16.1)
- **Goal:** during a drag, a form around the board reads a form-associated custom element's
  entries once, a FormData value included.
- **Depends on:** L16.1.
- **In scope:** `drag.ts`'s `start()`: each control the Clone copies (L15.1's `control()`) also
  gets `form=""`, which names no form, so it has no form owner (a copied `form="<id>"` too), and
  leaves `form.elements` and the form's validation. The Placeholder of a card that is itself a
  form-associated element is a new instance of it, inside the form: seen red first (an element
  whose constructor sets a FormData value), it gets `form=""` too. A unit test in `drag.test.ts`
  (the attribute: happy-dom has no `attachInternals`) and a browser test in `e2e/drag.e2e.ts`,
  seen red in Chrome, WebKit and Firefox; vanilla's CHANGELOG; GOTCHAS (a FormData value is
  appended whatever the `name`; happy-dom has no `attachInternals`). The owner's choice in #301,
  over `disabled` (`:disabled` would match the copies) and a wrapping `<form>` (it breaks child
  selectors). The README's Clone row and rule 2 wait for L16.5.
- **Out of scope:** L15.1's `name` stripping stays: a radio outside any form and `<details name>`
  still need it.
- **Public API:** None.
- **Acceptance criteria:**
  1. In a form around the board, `new FormData(form)` during a pointer drag of a card holding a
     form-associated element whose value is a FormData equals the one before it (Chrome; WebKit
     and Firefox by hand); so does it for a card that is itself one, if its Placeholder went red.
  2. A guard: the Clone looks the same, no `:disabled` match, no change to its position or styles.
- **Files:** about 8, 110 lines: `drag.ts`, `drag.test.ts`, `e2e/drag.e2e.ts`, vanilla's
  CHANGELOG, GOTCHAS, PLAN, HISTORY, STATE.
- **References:** L15.1 (#294); the spike's diff in #301.

### L16.3 · Space's scroll test catches its bug
- **Status:** waiting (L16.2)
- **Goal:** the browser test "moves a focused card with the keyboard: it keeps the focus, and Space
  scrolls nothing" fails whenever Space's default action runs, whatever the timing.
- **Depends on:** L16.2.
- **In scope:** `e2e/drag.e2e.ts`: a `keydown` listener on `window`, added before the pick-up,
  collects each Space that reaches it not `defaultPrevented` (none may, the pick-up's or the
  drop's), and the scroll is read after 500 ms, as L15.3's held-Space test does. Seen red with the
  drop's `preventDefault` taken out on a copy, in Chrome, WebKit and Firefox. GOTCHAS' line on
  Space's scroll: Chrome and Firefox scroll the focused card's own scrolling list (here To do),
  not only the page, and WebKit scrolls nothing there.
- **Out of scope:** the engine (no defect: the test only).
- **Public API:** None.
- **Acceptance criteria:**
  1. With the drop's `preventDefault` taken out, the test fails in each of the three browsers, 10
     runs out of 10; with it in, it passes 10 out of 10.
- **Files:** about 5, 40 lines: `e2e/drag.e2e.ts`, GOTCHAS, PLAN, HISTORY, STATE.
- **References:** L15.3's review (#296); the spike's diff in #301.

### L16.4 · The playground under a held Enter
- **Status:** waiting (L16.3)
- **Goal:** Enter held on a playground list's name opens its editor, which stays open; held on a
  card, its dialog, which stays open.
- **Depends on:** L16.3.
- **In scope:** `site/src/scripts/playground.ts`: the name's editor finishes on an Enter that is
  not a repeat, and the card's dialog `preventDefault`s a repeated Enter (its repeats submitted
  the `method="dialog"` form through "Save", found by M16's spikes). Two site tests in
  `site/e2e/playground.e2e.ts`, seen red in Chrome, WebKit and Firefox (the site's config runs
  Chrome; the others with a config kept out of the repository). The site is live from `main`:
  the merge waits for the owner's local test, which comes just before L16.5's check.
- **Out of scope:** the Board and Player demos: their `onActivate` moves no focus, so the engine's
  repeat guard covers them (the spikes found no other Enter handler in `site/src`).
- **Public API:** None.
- **Acceptance criteria:**
  1. Enter held on a list's name opens its editor, which stays open until Enter, Esc or a blur.
  2. Enter held on a card opens its dialog, which stays open until "Save", "Cancel" or Esc.
- **Files:** about 5, 60 lines: `playground.ts`, `playground.e2e.ts`, PLAN, HISTORY, STATE.
- **References:** L15.3's review (#296); the spike's diff in #301.
- **Review:** owner (the live site: their local test of the playground).

### L16.5 · The release: vanilla 1.1.6
- **Status:** waiting (L16.4)
- **Goal:** `main` holds vanilla 1.1.6, checked and ready for the owner's publish (P9).
- **Depends on:** L16.4.
- **In scope:** the version and its dated changelog; vanilla's README (the Enter row: a button
  handle's Enter clicks nothing, as its pointer click; the Clone's row and rule 2: its controls
  have no form), held back from L16.1 and L16.2 because the site renders it from `main` (SITE.md
  §2); the release check: the gate, the browser suite in WebKit and Firefox, the tarball, the
  version free on npm; L13.8's Angular CLI apps (Angular 21.2 and 22.3) and a React page on the
  packed vanilla, with a form around the board, a submit button handle without `onActivate`, an
  `<input type=submit>` card and a card holding a form-associated element, each seen red on npm's
  1.1.5; the publish command's dry run from a fresh clone, in zsh (CONVENTIONS §7); the owner's
  check in real Safari and Firefox; the publish commands in the pull request.
- **Out of scope:** react and angular, whose `^1.1.4` and `^1.1.5` take 1.1.6 (no change of their
  own); core, whose Unreleased line is a README change only (#246).
- **Public API:** None.
- **Acceptance criteria:**
  1. The gate and the browser suite in WebKit and Firefox pass; the tarball holds 1.1.6 and the
     README's new lines.
  2. The owner's check passes (their answer in the pull request).
- **Files:** about 8, 120 lines: vanilla's `package.json`, CHANGELOG and README, the lockfile,
  STATE, PLAN, HISTORY.
- **References:** L15.5 (#298).
- **Review:** owner (a version npm keeps forever, and the check in real Safari and Firefox).

### L16.6 · After the publish
- **Status:** waiting (L16.5, P9)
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
- A list handle that is a link: Enter follows it, while its pointer click goes to the list in Chrome
  and WebKit (GOTCHAS), unmeasured in Firefox (M16's plan review).
- A single move emitted without `#emitMoves`' arrays and closures: since legacy's L4.24 they cost
  about 0.05 µs per move, a third of a small board's move (`docs/decisions/0001`); `npm run bench`
  measures the fix.
- Click to select several cards, then click a target list to move them all (from list-picker-js).
- A "keep original order" mode: a card returning to a list goes back to its original position.
- A grab-side state attribute, so the user can tilt the Clone.
- Fractional ranks (LexoRank-like) computed from a move event, as a helper for persistence.
- Virtualised lists for very long boards.
- `addList` and `addCard` generating the id when the value has none, and returning it.
