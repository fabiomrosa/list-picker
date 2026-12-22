# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L12.1 · The site in the workspace and the gate
- **Status:** next
- **Goal:** `site/` builds the three package pages from their READMEs, and the gate lints,
  type-checks and tests it, in CI.
- **Depends on:** M11 (the packages on npm: the pages show npm's versions).
- **In scope:**
  - `site` joins the root workspaces, last (CONVENTIONS §2; R-29: `npm ci` and the gate in a clean
    clone); `site.config.ts` filled (the line, the repository, the packages core, vanilla and
    react, `install` Vanilla and React);
  - Biome on `site/` (`biome.json` drops `!site`, with CONVENTIONS §2's override for `.astro`
    files); a type check of the site in `verify` (`astro check` or `tsc -p site`, the slice
    picks the one that runs in CI);
  - `verify` runs `npm run e2e -w site` after the browser tests, without building the site twice;
  - the site's Playwright on the installed Chrome, as the root's (`channel: "chrome"`): CI
    downloads no Playwright browser. The file is keel's: the change gets an `upstream (keel)`
    line in RETRO, so keel's template takes it (the owner's decision at the plan);
  - ARCHITECTURE's and STATE's "outside the workspace" lines.
- **Out of scope:** the look (L12.2), the home's content (L12.3 to L12.5), the demos, the deploy
  (L12.16: until then the live site stays the old one).
- **Public API:** None.
- **Acceptance criteria:**
  1. `npm run build` builds the packages, then the site: a page per package, its version npm's.
  2. `npm run verify` lints and type-checks the site and runs its tests (links, 320–1400px, the
     header, the skip link, the theme), green locally and in CI; a type error in a site file fails
     it (seen red).
- **Files:** about 11, 60 lines (the lockfile excluded): `package.json`, `biome.json`,
  `site/package.json`, `site/src/site.config.ts`, `site/playwright.config.ts`, ARCHITECTURE,
  RETRO, STATE, PLAN, HISTORY, `docs/plan/plan.json`.
- **References:** `docs/SITE.md`; CONVENTIONS §2, §8; REWRITE §6; GOTCHAS (the site imports each
  package from its `src`).

### L12.2 · The look
- **Status:** waiting (L12.1)
- **Goal:** the site has the old site's look: its colours light and dark, its type, its logo and
  favicons.
- **Depends on:** L12.1.
- **In scope:** the tokens, fonts and code colours of the old site as left in
  `list-picker-legacy`'s `wip/site-adjustments` working tree (`site/style.css`), in place of the
  template's neutral ones (`site/src/styles/site.css`); the logo in the header and the favicons
  (`site/public/`).
- **Out of scope:** the boards' skins (L12.3, L12.4); a new design (SITE §4's brief: skipped, the
  owner's decision at the plan); any structure SITE §1 doesn't have.
- **Public API:** None.
- **Acceptance criteria:**
  1. The header, the footer and a package page take the old site's colours, type and logo, at 1280
     and 375px, light and dark (screenshots of both sites in the pull request).
  2. The structure tests stay green; text and focus keep AA contrast in both themes.
- **Files:** about 8, 150 lines: `site.css`, `Page.astro`, three images in `site/public/`, STATE,
  PLAN, HISTORY.
- **References:** SITE §1, §4; legacy `site/style.css`, `site/public/`.

