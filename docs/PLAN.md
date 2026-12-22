# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L11.1 · Firefox, and the browser suite in three engines
- **Status:** next
- **Goal:** the browser suite runs by hand in Firefox too (`E2E_BROWSER=firefox`), and passes in
  Chrome, WebKit and Firefox.
- **Depends on:** L10.6.
- **In scope:** `E2E_BROWSER=firefox` in Playwright's config, beside WebKit's (Playwright's own
  Firefox build, `npx playwright install firefox`); the two tests that fail in Firefox today, each
  diagnosed (`diagnosing-bugs`) and fixed where the fault is (the engine, the page or the test).
  - On the React page, a card dropped into an empty list doesn't drag back (every run);
  - the Placeholder's width test finds no scroll bar that takes room (Firefox ignores
    `::-webkit-scrollbar`, and macOS draws overlay scroll bars);
  - an engine fix run in WebKit too before the review (R-30);
  - GOTCHAS for what Firefox does differently; CONVENTIONS' layout line and test table.
- **Out of scope:** Firefox or WebKit in CI (this plan's decision 2); the check in real Safari and
  Firefox (L11.3). A fix that needs more than about 100 lines stops the slice for the owner (a
  split).
- **Public API:** None. A fix that changes what users see gets its line in vanilla's CHANGELOG.
- **Acceptance criteria:**
  1. `E2E_BROWSER=firefox npm run e2e` passes three runs in a row; so do WebKit's, and Chrome's in
     `npm run verify`.
  2. Each fix's test fails in Firefox without the fix (seen red), and still passes in Chrome and
     WebKit.
  3. A test that can't hold in Firefox for a reason outside the library (no scroll bar that takes
     room) is skipped there, with its reason, rather than weakened for every browser.
- **Files:** about 11, 150 lines: `playwright.config.ts`, `e2e/drag.e2e.ts`, `e2e/react.e2e.ts`
  (or the page); if the fault is the engine's, its file, its unit test and vanilla's CHANGELOG;
  GOTCHAS, CONVENTIONS, PLAN, HISTORY, STATE.
- **References:** CONVENTIONS §5 (R-30); GOTCHAS' browser facts; ROADMAP M11.

### L11.2 · The changelogs, for npm's users
- **Status:** waiting (L11.1)
- **Goal:** each package's `## Unreleased` tells someone upgrading from npm's version what changed
  for them.
- **Depends on:** L11.1 (its fixes go in).
- **In scope:** the slice-by-slice lines replaced by entries grouped Added, Changed and Fixed (Keep
  a Changelog), each against what npm has:
  - core, against 1.0.0: rewritten with 1.0.0's API and behaviour (the published types, compared
    in this plan, differ only in doc comments);
  - vanilla, against 1.0.1: `moveElements` added, and what users see changed or fixed (DEC-30's
    bugs: a Board change from outside, Esc reaching the page, timers outliving `destroy()`; a
    keyboard pick-up surviving a redraw), checked against 1.0.1's tarball and README;
  - react: its first release, what it gives.
- **Out of scope:** the version headings and dates (L11.3).
- **Public API:** None.
- **Acceptance criteria:**
  1. Every difference between a package's packed types and npm's tarball has a line; no line
     names something a user can't see.
  2. Every behaviour 1.0.1's README describes that the rewrite changes has a line.
- **Files:** 6, about 200 lines: the three CHANGELOGs, PLAN, HISTORY, STATE.
- **References:** CONVENTIONS §7; REWRITE §4; DEC-30; the tarballs of `@list-picker/core@1.0.0`
  and `@list-picker/vanilla@1.0.1`.

### L11.3 · The release
- **Status:** waiting (L11.2)
- **Goal:** `main` holds core 1.0.1, vanilla 1.1.0 and react 1.0.0, checked and ready for the
  owner's publish.
- **Depends on:** L11.2; the owner's answer on the versions (this plan's decision 1).
- **In scope:**
  - the versions, react's vanilla range `^1.1.0` (1.0.1 lacks `moveElements`), the lockfile;
  - each `## Unreleased` moved under `## <version> - <date>`;
  - the release check, recorded in the pull request: `npm run verify`, the browser suite in WebKit
    and Firefox, `npm run bench` against record 0001 (R-09, whose line leaves RETRO), check-pack
    on the three tarballs;
  - the owner's check in real Safari and Firefox: a script that serves both test pages, and a
    short list of what to try;
  - the publish commands in the pull request, in order: core, vanilla, react (GOTCHAS,
    "Publishing").
- **Out of scope:** the publish (P4, the owner's); the tags (L11.4).
- **Public API:** None (the versions).
- **Acceptance criteria:**
  1. `npm pack` gives core 1.0.1, vanilla 1.1.0 and react 1.0.0; react's tarball depends on
     vanilla `^1.1.0`; check-pack passes on the three.
  2. The bench's medians are within record 0001's spread, or the pull request says which moved and
     why (R-09).
  3. The owner's check in real Safari and Firefox passes (their answer in the pull request).
- **Files:** about 10, 60 lines (the lockfile excluded): the three `package.json` and CHANGELOGs,
  RETRO, PLAN, HISTORY, STATE.
- **References:** CONVENTIONS §7; DEC-43; `docs/decisions/0001`; GOTCHAS "Publishing".
- **Review:** owner (versions npm keeps forever; the check in real Safari and Firefox).

### L11.4 · After the publish
- **Status:** waiting: owner (P4, the publish)
- **Goal:** what npm has is checked from npm itself, tagged and written down.
- **Depends on:** L11.3; P4.
- **In scope:** the three installed from npm in a clean temporary folder, their README programs
  type-checked against them as check-pack does; the tags `core-v1.0.1`, `vanilla-v1.1.0` and
  `react-v1.0.0` on the release commit, pushed (DEC-43); STATE says what npm has; ROADMAP's P4
  done.
- **Out of scope:** GitHub releases; deprecating anything; the site (M12).
- **Public API:** None.
- **Acceptance criteria:**
  1. `npm view` shows the three versions, each `latest`.
  2. A clean project that installs `@list-picker/react` gets vanilla 1.1.0 and core 1.0.1, and the
     README programs type-check.
  3. The three tags point at the release commit.
- **Files:** 4, about 20 lines: STATE, ROADMAP, PLAN, HISTORY.
- **References:** DEC-43 (the tags); REWRITE §4.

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
