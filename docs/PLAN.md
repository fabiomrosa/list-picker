# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

## M15 · Forms and control cards
The defects PLAN's "Later" kept from M14 and one more M15's spikes found (keys held down on a card),
each reproduced first by a spike (the table in M15's plan pull request): the Clone and the
Placeholder in a form, and the keys on a card that is itself a control, fixed test-first in the
engine, then released as vanilla 1.1.5 with angular 1.0.0 by the owner's publish (P8).

### L15.1 · The Clone's named controls leave the form
- **Status:** next
- **Goal:** a form around the board reads a dragged card's named controls once during a drag.
- **Depends on:** M14.
- **In scope:** `drag.ts`'s `start()`: the Clone itself and each of its `[name]` descendants lose
  their `name` (L14.1's loop cleared only the descendant radio buttons), which also keeps a card
  that is itself a radio button out of its group, and a `<details name open>` copy open. A unit
  test in `drag.test.ts` (happy-dom builds FormData with the Clone's controls) and a browser test
  in `e2e/drag.e2e.ts` (happy-dom models neither radio nor `<details name>` groups), seen red in
  Chrome, WebKit and Firefox; vanilla's CHANGELOG (Unreleased, Fixed) and README (the Clone
  loses every `name` too, so a `[name=…]` rule doesn't style it); GOTCHAS (happy-dom's groups).
- **Out of scope:** a form-associated custom element whose value is a FormData (Later: the spec
  appends its entries whatever its `name`); the Clone's nameless controls in `form.elements`.
- **Public API:** None.
- **Acceptance criteria:**
  1. In a form around the board, `new FormData(form)` during a pointer drag equals the one before
     it: input, textarea, select, checkbox and file (Chrome; WebKit and Firefox by hand).
  2. A card that is itself a named radio button (unsupported, L14.3) keeps its check after a drag;
     its Clone has no `name`.
  3. A card's `<details name open>` shows open in its Clone.
- **Files:** about 9, 120 lines: `drag.ts`, `drag.test.ts`, `e2e/drag.e2e.ts`, vanilla's
  CHANGELOG and README, GOTCHAS, PLAN, HISTORY, STATE.
- **References:** L14.1 (#278); the spike's diff in M15's plan pull request.

### L15.2 · The Placeholder is no control
- **Status:** waiting (L15.1)
- **Goal:** a button or input card's Placeholder can't be reached, announced or submitted.
- **Depends on:** L15.1.
- **In scope:** `drag.ts`'s `start()`: the Placeholder is `inert` and `aria-hidden="true"`, and a
  `<button>` or `<input>` one is `type="button"` (`inert` alone still leaves it the form's
  default button: `:default`, and Enter in a text field submits with it). A unit test and a
  browser test with the `?cards=button` page in a form, seen red in Chrome, WebKit and Firefox;
  vanilla's CHANGELOG and README (the `data-lp-placeholder` row says `inert` and `aria-hidden`, as
  the Clone's does).
- **Out of scope:** the Placeholder's tag and size (it keeps the card's tag, for the author's
  rules).
- **Public API:** None.
- **Acceptance criteria:**
  1. During a pointer drag of a button card, the Placeholder is not a button to `getByRole`, takes
     no focus and doesn't match `:default` (Chrome; WebKit and Firefox by hand).
  2. In a form around the board, Enter in a text field during the drag doesn't submit with the
     Placeholder as the submitter.
  3. The drop still lands where the Placeholder was: `elementFromPoint` now finds the container
     under an inert Placeholder, which the drop target resolves the same way. The existing drop
     tests guard it; it is not seen red.
- **Files:** about 8, 100 lines: `drag.ts`, `drag.test.ts`, `e2e/drag.e2e.ts`, vanilla's
  CHANGELOG and README, PLAN, HISTORY, STATE.
- **References:** L14.3's review (#280); the spike's diff in M15's plan pull request.

### L15.3 · Keys held down on a card
- **Status:** waiting (L15.2)
- **Goal:** Enter or Space held on a card does one thing, and Enter on a picked-up card nothing.
- **Depends on:** L15.2.
- **In scope:** `keyboard.ts`: a repeated Space or Enter on a card or a list's handle is
  `preventDefault`ed, with or without `onActivate` (the controls inside a card keep their keys),
  and so is Enter on the picked-up item. A unit test in `activate.test.ts` and browser tests in
  `e2e/drag.e2e.ts`, seen red in Chrome, WebKit and Firefox; vanilla's CHANGELOG.
- **Out of scope:** Enter on a link or button card that isn't picked up (L15.4).
- **Public API:** None.
- **Acceptance criteria:**
  1. Enter held on a button card activates it once, and in a form submits at most once; on a link
     card, at most one click reaches `window` not `defaultPrevented` (a held Enter follows the same
     hash, and `hashchange` fires once). The same for a button list handle (Chrome; WebKit and
     Firefox by hand).
  2. Enter on a picked-up button or link card activates nothing, submits nothing and follows
     nothing.
  3. Space held on a button card picks it up and activates nothing; on a plain card it doesn't
     scroll the page (Chrome).
- **Files:** about 7, 100 lines: `keyboard.ts`, `activate.test.ts`, `e2e/drag.e2e.ts`, vanilla's
  CHANGELOG, PLAN, HISTORY, STATE.
- **References:** found by M15's spikes; the spike's diff in M15's plan pull request.

### L15.4 · Enter on a link or button card does what a click does
- **Status:** waiting (L15.3)
- **Goal:** Enter on a card or handle that is itself a link or a button follows it or submits, as
  a click does.
- **Depends on:** L15.3 (without it, a held Enter would follow or submit at each repeat).
- **In scope:** `keyboard.ts`: Enter on a card or handle that is itself `a[href]` or a `button`
  leaves the key to the browser, whose click (`detail` 0) reaches `drag.ts`'s `onClick` and
  activates once. A unit test and a browser test (a link card, a submit button card in a form),
  seen red in Chrome, WebKit and Firefox; vanilla's CHANGELOG; the README's Enter row, which
  already says "as a click does". This is direction (a), the plan's recommendation; the owner
  chooses in M15's plan pull request. With (b), a click does what Enter does instead (`drag.ts`'s
  `onClick` prevents its default when `onActivate` ran, and the README's `onActivate` paragraph
  says so): the entry is rewritten, and patch or minor is asked again.
- **Out of scope:** a click on such a card keeps its default (Cmd or Ctrl+click opens a tab).
- **Public API:** None.
- **Acceptance criteria:**
  1. On a link card, Enter activates once and follows the link, as a click does (Chrome; WebKit
     and Firefox by hand).
  2. On a submit button card in a form, Enter activates once and submits, as a click does; so does
     a button list handle.
  3. Enter held on a link or submit button card follows or submits once (with L15.3).
- **Files:** about 8, 90 lines: `keyboard.ts`, `activate.test.ts`, `e2e/drag.e2e.ts`, vanilla's
  README and CHANGELOG, PLAN, HISTORY, STATE.
- **References:** L14.3's review (#280); the spike's diff in M15's plan pull request.

### L15.5 · The release: vanilla 1.1.5, angular 1.0.0
- **Status:** waiting (L15.4)
- **Goal:** `main` holds vanilla 1.1.5 and angular 1.0.0, checked and ready for the owner's publish
  (P8).
- **Depends on:** L15.4.
- **In scope:** the versions, angular's vanilla range `^1.1.5` (its 1.0.0 comes with the fixes),
  the changelogs dated (angular's 1.0.0: the API of 0.1.x, now stable, CONVENTIONS §7); the
  release check: the gate, the browser suite in WebKit and Firefox, the tarballs, each version
  free on npm; L13.8's Angular CLI apps (Angular 21.2 and 22.3, the peer range's ends) and a React
  page on the packed packages with a form around the board, a button card and a link card, each
  seen red on the published versions; the publish
  commands' dry run from a fresh clone, in zsh (CONVENTIONS §7); the owner's check in real Safari
  and Firefox; the publish commands in the pull request (vanilla, then angular).
- **Out of scope:** react, whose `^1.1.4` takes 1.1.5 (no change of its own); core, whose
  Unreleased line is a README change only (#246).
- **Public API:** None.
- **Acceptance criteria:**
  1. The gate and the browser suite in WebKit and Firefox pass; each tarball holds its version.
  2. The owner's check passes (their answer in the pull request).
- **Files:** about 8, 110 lines: two `package.json`s and CHANGELOGs, the lockfile, STATE, PLAN,
  HISTORY.
- **References:** L14.8 (#285).
- **Review:** owner (versions npm keeps forever, angular's first major, and the check in real
  Safari and Firefox).

### L15.6 · After the publish
- **Status:** waiting (L15.5, P8)
- **Goal:** what npm has is checked, and tagged.
- **Depends on:** L15.5; P8.
- **In scope:** check-pack's npm mode with the two versions; the tags `vanilla-v1.1.5` and
  `angular-v1.0.0` on their `gitHead`; STATE says what npm has; ROADMAP marks P8 done.
- **Out of scope:** nothing else is released.
- **Public API:** None.
- **Acceptance criteria:**
  1. `CHECK_PACK_FROM=npm node scripts/check-pack.ts` passes with the two versions.
  2. `git ls-remote --tags origin` shows the two tags on the publish's `gitHead`.
- **Files:** about 5, 90 lines: ROADMAP, PLAN, HISTORY, STATE (GOTCHAS if a trap shows).
- **References:** L14.9 (#287).

## Later
Ideas not planned yet, from list-picker (DEC-30); a milestone's planning picks from here.
- A form-associated custom element in a card whose value is a FormData: its Clone's copy adds its
  entries to a form around the board during a drag, whatever its `name` (M15's spike); only
  `disabled` would keep it out, which changes the Clone's look.
- A single move emitted without `#emitMoves`' arrays and closures: since legacy's L4.24 they cost
  about 0.05 µs per move, a third of a small board's move (`docs/decisions/0001`); `npm run bench`
  measures the fix.
- Click to select several cards, then click a target list to move them all (from list-picker-js).
- A "keep original order" mode: a card returning to a list goes back to its original position.
- A grab-side state attribute, so the user can tilt the Clone.
- Fractional ranks (LexoRank-like) computed from a move event, as a helper for persistence.
- Virtualised lists for very long boards.
- `addList` and `addCard` generating the id when the value has none, and returning it.
