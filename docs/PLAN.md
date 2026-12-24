# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

## M13 · The Angular adapter
`@list-picker/angular` (DEC-45): `injectBoard` and directives over core and the engine, the
package, its tests and a test page in Chrome, its release, then the site's Angular pages. Built
from zero: legacy never had it.

### L13.1 · The package and `injectBoard`
- **Status:** next
- **Goal:** `@list-picker/angular` exists, and `injectBoard(board)` gives a component the Board's
  Snapshot as a signal.
- **Depends on:** DEC-45.
- **In scope:** `packages/angular` as react's (ESM, `sideEffects: false`, `exports`, `files`,
  LICENSE, CHANGELOG, README with the install and `injectBoard`), `version` 0.1.0 (unpublished
  until P5), core and vanilla as dependencies, `@angular/core` `^21.0.0 || ^22.0.0` as a peer;
  built by `ngc` in partial mode (`angularCompilerOptions.compilationMode: "partial"`), with
  `@angular/compiler-cli` and the TypeScript it needs (6.0, nested in the package: the root keeps
  7) as its dev dependencies; the root's `workspaces` (after react) and tsconfig `paths`; Vitest
  running Angular's `TestBed` in JIT under happy-dom (a setup file, and a small Vite plugin with
  Angular's own JIT transform, so signal inputs register); `injectBoard` over `signal` and the
  Board's `change`, unsubscribed through `DestroyRef`; CONVENTIONS' layout and test row.
- **Out of scope:** the directives (L13.2); the README's full example (L13.5).
- **Public API:** `injectBoard(board): Signal<Snapshot>` (a new package).
- **Acceptance criteria:**
  1. A component using `injectBoard` draws again after each Board change, with the new Snapshot,
     and not for another Board's change.
  2. Once the component is destroyed, a Board change reaches no listener of it.
  3. From a clean clone, `npm run verify` builds every package, `dist` holding `ngc`'s partial
     declarations; `check-pack` packs angular.