### L12.3 · The home's board, in one skin
- **Status:** waiting (L12.2)
- **Goal:** the hero runs the library: a small board drawn by `mount`, in the old site's Cards skin.
- **Depends on:** L12.2.
- **In scope:** the hero's words (legacy's "The lists' behaviour." and its lede); the board,
  rewritten on today's API from legacy's `home.ts`; the Cards skin (legacy's `home.css`), cards
  styled by a class, not `[data-lp-card]`, which the Clone loses (#219); visible focus and reduced
  motion; a site test.
- **Out of scope:** the other skins and the chooser (L12.4); the idea (L12.5).
- **Public API:** None.
- **Acceptance criteria:**
  1. On the home, a card drags to another list and moves with the keyboard, and the Clone keeps
     the skin's look.
  2. Its focus is visible at AA; with reduced motion, nothing animates.
- **Files:** about 7, 260 lines: `index.astro`, the hero's script, the skins' CSS, a site test,
  STATE, PLAN, HISTORY.
- **References:** SITE §1.3, §2 (accessible); legacy `site/home.ts`, `site/home.css` (1–92, the
  Cards skin); #219.

### L12.4 · The other skins and the chooser
- **Status:** waiting (L12.3)
- **Goal:** the hero's board shows that the look is the user's: the same board in the Terminal and
  Pop skins too, chosen in a segmented control.
- **Depends on:** L12.3.
- **In scope:** legacy's Terminal and Pop skins; the skin chooser; each skin's contrast and focus
  at AA; a site test.
- **Out of scope:** the idea (L12.5).
- **Public API:** None.
- **Acceptance criteria:**
  1. Each skin restyles the same board; a drag in each keeps the skin on the Clone.
  2. The chooser works with the keyboard; each skin passes AA for text and focus.
- **Files:** about 5, 240 lines: the skins' CSS, `index.astro`, the hero's script, a site test,
  PLAN, HISTORY.
- **References:** SITE §1.3 ("the site shows that the look belongs to the user"); legacy
  `site/home.css`, `site/board.html` (the chooser).

### L12.5 · The idea and the about page
- **Status:** waiting (L12.4)
- **Goal:** the home explains the library in three cards, and the about page tells the lab's
  question and its answer.
- **Depends on:** L12.4.
- **In scope:** the three cards (Headless, Every input, Linked lists) with legacy's pictures, in
  CSS; `src/pages/about.md` (`layout: ../layouts/Prose.astro`, a title and a lede), from legacy's
  `about.html`, with today's numbers (record 0001, the root README); the header and footer link
  it, and "Read more about it" follows the cards.
- **Out of scope:** the root README's own section (it stays).
- **Public API:** None.
- **Acceptance criteria:**
  1. The home shows the three cards with their pictures, and "Read more about it" after them; the
     header and the footer link the about page.
  2. The about page's numbers are record 0001's.
- **Files:** about 6, 160 lines: `index.astro`, `site.css`, `about.md`, STATE, PLAN, HISTORY.
- **References:** SITE §1.3, §1.7; `docs/decisions/0001`; legacy `site/index.html`,
  `site/about.html`.
- **Review:** the owner's local test of the look, the home and the about page (checkpoint 1).

### L12.6 · The Board demo, vanilla
- **Status:** waiting (L12.5)
- **Goal:** the demos page shows the Board drawn by `mount`, in the skins, with its options at work.
- **Depends on:** L12.5.
- **In scope:** `src/demos/board/vanilla/` (`Demo.astro` and its script), from legacy's `board.ts`
  on today's API: two Renderers, a list that holds 3 cards (`canMove`), a card or list opened by a
  click or Enter (`onActivate`), the skin chooser; `site.config.ts`'s `demos.board`; a site test.
- **Out of scope:** the server (L12.7).
- **Public API:** None.
- **Acceptance criteria:**
  1. `/demos/board/vanilla/` drags and steps cards and lists; a fourth card is refused by "Doing".
  2. Its code under it is its files (the template's test).
- **Files:** about 7, 230 lines: `Demo.astro`, `board.ts`, the skins' CSS shared with the home,
  `site.config.ts`, a site test, PLAN, HISTORY (STATE too).
- **References:** SITE §1.5; legacy `site/board.ts`, `site/board.html`.

### L12.7 · The Board demo saves
- **Status:** waiting (L12.6)
- **Goal:** the Board demo shows the round trip of saving: loaded from a pretend server, each move
  saved, a failed save put back.
- **Depends on:** L12.6.
- **In scope:**
  - `saving.ts` and `fake-server.ts` from legacy's, on the README's "Saving the order", in
    `src/demos/board/` (shared by both frameworks), with the requests panel and the server's
    "fail the next save"; a site test;
  - the template's reader shows a demo's shared files (`src/demos/<demo>/*.ts`) under each of its
    frameworks (`site/src/demos.ts`, keel's file: an `upstream (keel)` line in RETRO, the owner's
    decision at the plan).
- **Out of scope:** React's (L12.8).
- **Public API:** None.
- **Acceptance criteria:**
  1. A drop shows its request in the panel; with a failure armed, the board goes back to the
     server's order and says so.
  2. The demo's code shows `board.ts`, `saving.ts` and `fake-server.ts`.
- **Files:** about 9, 330 lines: `saving.ts`, `fake-server.ts`, `demos.ts`, `Demo.astro`,
  `board.ts`, a site test, RETRO, PLAN, HISTORY.
- **References:** SITE §1.5; vanilla's README "Saving the order"; legacy `site/saving.ts`,
  `site/fake-server.ts`, `site/home.css` (311–365, the panel).

### L12.8 · The Board demo, React
- **Status:** waiting (L12.7)
- **Goal:** the same Board demo in React, from `useBoard` and `useListPicker`, saving the same way.
- **Depends on:** L12.7.
- **In scope:** `src/demos/board/react/` from legacy's `react-demo.tsx`, on the shared
  `saving.ts` and `fake-server.ts`; React in the site (`@astrojs/react`, or a client script Astro
  bundles: the slice picks); a site test with no page error or React warning.
- **Out of scope:** the Player (L12.9 to L12.11).
- **Public API:** None.
- **Acceptance criteria:**
  1. `/demos/board/react/` does what the vanilla one does, with no page error or React warning.
  2. The switcher goes between the two frameworks of the Board demo.
- **Files:** about 8, 260 lines: `Demo.astro`, `board.tsx`, `astro.config.mjs`,
  `site/package.json`, a site test, PLAN, HISTORY (STATE too).
- **References:** SITE §1.5; react's README; legacy `site/react-demo.tsx`.

### L12.9 · The Player demo, vanilla: the playlist
- **Status:** waiting (L12.8)
- **Goal:** a playlist, one list drawn by `mount`, whose tracks move by drag and keyboard and play
  by a click or Enter.
- **Depends on:** L12.8.
- **In scope:** `src/demos/player/vanilla/` from legacy's `player.ts` (its first half): the
  playlist, the pretend play (ten times faster, no sound), `onActivate`; the playlist's part of
  legacy's `player.css`, with visible focus; `site.config.ts`'s `demos.player`; a site test.
- **Out of scope:** previous and next, the swap, the now-playing bar (L12.10).
- **Public API:** None.
- **Acceptance criteria:**
  1. A track moves by drag and by keyboard; a click or Enter plays it.
- **Files:** about 7, 270 lines: `Demo.astro`, `player.ts`, the player's CSS, `site.config.ts`, a
  site test, PLAN, HISTORY (STATE too).
- **References:** SITE §1.5; legacy `site/player.ts`, `site/player.css`, `site/player.html`.

### L12.10 · The Player demo, vanilla: next, previous and the swap
- **Status:** waiting (L12.9)
- **Goal:** the player's previous and next follow the playlist's current order, and two ticked
  tracks swap.
- **Depends on:** L12.9.
- **In scope:** previous and next from `board.neighbours`; ticking two tracks swaps them
  (`board.swapCards`); the rest of legacy's `player.css` (the now-playing bar, the equaliser,
  still under reduced motion); a site test.
- **Out of scope:** React's (L12.11).
- **Public API:** None.
- **Acceptance criteria:**
  1. After a move, next plays the track now below; two ticked tracks swap places.
  2. With reduced motion, the equaliser stands still.
- **Files:** about 5, 260 lines: `player.ts`, the player's CSS, `Demo.astro`, a site test, PLAN,
  HISTORY.
- **References:** legacy `site/player.ts`, `site/player.css` (283, reduced motion).

### L12.11 · The Player demo, React
- **Status:** waiting (L12.10)
- **Goal:** the same player in React.
- **Depends on:** L12.10.
- **In scope:** `src/demos/player/react/` from legacy's `player-react.tsx`, in the player's CSS; a
  site test with no page error or React warning.
- **Out of scope:** the playground (L12.12).
- **Public API:** None.
- **Acceptance criteria:**
  1. `/demos/player/react/` does what the vanilla one does, with no page error or React warning.
- **Files:** about 5, 300 lines: `Demo.astro`, `player.tsx`, a site test, PLAN, HISTORY (STATE
  too).
- **References:** legacy `site/player-react.tsx`, `site/player-react.html`.
- **Review:** the owner's local test of the four demos (checkpoint 2).

### L12.12 · The playground: its board
- **Status:** waiting (L12.11)
- **Goal:** a developer page with a Board drawn by `mount`, in the site's one look, and a tall list
  to try auto-scroll.
- **Depends on:** L12.11.
- **In scope:** `src/pages/playground.astro` (its title and lede) and its script, from legacy's
  `playground/`: the board restyled in the site's look (legacy's took the skins, which SITE §1.6
  keeps off the playground), the tall list, `window.board` for the console; a site test.
- **Out of scope:** the event log and the limit (L12.13); the forms and the dialog (L12.14).
- **Public API:** None.
- **Acceptance criteria:**
  1. The playground drags cards and lists; dragging near the tall list's edge scrolls it.
- **Files:** about 6, 250 lines: `playground.astro`, its script and CSS, a site test, PLAN, HISTORY
  (STATE too).
- **References:** SITE §1.6; legacy `playground/main.ts`, `playground/index.html`,
  `playground/demo.css` (142–268).

### L12.13 · The playground: the event log and the limit
- **Status:** waiting (L12.12)
- **Goal:** the playground logs the Board's events as they happen, and its Doing list holds at most
  3 cards.
- **Depends on:** L12.12.
- **In scope:** the `move` and `change` events logged (legacy's log and its look); the Doing limit
  through `canMove`; a site test.
- **Out of scope:** the forms and the dialog (L12.14).
- **Public API:** None.
- **Acceptance criteria:**
  1. A drop logs its `move` event (`kind`, `id`, `toListId`, `prevId`, `nextId`); a fourth card in
     Doing is refused.
- **Files:** about 5, 220 lines: its script and CSS, `playground.astro`, a site test, PLAN,
  HISTORY.
- **References:** legacy `playground/main.ts` (362, the limit), `playground/demo.css` (268–355).

### L12.14 · The playground: editing the board
- **Status:** waiting (L12.13)
- **Goal:** the playground's forms add, rename, move and remove lists and cards through the Board's
  API, and `mount` redraws; a click or Enter opens a card's rename dialog or a list's name in
  place (`onActivate`).
- **Depends on:** L12.13.
- **In scope:** legacy's "Edit the board" forms and its rename dialog on today's API, each call
  logged; a site test.
- **Out of scope:** the deploy (L12.16).
- **Public API:** None.
- **Acceptance criteria:**
  1. Each form changes the Board and the page draws it; a bad id shows the library's error.
  2. Enter on a card opens its dialog; a rename redraws the card and keeps its focus.
- **Files:** about 5, 260 lines: `playground.astro`, its script, a site test, PLAN, HISTORY (STATE
  too).
- **References:** legacy `playground/main.ts` (301–360, the dialog).

### L12.15 · The whole site, checked
- **Status:** waiting (L12.14)
- **Goal:** every page passes SITE §2 before the deploy: the structure tests, the code equal to its
  files, the keyboard, AA in both themes and every skin, reduced motion.
- **Depends on:** L12.14.
- **In scope:** one pass over all pages; what it finds, fixed (or, if large, a slice of its own,
  the owner's call); the owner's local test script for the whole site (SITE §2: 320, 375 and
  1280px, light and dark, the keyboard).
- **Out of scope:** the workflow (L12.16).
- **Public API:** None.
- **Acceptance criteria:**
  1. The pull request lists each page against SITE §2's points, all met.
  2. The owner's local test of the whole site passes (their answer in the pull request).
- **Files:** about 6, 100 lines: what the pass fixes, STATE, PLAN, HISTORY.
- **References:** SITE §1, §2.
- **Review:** owner (checkpoint 3, the whole site).

### L12.16 · The deploy
- **Status:** waiting (L12.15)
- **Goal:** the new site replaces the old one at https://fabiomrosa.github.io/list-picker/, deployed
  from `main` on every merge.
- **Depends on:** L12.15.
- **In scope:** `.github/workflows/pages.yml` from keel's template, Node 26 (the gate job's; it
  builds only the site, which imports each package from its `src`); STATE's known issue about it
  removed; the root README's line on the old site removed; the merge, which deploys.
- **Out of scope:** a custom domain.
- **Public API:** None.
- **Acceptance criteria:**
  1. After the merge, the Pages run is green and the live site is the new one (each page answers).
- **Files:** about 5, 70 lines: `pages.yml`, `README.md`, STATE, PLAN, HISTORY.
- **References:** SITE §2, §4; REWRITE §6; keel's
  `template/modules/lib/repo/.github/workflows/pages.yml`.
- **Review:** owner (the merge replaces the live site).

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
