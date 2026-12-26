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

### L14.1 · The Clone leaves the card's radio group
- **Status:** next
- **Goal:** a card holding a checked radio button keeps it checked after a drag.
- **Depends on:** M13.
- **In scope:** `drag.ts`'s `start()`: the Clone's radio buttons lose their `name` before it is
  inserted (a checked copy in the same group unchecks the card's own; the end never checked it
  back). A browser test in `e2e/drag.e2e.ts` (happy-dom doesn't model radio groups: checked),
  seen red in Chrome, WebKit and Firefox; vanilla's CHANGELOG (Unreleased, Fixed).
- **Out of scope:** other named controls in a Clone inside a `<form>` ("Later"); a canvas, an
  iframe or a custom element in a Clone.
- **Public API:** None.
- **Acceptance criteria:**
  1. A card with a checked radio button, dragged and dropped, keeps it checked; the Clone showed it
     checked (Chrome; WebKit and Firefox by hand).
- **Files:** about 6, 50 lines: `drag.ts`, `e2e/drag.e2e.ts`, vanilla's CHANGELOG, PLAN, HISTORY,
  STATE.
- **References:** L8.3's review; the spike's diff in #276.

### L14.2 · A destroy() during a drop finishes it
- **Status:** waiting (L14.1)
- **Goal:** a `move` or `change` listener that calls `destroy()` during a pointer drop leaves the
  DOM in the Board's order.
- **Depends on:** L14.1.
- **In scope:** `drag.ts`: `end()` puts the item in the Placeholder's place when a drop is under way
  and the Board holds the item there (`landed`), so a `destroy()` from a listener (inside the
  Board's call) still finishes the drop; the throwing listener's path uses the same. Tests in
  `drag.test.ts`, on its own helpers: a card within and across lists and a list, with `move` and
  `change` listeners, each checking the DOM order and that nothing the engine added is left
  (attributes, inline `display`, listeners); the keyboard, Esc, `moveElements: false` and
  `mount`'s `destroy()`, which already pass, as one test each. GOTCHAS: happy-dom's `EventTarget`
  is not `globalThis.EventTarget` (a listener spy goes on `document`'s prototype). Vanilla's
  CHANGELOG.
- **Out of scope:** a listener that moves the dragged item again during its drop (the Board's
  contract forbids it): the DOM then leaves it where it was picked up, `mount` redrawing it.
- **Public API:** None.
- **Acceptance criteria:**
  1. A pointer drop with a listener calling `destroy()` leaves the DOM in the Board's order, for a
     card within and across lists and for a list, with `move` and with `change`.
  2. Nothing the engine added is left: no Clone, Placeholder, attribute, inline style or listener.
- **Files:** about 7, 260 lines: `drag.ts`, `drag.test.ts`, GOTCHAS, vanilla's CHANGELOG, PLAN,
  HISTORY, STATE.
- **References:** L8.6's review; the spike's diff in #276 (its test file alone was 243 lines).

### L14.3 · A card that is a control, a root that is a list
- **Status:** waiting (L14.2)
- **Goal:** a card that is itself a button or a link drags and activates; a `root` that is itself
  a `[data-lp-list]` never moves.
- **Depends on:** L14.2.
- **In scope:** `drag.ts`'s `pressed()`: a press on a control that is the card itself starts a drag
  (as a handle that is a button already does); only strict descendants of `root` are items, in
  `pressed()` and `keyboard.ts`'s `movable()`. Tests in `drag.test.ts`, `activate.test.ts` and
  `keyboard.test.ts`; a browser test: a `<button>` card dragged, and picked up with Space without
  its click activating it (Chrome; WebKit and Firefox by hand: a button's Space clicks on keyup).
  Vanilla's README (a card or a list's handle may be a button or a link; a `root` that is a list
  doesn't move, its cards do); vanilla's CHANGELOG.
- **Out of scope:** text fields as cards (an `<input>` card now takes a press as a drag: not
  supported, not documented); a link card in Firefox (L14.4).
- **Public API:** None.
- **Acceptance criteria:**
  1. A `<button>` card and an `<a href>` card drag by pointer and activate on a click; Space picks
     a button card up without activating it.
  2. A `root` with `data-lp-list` neither drags nor moves with the keyboard; its cards do; its own
     handle no longer activates as a list.
- **Files:** about 10, 160 lines: `drag.ts`, `keyboard.ts`, three test files, `e2e/drag.e2e.ts`,
  vanilla's README and CHANGELOG, PLAN, HISTORY, STATE.
- **References:** L8.9's and L8.12's reviews; the spike's diff in #276.

### L14.4 · The browser's own drag never takes a press
- **Status:** waiting (L14.3)
- **Goal:** in Firefox, a card that is itself a link, or a press on an image inside a card, drags
  the card.
- **Depends on:** L14.3.
- **In scope:** the engine prevents the browser's `dragstart` while a press of its own is under way:
  a listener on `root`, as its `pointerdown`, `click` and `keydown` ones, removed by `destroy()`.
  Firefox started its own link or image drag instead (found by L14.3's spike, which had no diff
  for it: the lines are a guess; `draggable="false"` was the workaround). A unit test that a
  `dragstart` during a press is prevented and one outside a press isn't: the regression guard, as
  Chrome in CI doesn't go red; a browser test on a link card and a card with an image, seen red in
  Firefox (`E2E_BROWSER=firefox`, by hand); vanilla's CHANGELOG.
- **Out of scope:** a native drag the page wants from inside a card, outside a press of ours (it
  stays the browser's); a link inside a card (a control: no press starts there).
- **Public API:** None.
- **Acceptance criteria:**
  1. In Firefox, a link card, and a press on a card's image, then a move, drag the card.
  2. A `dragstart` outside one of the engine's presses is left alone.
- **Files:** about 7, 90 lines: `drag.ts`, `drag.test.ts`, `e2e/drag.e2e.ts`, vanilla's CHANGELOG,
  PLAN, HISTORY, STATE.
- **References:** L14.3's spike in #276.

### L14.5 · The engine reads onActivate at each use
- **Status:** waiting (L14.4)
- **Goal:** `onActivate` given or removed on the options object after `createDrag` takes effect at
  the next click or Enter.
- **Depends on:** L14.4.
- **In scope:** vanilla reads `options.onActivate` at each click and Enter (Enter prevents its
  default only when there is one), not once at `createDrag`; `DragOptions`' comment says when it
  is read. A test in `activate.test.ts` on a live options object, seen red; vanilla's CHANGELOG.
- **Out of scope:** the adapters (L14.6); the other options (`canMove`, `messages`: already read
  each time).
- **Public API:** None (when `onActivate` is read is documented).
- **Acceptance criteria:**
  1. `onActivate` given after `createDrag` activates at the next click and Enter; removed, Enter's
     default is no longer prevented.
- **Files:** about 6, 60 lines: `drag.ts`, `keyboard.ts`, `activate.test.ts`, vanilla's CHANGELOG,
  PLAN, HISTORY, STATE.
- **References:** L10.3's review; the spike's diff in #276.

### L14.6 · The adapters keep their engine when onActivate comes or goes
- **Status:** waiting (L14.5)
- **Goal:** giving or removing `onActivate` during a pointer drag neither ends the drag nor lets
  the release's click activate the card, in React and Angular.
- **Depends on:** L14.5 (with vanilla 1.1.3, an adapter that no longer restarts would never see an
  `onActivate` given later: they need `^1.1.4`, L14.8).
- **In scope:** `useListPicker` and `[lpBoard]` pass `onActivate` as a getter and no longer restart
  the engine when it appears or goes. Tests: React's `use-list-picker.test.tsx` and Angular's
  `board.test.ts` (a re-render with `onActivate` mid-drag: the Clone stays, the click activates
  nothing), each seen red. GOTCHAS' line on the restart goes; React's and Angular's CHANGELOGs.
- **Out of scope:** the other options (already the latest, called each time).
- **Public API:** None.
- **Acceptance criteria:**
  1. React and Angular: `onActivate` given or removed mid-drag keeps the drag; the release's click
     activates nothing.
- **Files:** about 9, 100 lines: `use-list-picker.ts`, angular's `board.ts`, two test files,
  GOTCHAS, two CHANGELOGs, PLAN, HISTORY, STATE.
- **References:** L10.3's review; the spike's diff in #276.

### L14.7 · Esc held down stays with the engine
- **Status:** waiting (L14.6)
- **Goal:** the repeats of an Esc that cancelled a drag or a pick-up stay with the engine.
- **Depends on:** L14.6.
- **In scope:** `keyboard.ts`: after the engine takes an Esc, the root's keydown listener stops
  Esc's repeats (`event.repeat`) until another key; `drag.ts`: a pointer drag's Esc gives the
  focus back to what held it inside the item at the press (`preventScroll`), so its repeats come to
  the root (Chrome moves the focus to `body` when the item is hidden). Within AGENTS: the Esc
  handler puts back the focus the drag's hiding took, and no listener outlives the drag. Tests:
  `keyboard.test.ts`, `drag.test.ts` (the real focus path) and `e2e/drag.e2e.ts` (Esc held during
  a real drag: Chrome; WebKit and Firefox by hand, checking their held keys repeat), each seen red;
  vanilla's README (the focus after Esc; a page's handler listening in the capture phase still sees
  the repeats; the limit left: a card with no focus inside at the press); GOTCHAS; vanilla's
  CHANGELOG.
- **Out of scope:** the focus after a pointer drop (it stays where the browser put it: only Esc,
  which cancels, puts it back); a page's Esc handler that wants the repeats inside `root` (it gets
  them again after any other key).
- **Public API:** None.
- **Acceptance criteria:**
  1. Esc held during a pointer drag or a keyboard pick-up: no repeat reaches a bubbling Esc handler
     on the page.
  2. After Esc cancels a pointer drag, the focus is back on the card (or the control in it) that
     held it at the press.
- **Files:** about 11, 140 lines: `keyboard.ts`, `drag.ts`, two test files, `e2e/drag.e2e.ts`,
  vanilla's README and CHANGELOG, GOTCHAS, PLAN, HISTORY, STATE.
- **References:** PLAN "Later"; the spike's diff in #276.

### L14.8 · The release: vanilla 1.1.4, react 1.0.1, angular 0.1.1
- **Status:** waiting (L14.7)
- **Goal:** `main` holds the three patches, checked and ready for the owner's publish (P7).
- **Depends on:** L14.7.
- **In scope:** the versions, react's and angular's vanilla range `^1.1.4` (L14.6 needs it), the
  changelogs dated (react's Unreleased README line ships with 1.0.1); the release check: the gate,
  the browser suite in WebKit and Firefox, the tarballs, each version free on npm; the Angular CLI
  apps and the React page on the packed packages with `onActivate` given mid-drag, Esc held and a
  button card, each seen red on the published versions; the publish commands' dry run from a fresh
  clone, in zsh (CONVENTIONS §7); the owner's check in real Safari and Firefox; the publish
  commands in the pull request (vanilla, then react and angular).
- **Out of scope:** core: its Unreleased line is a README change only (#246), kept for its next
  release; angular 1.0.0 (Later, the owner's call).
- **Public API:** None.
- **Acceptance criteria:**
  1. The gate and the browser suite in WebKit and Firefox pass; each tarball holds its version.
  2. The owner's check passes (their answer in the pull request).
- **Files:** about 10, 60 lines: three `package.json`s and CHANGELOGs, the lockfile, ROADMAP,
  STATE, PLAN, HISTORY.
- **References:** L13.14 (#270).
- **Review:** owner (versions npm keeps forever, and the check in real Safari and Firefox).

### L14.9 · After the publish
- **Status:** waiting (L14.8, P7)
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
