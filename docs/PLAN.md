# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L11.1 · Firefox in the browser suite
- **Status:** next
- **Goal:** the browser suite runs by hand in Firefox too (`E2E_BROWSER=firefox`), and every test
  but the React drag-back (L11.2) passes in Chrome, WebKit and Firefox.
- **Depends on:** L10.6.
- **In scope:**
  - `E2E_BROWSER=firefox` in Playwright's config, beside WebKit's (Playwright's own Firefox build,
    `npx playwright install firefox`);
  - the Placeholder's width test, which fails in Firefox on its precondition (the list's scroll
    bar takes no room: 200 against 200), diagnosed (`diagnosing-bugs`). The likely cause is
    outside the library (Firefox ignores `::-webkit-scrollbar`, and `ui.useOverlayScrollbars: 0`
    didn't help), so it is skipped in Firefox with its reason, rather than weakened for every
    browser;
  - CONVENTIONS: the layout line, the test table, and R-30's line naming Firefox too; GOTCHAS:
    what Firefox does differently; the root README's browsers.
- **Out of scope:** the React drag-back (L11.2); Firefox or WebKit in CI (Chrome only, ROADMAP
  M11); the check in real Safari and Firefox (L11.4).
- **Public API:** None.
- **Acceptance criteria:**
  1. `E2E_BROWSER=firefox npm run e2e` passes three runs in a row, the React drag-back marked
     `test.fixme` in Firefox until L11.2; WebKit's passes, and Chrome's in `npm run verify`.
  2. A test skipped in Firefox says why, and still runs in Chrome and WebKit.
- **Files:** about 8, 80 lines: `playwright.config.ts`, `e2e/drag.e2e.ts`, `e2e/react.e2e.ts`,
  CONVENTIONS, GOTCHAS, README, PLAN, HISTORY, STATE (9 at most).
- **References:** CONVENTIONS §5 (R-30); GOTCHAS' scroll-bar facts; ROADMAP M11.

### L11.2 · The React drag-back in Firefox
- **Status:** waiting (L11.1)
- **Goal:** on the React page in Firefox, a card dropped into an empty list drags back, as in
  Chrome and WebKit.
- **Depends on:** L11.1.
- **In scope:** the failure diagnosed (`diagnosing-bugs`: the first drop lands, the second drag
  doesn't, every run) and fixed where the fault is: the engine, the hook, the page or the test; a
  unit test at the right seam if the fault is in a package, with its CHANGELOG line; the fix run
  in Chrome, WebKit and Firefox before the review (R-30); GOTCHAS if Firefox behaves differently.
- **Out of scope:** other Firefox differences (none fails after L11.1).
- **Public API:** None.
- **Acceptance criteria:**
  1. The React drag-back passes in Firefox three runs in a row, its `test.fixme` gone, and fails
     without the fix (seen red).
  2. The whole suite passes in Chrome, WebKit and Firefox.
- **Files:** about 7, 120 lines: the faulty file, its unit test, its package's CHANGELOG,
  `e2e/react.e2e.ts`, GOTCHAS, PLAN, HISTORY, STATE (if the fault is the test's, 5). A fix over
  about 150 lines stops the slice for the owner (a split).
- **References:** GOTCHAS' focus and pointer facts; L10.5's engine fixes.

### L11.3 · The changelogs and READMEs, for npm's users
- **Status:** waiting (L11.2)
- **Goal:** what npm will show, each package's README and changelog, is written for someone who
  installs it or upgrades from npm's version.
- **Depends on:** L11.2 (its fix goes in).
- **In scope:**
  - each `## Unreleased`: the slice-by-slice lines replaced by entries grouped Added, Changed and
    Fixed (Keep a Changelog), against what npm has:
    - core, against 1.0.0: one line, the code rewritten with 1.0.0's API and behaviour (the
      published types differ only in doc comments). It is published only so npm ships the
      rewritten code;
    - vanilla, against 1.0.1: `moveElements` added, and what users see changed or fixed (DEC-30's
      bugs: a Board change from outside, Esc reaching the page, timers outliving `destroy()`; a
      keyboard pick-up surviving a redraw), checked against 1.0.1's tarball and README;
    - react: its first release, what it gives;
  - the READMEs: vanilla's and react's lose "Being rewritten from zero"; vanilla's gets back 1.0.1's
    API, Announcements and License sections; react's gets a License section; the root README says
    what is on npm, not "being redone".
- **Out of scope:** the version headings and dates (L11.4).
- **Public API:** None.
- **Acceptance criteria:**
  1. Every difference between vanilla's packed types and 1.0.1's tarball has a changelog line, and
     every behaviour 1.0.1's README describes that the rewrite changes; no line names something a
     user can't see (core's one line excepted).
  2. No README says it is unfinished; vanilla's has what 1.0.1's had (API, Announcements, License),
     and check-pack still type-checks every README program.
- **Files:** 10, about 250 lines: the three CHANGELOGs, vanilla's, react's and the root READMEs,
  core's README if it says the same, PLAN, HISTORY, STATE.
- **References:** CONVENTIONS §7; REWRITE §4; DEC-30; the tarballs of `@list-picker/core@1.0.0`
  and `@list-picker/vanilla@1.0.1`.

### L11.4 · The release
- **Status:** waiting (L11.3)
- **Goal:** `main` holds core 1.0.1, vanilla 1.1.0 and react 1.0.0, checked and ready for the
  owner's publish.
- **Depends on:** L11.3.
- **In scope:**
  - the versions, then react's vanilla range `^1.1.0` (1.0.1 lacks `moveElements`); vanilla's and
    react's core range stays `^1.0.0` (core's types are 1.0.0's); the lockfile, its
    `@list-picker/*` still links to `packages/`;
  - each changelog's entries moved under `## <version> - <date>`, an empty `## Unreleased` kept
    above (`check-changelog.py`);
  - the release check, recorded in the pull request: `npm run verify`; the browser suite in WebKit
    and Firefox; `npm run bench` three times against record 0001, on its machine and Node (R-09,
    whose line leaves RETRO); check-pack on the three tarballs; the hook tests on React 18.3 once,
    in a copy, as L10.3 did;
  - the owner's check in real Safari and Firefox: a script in the pull request (not committed, as
    each level's test script) that builds, bundles and serves both test pages, with what to try;
  - the publish commands in the pull request: `git switch main && git pull`, a check that `HEAD`
    is the release commit, then core, vanilla and react (GOTCHAS, "Publishing").
- **Out of scope:** the publish (P4, the owner's); the tags (L11.5).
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
