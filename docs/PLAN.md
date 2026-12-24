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
- **Status:** waiting (DEC-45)
- **Goal:** `@list-picker/angular` exists, and `injectBoard(board)` gives Angular code the Board's
  Snapshot as a signal.
- **Depends on:** DEC-45.
- **In scope:** `packages/angular` as react's (ESM, `sideEffects: false`, `exports`, `files`,
  LICENSE, CHANGELOG, README with the install and `injectBoard`), `version` 0.1.0, core and vanilla
  as dependencies, `@angular/core` `^21.0.0 || ^22.0.0` as a peer; built by `ngc` in partial mode
  from Angular 21.2 (`@angular/compiler-cli` 21 and the TypeScript 6.0 it needs, the package's dev
  dependencies, nested beside the root's 7); `@angular/core` pinned at the root too (the type check,
  check-pack's peers); the root's `workspaces` (after react) and tsconfig `paths`; `injectBoard`
  over `signal` and the Board's `change`, unsubscribed through `DestroyRef`, tested in an injection
  context (`runInInjectionContext`, no TestBed yet); ARCHITECTURE's stack (the package's own
  compiler), CONVENTIONS' layout; GOTCHAS (two TypeScripts).
- **Out of scope:** TestBed and the directives (L13.2); the README's full example (L13.7).
- **Public API:** `injectBoard(board): Signal<Snapshot>` (a new package).
- **Acceptance criteria:**
  1. `injectBoard`'s signal holds the new Snapshot after each Board change, the same object until
     one, and doesn't change for another Board's change.
  2. Once its injector is destroyed, a Board change reaches no listener of it.
  3. From a clean clone, `npm run verify` builds every package, `dist` holding `ngc`'s partial
     declarations; the root's `tsc` (7) type-checks angular's `src`; `check-pack` packs angular.
- **Files:** about 14, 280 lines (the lockfile excluded): `packages/angular/{package.json,
  tsconfig.json, LICENSE, README.md, CHANGELOG.md, src/index.ts, src/inject-board.ts,
  test/inject-board.test.ts}`, the root's `package.json` and `tsconfig.json`, ARCHITECTURE,
  CONVENTIONS, GOTCHAS, PLAN (HISTORY and STATE too: 16 if both count; then GOTCHAS waits for
  L13.2).