- **Files:** 15, about 300 lines (the lockfile excluded): `packages/angular/{package.json,
  tsconfig.json, LICENSE, README.md, CHANGELOG.md, src/index.ts, src/inject-board.ts,
  test/inject-board.test.ts, test/setup.ts}`, the root's `package.json`, `tsconfig.json` and
  `vitest.config.ts`, CONVENTIONS, PLAN, HISTORY (STATE too: L10.1's 15 files, the limit).
- **References:** DEC-45; L10.1 (#212); the M13 spike (its plan pull request).

### L13.2 · The directives: the engine on Angular's markup
- **Status:** waiting (L13.1)
- **Goal:** an Angular board drags and moves with the keyboard, Angular drawing every change.
- **Depends on:** L13.1.
- **In scope:** the standalone directives `[lpBoard]` (the root: `createDrag(host, board,
  { ...options, moveElements: false })` once rendered, destroyed with it or when its Board
  changes), `[lpList]`, `[lpListHandle]`, `[lpCards]` and `[lpCard]` (each sets the engine's
  attribute from its id; `tabindex="0"` on a handle and a card unless set); `[lpOptions]` on the
  root, its callbacks read at each call (the latest value); vanilla's option types re-exported;
  ARCHITECTURE's Angular section.
- **Out of scope:** `onActivate` or `canMove` given or removed later, `messages` (L13.3); real
  Chrome (L13.4).
- **Public API:** `ListPickerBoard`, `ListPickerList`, `ListPickerListHandle`, `ListPickerCards`,
  `ListPickerCard` (directives), `ListPickerOptions`, and `Activation`, `Announcement`,
  `Messages`, `ProposedMove` re-exported.
- **Acceptance criteria:**
  1. A pointer drop across lists and a keyboard step change only the Board; Angular draws the item
     in its new place.
  2. A keyboard pick-up follows Angular's new element: the focus and `data-lp-grabbed` move to it,
     and the next arrow steps it.
  3. A `canMove` given in later options decides the next move, with the same engine.
  4. Destroying the board during a drag leaves no Clone, Placeholder or listener.
- **Files:** ~9, about 280 lines: `src/directives.ts`, `src/index.ts`, `test/directives.test.ts`,
  the README, the CHANGELOG, ARCHITECTURE, PLAN, HISTORY, STATE.
- **References:** DEC-45; L10.2 (#213).

### L13.3 · Activation and messages
- **Status:** waiting (L13.2)
- **Goal:** a click or Enter opens a card or a list, and the announcements take the app's words.
- **Depends on:** L13.2.
- **In scope:** options that give or remove `onActivate` or `canMove` restart the engine (as
  React's, L10.3: the engine reads them when it starts), others don't; `messages` replace the
  announcements; the engine's events run outside Angular's zone in a zone app and change detection
  still follows the Board (the signal); a zone.js app tested once, zoneless the default.
- **Out of scope:** real Chrome (L13.4).
- **Public API:** None (L13.2's `ListPickerOptions`).
- **Acceptance criteria:**
  1. `onActivate` given after the first render fires on a click and on Enter; removed, it doesn't.
  2. `messages` replace a pick-up's announcement.
  3. In a zone.js app, a drop redraws the board.
- **Files:** ~6, about 200 lines: `src/directives.ts`, its test, the CHANGELOG, PLAN, HISTORY,
  STATE.
- **References:** L10.3 (#214); DEC-41.

### L13.4 · An Angular board in Chrome
- **Status:** waiting (L13.3)
- **Goal:** an Angular board, compiled ahead of time, drags, moves by keyboard and abandons with
  Esc in real Chrome.
- **Depends on:** L13.3.
- **In scope:** `e2e/angular.html` and its board component, compiled by `ngc` (full) and bundled by
  esbuild with Angular's linker (a small esbuild plugin through `@angular/compiler-cli/linker/babel`),
  built by Playwright's `webServer` as the React page's; the pointer across lists and a list by its
  handle; the keyboard, Esc and an outside Board change through Angular's redraws.
- **Out of scope:** WebKit and Firefox (L13.6).
- **Public API:** None.
- **Acceptance criteria:**
  1. A card dragged to another list lands there, Angular drawing it; a list moves by its handle.
  2. A keyboard pick-up survives the redraws of its steps; Esc puts it back with the focus.
  3. A Board change from outside during a pick-up keeps it.
- **Files:** ~8, about 270 lines: `e2e/angular.html`, `e2e/angular-board.ts`, `e2e/angular.e2e.ts`,
  the esbuild script, `playwright.config.ts`, PLAN, HISTORY, STATE.
- **References:** L10.4 (#215), L10.5 (#216).

### L13.5 · The README
- **Status:** waiting (L13.4)
- **Goal:** an Angular developer installs the package and builds a board from its README alone.
- **Depends on:** L13.4.
- **In scope:** angular's README as react's: what it is, the install, a board component (the
  template and its class), the directives and `injectBoard`, the options, saving the order, the
  keyboard, what moves and what Angular keeps (a card moved to another list is a new view);
  `check-pack` type-checks its TypeScript block against the tarball; its lede for the site.
- **Out of scope:** the site's page (L13.8).
- **Public API:** None.
- **Acceptance criteria:**
  1. The README's component, copied into the Chrome page, works (its test).
  2. check-pack type-checks the README's TypeScript against the packed tarball.
- **Files:** ~6, about 220 lines: the README, `scripts/check-pack.ts`, the e2e page, PLAN,
  HISTORY, STATE.
- **References:** L10.6 (#217); SITE §1.3.

### L13.6 · The release
- **Status:** waiting (L13.5)
- **Goal:** `main` holds `@list-picker/angular` 0.1.0, checked and ready for the owner's publish.
- **Depends on:** L13.5; DEC-45.
- **In scope:** the CHANGELOG's entries under `## 0.1.0 - <date>`; the release check, recorded in
  the pull request: `npm run verify`, the browser suite in WebKit and Firefox, check-pack, the
  package in an Angular 21 app once (the peer range's floor); the owner's check in real Safari and
  Firefox (a script in the pull request); the publish commands (GOTCHAS "Publishing": core's build
  first).
- **Out of scope:** the publish (P5, the owner's); the tag (L13.7).
- **Public API:** None (the version).
- **Acceptance criteria:**
  1. `npm pack` gives angular 0.1.0 on core `^1.0.0` and vanilla `^1.1.0`; check-pack passes.
  2. An Angular 21 app builds and runs the packed package.
  3. The owner's check in real Safari and Firefox passes (their answer in the pull request).
- **Files:** about 5, 40 lines: angular's `package.json` and CHANGELOG, PLAN, HISTORY, STATE.
- **References:** CONVENTIONS §7; L11.4 (#227).
- **Review:** owner (a version npm keeps forever; the check in real Safari and Firefox).

### L13.7 · After the publish
- **Status:** waiting (L13.6, P5)
- **Goal:** what npm has is checked, and tagged.
- **Depends on:** L13.6; P5.
- **In scope:** `CHECK_PACK_FROM=npm node scripts/check-pack.ts` with angular; the tag
  `angular-v0.1.0` on its `gitHead`; STATE says what npm has; ROADMAP marks P5 done.
- **Out of scope:** the site (L13.8).
- **Public API:** None.
- **Acceptance criteria:**
  1. check-pack's npm mode passes with the four packages.
  2. `git ls-remote --tags origin` shows `angular-v0.1.0` on the publish's `gitHead`.
- **Files:** about 5, 40 lines: `scripts/check-pack.ts`, ROADMAP, PLAN, HISTORY, STATE.
- **References:** L11.5 (#228).

### L13.8 · The site: Angular's page and build
- **Status:** waiting (L13.7)
- **Goal:** the site has Angular's package page, its Install, and builds Angular components.
- **Depends on:** L13.7.
- **In scope:** `site.config.ts`'s packages and Install (Angular: core and angular); the site's
  build compiling Angular ahead of time (`@analogjs/vite-plugin-angular` in Astro's Vite plugins,
  with `@angular/build`, Angular and TypeScript 6.0 as the site's pinned dev dependencies; the
  browser chunk told it's not a server; Angular deduplicated); a check that a tiny Angular
  component draws on a page in both `astro dev` and the build; GOTCHAS.
- **Out of scope:** the demos (L13.9, L13.10).
- **Public API:** None.
- **Acceptance criteria:**
  1. `/angular/` is the README; the home's Install offers Angular; every structure test passes on
     it (links, widths, axe).
  2. An Angular component draws in the build and in `astro dev`, with no console error.
- **Files:** ~9, about 200 lines (the lockfile excluded): `site.config.ts`, `astro.config.mjs`,
  `site/package.json`, a tsconfig for Angular, the check, GOTCHAS, PLAN, HISTORY, STATE.
- **References:** SITE §1; the M13 spike.

### L13.9 · The Board demo in Angular
- **Status:** waiting (L13.8)
- **Goal:** the Board demo has an Angular tab, the same board as vanilla's and React's.
- **Depends on:** L13.8.
- **In scope:** `site/src/demos/board/angular/`: the board component with the skins, Doing's limit,
  opening a card or a list, saving through `saving.ts` and the pretend server, the requests shown;
  `board.e2e.ts` runs for Angular too (the `dev` project included).
- **Out of scope:** the Player (L13.10).
- **Public API:** None.
- **Acceptance criteria:**
  1. Every Board demo test passes for Angular, on the build and on `astro dev`.
  2. The demo's code shows its component and the shared files, as the others'.
- **Files:** ~7, about 280 lines: `Demo.astro`, `board.ts`, the component, `board.e2e.ts`, PLAN,
  HISTORY, STATE.
- **References:** L12.8 (#239).

### L13.10 · The Player demo in Angular
- **Status:** waiting (L13.9)
- **Goal:** the Player demo has an Angular tab, and the owner has tested the Angular site.
- **Depends on:** L13.9.
- **In scope:** `site/src/demos/player/angular/`: the playlist, play by a click or Enter, previous
  and next, the swap, the now-playing bar; `player.e2e.ts` runs for Angular too; the owner's local
  test of the Angular pages (SITE §2), from a short script.
- **Out of scope:** the playground stays vanilla.
- **Public API:** None.
- **Acceptance criteria:**
  1. Every Player demo test passes for Angular, on the build and on `astro dev`.
  2. The owner's local test passes (their answer in the pull request).
- **Files:** ~6, about 300 lines: `Demo.astro`, `player.ts`, the component, `player.e2e.ts`, PLAN,
  HISTORY (STATE too).
- **References:** L12.11 (#242); SITE §2.
- **Review:** owner (the site's checkpoint: the Angular pages before they go live).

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