- **References:** DEC-45; L10.1 (#212); the M13 spike (its plan pull request).

### L13.2 · TestBed, and the directives that mark the template
- **Status:** waiting (L13.1)
- **Goal:** an Angular template drawn from `injectBoard` carries the engine's markup, tested in
  Angular's TestBed.
- **Depends on:** L13.1.
- **In scope:** Vitest's `projects`: angular's own (its config in `packages/angular`, so it
  resolves the package's TypeScript 6; `@analogjs/vite-plugin-angular` compiling the components,
  a public tool, in place of Angular's private JIT transform; TestBed's setup there only), the
  others unchanged; `[lpList]`, `[lpListHandle]`, `[lpCards]` and `[lpCard]` setting the
  engine's attribute from an id, and `tabindex="0"` on a handle and a card unless the template
  sets one.
- **Out of scope:** the engine (L13.3).
- **Public API:** `ListPickerList`, `ListPickerListHandle`, `ListPickerCards`, `ListPickerCard`.
- **Acceptance criteria:**
  1. A board drawn with `@for … track id` has each attribute, and draws again after a Board
     change.
  2. A card whose template sets `tabindex="-1"` keeps it.
  3. core's, vanilla's and react's tests load no Angular.
- **Files:** about 9, 250 lines: `packages/angular/{vitest.config.ts, test/setup.ts,
  src/marks.ts, src/index.ts, test/marks.test.ts, package.json}`, the root's `vitest.config.ts`,
  PLAN, HISTORY (STATE too).
- **References:** DEC-45; the spike's `test/`.

### L13.3 · `[lpBoard]`: the engine on Angular's markup
- **Status:** waiting (L13.2)
- **Goal:** an Angular board drags and moves with the keyboard, Angular drawing every change.
- **Depends on:** L13.2.
- **In scope:** `[lpBoard]` on the root: `createDrag(host, board, { ...options, moveElements:
  false })` once rendered, outside Angular's zone, destroyed with the view or when `[lpBoard]`'s
  Board changes; `[lpOptions]`, its callbacks read at each call; vanilla's option types
  re-exported; ARCHITECTURE's Angular section.
- **Out of scope:** `onActivate` or `canMove` given or removed later, `messages`, zone.js (L13.4).
- **Public API:** `ListPickerBoard`, `ListPickerOptions`, and `Activation`, `Announcement`,
  `Messages`, `ProposedMove` re-exported.
- **Acceptance criteria:**
  1. A pointer drop across lists and a keyboard step change only the Board; Angular draws the item
     in its new place.
  2. A keyboard pick-up follows Angular's new element: the focus and `data-lp-grabbed` move to it,
     and the next arrow steps it.
  3. A `canMove` given in later options decides the next move, with the same engine.
  4. Another Board in `[lpBoard]` restarts the engine on it; destroying the view during a drag
     leaves no Clone, Placeholder or listener.
- **Files:** about 8, 300 lines: `src/board.ts`, `src/index.ts`, `test/board.test.ts`, the
  CHANGELOG, ARCHITECTURE, PLAN, HISTORY, STATE.
- **References:** DEC-45; L10.2 (#213).

### L13.4 · Activation, messages and zone.js
- **Status:** waiting (L13.3)
- **Goal:** a click or Enter opens a card or a list, the announcements take the app's words, and a
  zone.js app works as a zoneless one.
- **Depends on:** L13.3.
- **In scope:** options that give or remove `onActivate` or `canMove` restart the engine (React's
  rule, L10.3), others don't; `messages`; a zone.js app tested once (`zone.js` a dev dependency):
  a drop redraws it, and the drag's pointer moves run no change detection.
- **Out of scope:** real Chrome (L13.5).
- **Public API:** None.
- **Acceptance criteria:**
  1. `onActivate` given after the first render fires on a click and on Enter; removed, it doesn't.
  2. `messages` replace a pick-up's announcement.
  3. In a zone.js app, a drop redraws the board, and a `pointermove` during the drag runs no
     change detection.
- **Files:** about 7, 230 lines: `src/board.ts`, its tests, angular's `package.json`, the
  CHANGELOG, PLAN, HISTORY, STATE.
- **References:** L10.3 (#214); DEC-41.

### L13.5 · An Angular board in Chrome: the pointer
- **Status:** waiting (L13.4)
- **Goal:** an Angular board compiled ahead of time drags cards and lists in real Chrome.
- **Depends on:** L13.4.
- **In scope:** `e2e/angular.html` and its board component, compiled by `ngc` (full, its tsconfig)
  and bundled by esbuild with Angular's linker (an esbuild plugin over
  `@angular/compiler-cli/linker/babel`, resolved from the package: GOTCHAS), built by Playwright's
  `webServer` as the React page's; the pointer across lists, a list by its handle; CONVENTIONS'
  test row.
- **Out of scope:** the keyboard (L13.6).
- **Public API:** None.
- **Acceptance criteria:**
  1. A card dragged to another list lands there, Angular drawing it; a list moves by its handle.
  2. The page's bundle holds no Angular compiler (ahead of time) and no `mount`.
- **Files:** about 10, 300 lines: `e2e/angular.html`, `e2e/angular-board.ts`,
  `e2e/tsconfig.angular.json`, the esbuild script, `e2e/angular.e2e.ts`, `playwright.config.ts`,
  CONVENTIONS, PLAN, HISTORY, STATE.
- **References:** L10.4 (#215).

### L13.6 · An Angular board in Chrome: the keyboard
- **Status:** waiting (L13.5)
- **Goal:** the Angular page moves by keyboard, abandons with Esc and follows an outside change;
  the suite passes in WebKit and Firefox too.
- **Depends on:** L13.5.
- **In scope:** the keyboard through Angular's redraws, Esc and its refocus, a Board change from
  outside during a pick-up; the browser suite by hand in WebKit and Firefox (`E2E_BROWSER`), their
  failures fixed here or split with the owner.
- **Out of scope:** the release (L13.8).
- **Public API:** None.
- **Acceptance criteria:**
  1. A keyboard pick-up survives the redraws of its steps; Esc puts it back with the focus.
  2. A Board change from outside during a pick-up keeps it.
  3. The Angular tests pass in WebKit and Firefox (recorded in the pull request).
- **Files:** about 6, 220 lines: `e2e/angular.e2e.ts`, the page's component, PLAN, HISTORY,
  STATE.
- **References:** L10.5 (#216); L11.1, L11.2 (#224).

### L13.7 · The README
- **Status:** waiting (L13.6)
- **Goal:** an Angular developer installs the package and builds a board from its README alone.
- **Depends on:** L13.6.
- **In scope:** angular's README as react's: what it is, the install, a board component (template
  and class), the directives and `injectBoard`, the options, saving the order, the keyboard, what
  Angular keeps (a card moved to another list is a new view); `check-pack` type-checks its
  TypeScript against the tarball; its lede for the site.
- **Out of scope:** the site's page (L13.10).
- **Public API:** None.
- **Acceptance criteria:**
  1. The README's component, copied into the Chrome page, works (its test).
  2. check-pack type-checks the README's TypeScript against the packed tarball.
- **Files:** about 6, 220 lines: the README, `scripts/check-pack.ts`, the e2e page, PLAN,
  HISTORY, STATE.
- **References:** L10.6 (#217); SITE §1.3.

### L13.8 · The release
- **Status:** waiting (L13.7)
- **Goal:** `main` holds `@list-picker/angular` 0.1.0, checked and ready for the owner's publish.
- **Depends on:** L13.7; DEC-45.
- **In scope:** the CHANGELOG's entries under `## 0.1.0 - <date>`; the release check, recorded in
  the pull request: `npm run verify`, the browser suite in WebKit and Firefox, check-pack, the
  packed package in two apps the Angular CLI makes (`ng new`, 21 and 22); the owner's check in real
  Safari and Firefox (a script in the pull request); the publish commands (GOTCHAS "Publishing").
- **Out of scope:** the publish (P5, the owner's); the tag (L13.9).
- **Public API:** None (the version).
- **Acceptance criteria:**
  1. `npm pack` gives angular 0.1.0 on core `^1.0.0` and vanilla `^1.1.0`; check-pack passes.
  2. Angular CLI apps on 21 and 22 build and run the packed package.
  3. The owner's check in real Safari and Firefox passes (their answer in the pull request).
- **Files:** about 5, 40 lines: angular's `package.json` and CHANGELOG, PLAN, HISTORY, STATE.
- **References:** CONVENTIONS §7; L11.4 (#227).
- **Review:** owner (a version npm keeps forever; the check in real Safari and Firefox).

### L13.9 · After the publish
- **Status:** waiting (L13.8, P5)
- **Goal:** what npm has is checked, and tagged.
- **Depends on:** L13.8; P5.
- **In scope:** check-pack's npm mode with angular (it pins each package's version: a fourth);
  the tag `angular-v0.1.0` on its `gitHead`; STATE says what npm has; ROADMAP marks P5 done.
- **Out of scope:** the site (L13.10).
- **Public API:** None.
- **Acceptance criteria:**
  1. `CHECK_PACK_FROM=npm node scripts/check-pack.ts` passes with the four packages.
  2. `git ls-remote --tags origin` shows `angular-v0.1.0` on the publish's `gitHead`.
- **Files:** about 5, 40 lines: `scripts/check-pack.ts`, ROADMAP, PLAN, HISTORY, STATE.
- **References:** L11.5 (#228).

### L13.10 · The site: Angular's page and build
- **Status:** waiting (L13.9)
- **Goal:** the site has Angular's package page and Install, and builds Angular components.
- **Depends on:** L13.9.
- **In scope:** `site.config.ts`'s packages and Install (Angular: core and angular); Astro's Vite
  compiling Angular ahead of time (`@analogjs/vite-plugin-angular`, `@angular/build` and Angular as
  the site's pinned dev dependencies; the browser chunk told it's not a server; Angular
  deduplicated); `site/tsconfig.json`'s path; the site's type check kept on the root's TypeScript
  7; a tiny Angular component on a test-only page, kept out of the deploy; GOTCHAS.
- **Out of scope:** the demos (L13.11, L13.12).
- **Public API:** None.
- **Acceptance criteria:**
  1. `/angular/` is the README; the home's Install offers Angular; every structure test passes.
  2. An Angular component draws in the build and on `astro dev`, with no console error; the
     vanilla and React demos' tests still pass on both.
  3. The site's build time, `node_modules` size and CI's gate time, before and after, are in the
     pull request.
- **Files:** about 10, 230 lines (the lockfile excluded): `site.config.ts`, `astro.config.mjs`,
  `site/package.json`, `site/tsconfig.json`, the test page and its test, GOTCHAS, PLAN, HISTORY,
  STATE.
- **References:** SITE §1; the M13 spike's `astro/`.

### L13.11 · The Board demo in Angular
- **Status:** waiting (L13.10)
- **Goal:** the Board demo has an Angular tab, the same board as vanilla's and React's.
- **Depends on:** L13.10.
- **In scope:** `site/src/demos/board/angular/`: the board component with the skins, Doing's limit,
  opening a card or a list, saving through `saving.ts` and the pretend server, the requests shown;
  `board.e2e.ts` runs for Angular too (the `dev` project included).
- **Out of scope:** the Player (L13.12).
- **Public API:** None.
- **Acceptance criteria:**
  1. Every Board demo test passes for Angular, on the build and on `astro dev`.
  2. The demo's code shows its component and the shared files, as the others'.
- **Files:** about 6, 290 lines: `Demo.astro`, `board.ts`, the component, `board.e2e.ts`, PLAN,
  HISTORY (STATE too).
- **References:** L12.8 (#239).

### L13.12 · The Player demo in Angular
- **Status:** waiting (L13.11)
- **Goal:** the Player demo has an Angular tab, and the owner has tested the Angular site.
- **Depends on:** L13.11.
- **In scope:** `site/src/demos/player/angular/`: the playlist, play by a click or Enter, previous
  and next, the swap, the now-playing bar; `player.e2e.ts` runs for Angular too; the owner's local
  test of the Angular pages (SITE §2), from a short script.
- **Out of scope:** the playground stays vanilla.
- **Public API:** None.
- **Acceptance criteria:**
  1. Every Player demo test passes for Angular, on the build and on `astro dev`.
  2. The owner's local test passes (their answer in the pull request).
- **Files:** about 6, 300 lines: `Demo.astro`, `player.ts`, the component, `player.e2e.ts`, PLAN,
  HISTORY (STATE too). React's twin needed `oversized-ok` (L12.11): over 400, it goes to the owner.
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
