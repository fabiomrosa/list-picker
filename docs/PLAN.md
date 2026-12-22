# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L12.1 · The site in the workspace and the gate
- **Status:** next
- **Goal:** `site/` builds the three package pages from their READMEs and its structure tests run in
  the gate, in CI.
- **Depends on:** M11 (the packages on npm: the pages show npm's versions).
- **In scope:** `site` joins the root workspaces, last (CONVENTIONS §2; R-29: `npm ci` and the gate
  in a clean clone); `site.config.ts` filled (the line, the repository, the packages core, vanilla
  and react, `install` Vanilla and React); `verify` runs `npm run e2e -w site` after the browser
  tests; the site's Playwright on CI's browser (the root's runs the installed Chrome; the template's
  asks for Playwright's Chromium, which CI doesn't download).
- **Out of scope:** the look (L12.2), the home's content (L12.3, L12.4), the demos, the deploy
  (L12.13: until then the live site stays the old one).
- **Public API:** None.
- **Acceptance criteria:**
  1. `npm run build` builds the packages, then the site: a page per package, its version npm's.
  2. `npm run verify` runs the site's tests (links, 320–1400px, the header, the skip link, the
     theme), green locally and in CI.
- **Files:** about 7, 40 lines (the lockfile excluded): `package.json`, `site/src/site.config.ts`,
  `site/playwright.config.ts`, STATE, PLAN, HISTORY, `docs/plan/plan.json`.
- **References:** `docs/SITE.md`; CONVENTIONS §2, §8; REWRITE §6.

### L12.2 · The look
- **Status:** waiting (L12.1)
- **Goal:** the site has the old site's look: its colours light and dark, its type, its logo and
  favicons.
- **Depends on:** L12.1.
- **In scope:** the tokens, fonts and code colours of the old site as left in
  `list-picker-legacy`'s `wip/site-adjustments` working tree (`site/style.css`), in place of the
  template's neutral ones (`site/src/styles/site.css`); the logo in the header and the favicons
  (`site/public/`); whatever else of the old look the template's structure keeps (SITE §1).
- **Out of scope:** the skins of the boards (L12.3); a new design (SITE §4's brief: skipped, the
  owner's decision at the plan).
- **Public API:** None.
- **Acceptance criteria:**
  1. Side by side at 1280 and 375px, light and dark, the new site's header, footer and a package
     page look like the old site's (screenshots in the pull request).
  2. The structure tests stay green; AA contrast holds in both themes.
- **Files:** about 8, 150 lines: `site.css`, `Page.astro`, three images in `site/public/`, STATE,
  PLAN, HISTORY.
- **References:** SITE §1, §4; legacy `site/style.css`, `site/public/`.

### L12.3 · The home's board
- **Status:** waiting (L12.2)
- **Goal:** the hero runs the library: a small board drawn by `mount`, in the old site's skins.
- **Depends on:** L12.2.
- **In scope:** the hero's words (legacy's "The lists' behaviour." and its lede); the board,
  rewritten on today's API test-first from legacy's `home.ts`; the skins (legacy's `home.css`)
  styling cards by a class, not `[data-lp-card]`, which the Clone loses (#219); a skin chooser
  (segmented control); a site test: a card dragged to another list lands there.
- **Out of scope:** the idea's cards (L12.4).
- **Public API:** None.
- **Acceptance criteria:**
  1. On the home, a card drags to another list and moves with the keyboard, in each skin, and the
     Clone keeps the skin's look.
  2. No sideways scroll from 320px (the structure test).
- **Files:** about 7, 260 lines: `index.astro`, the hero's script and its skins' CSS, a site test,
  STATE, PLAN, HISTORY.
- **References:** SITE §1.3, §3; legacy `site/home.ts`, `site/home.css`; #219.

### L12.4 · The idea and the about page
- **Status:** waiting (L12.3)
- **Goal:** the home explains the library in three cards, and the about page tells the lab's
  question and its answer.
- **Depends on:** L12.3.
- **In scope:** the three cards (Headless, Every input, Linked lists) with legacy's pictures, in
  CSS; `src/pages/about.md` (`layout: ../layouts/Prose.astro`), from legacy's `about.html`, with
  today's numbers (record 0001, the root README); the header and footer link it, and the cards end
  in "Read more about it".
- **Out of scope:** the root README's own section (it stays).
- **Public API:** None.
- **Acceptance criteria:**
  1. The home shows the three cards with their pictures; the about page is linked from the header,
     the footer and the cards.
  2. The about page's numbers are record 0001's.
- **Files:** about 6, 160 lines: `index.astro`, `site.css`, `about.md`, STATE, PLAN, HISTORY.
- **References:** SITE §1.3, §1.7; `docs/decisions/0001`; legacy `site/index.html`,
  `site/about.html`.
- **Review:** the owner's local test of the look, the home and the about page (checkpoint 1).

### L12.5 · The Board demo, vanilla
- **Status:** waiting (L12.4)
- **Goal:** the demos page shows the Board drawn by `mount`, in the skins, with its options at work.
- **Depends on:** L12.4.
- **In scope:** `src/demos/board/vanilla/` (`Demo.astro` and its script), from legacy's `board.ts`
  on today's API: two Renderers, a list that holds 3 cards (`canMove`), a card or list opened by a
  click or Enter (`onActivate`), the skin chooser; `site.config.ts`'s `demos.board`; a site test.
- **Out of scope:** the server (L12.6).
- **Public API:** None.
- **Acceptance criteria:**
  1. `/demos/board/vanilla/` drags and steps cards and lists; a fourth card is refused by "Doing".
  2. Its code under it is its files (the template's test).
- **Files:** about 7, 230 lines: `Demo.astro`, `board.ts`, the skins' CSS shared with the home,
  `site.config.ts`, a site test, PLAN, HISTORY (STATE too).
- **References:** SITE §1.5; legacy `site/board.ts`, `site/board.html`.

### L12.6 · The Board demo saves
- **Status:** waiting (L12.5)
- **Goal:** the Board demo shows the round trip of saving: loaded from a pretend server, each move
  saved, a failed save put back.
- **Depends on:** L12.5.
- **In scope:** `saving.ts` and `fake-server.ts` beside the vanilla demo, from legacy's, on the
  README's "Saving the order"; the requests panel; the server's "fail the next save"; a site test.
- **Out of scope:** React's (L12.7).
- **Public API:** None.
- **Acceptance criteria:**
  1. A drop shows its request in the panel; with a failure armed, the board goes back to the
     server's order and says so.
- **Files:** about 7, 260 lines: `saving.ts`, `fake-server.ts`, `Demo.astro`, `board.ts`, a site
  test, PLAN, HISTORY (STATE too).
- **References:** SITE §1.5; vanilla's README "Saving the order"; legacy `site/saving.ts`,
  `site/fake-server.ts`.

### L12.7 · The Board demo, React
- **Status:** waiting (L12.6)
- **Goal:** the same Board demo in React, from `useBoard` and `useListPicker`, saving the same way.
- **Depends on:** L12.6.
- **In scope:** `src/demos/board/react/` from legacy's `react-demo.tsx`; React for the site
  (`@astrojs/react` or a client script bundled by Astro); the files it shares with the vanilla demo
  shown under it too (how, decided in the slice: a file beside each, or the template's reader taught
  a demo's shared files, which goes through keel); a site test with no React warning.
- **Out of scope:** the Player (L12.8–L12.10).
- **Public API:** None.
- **Acceptance criteria:**
  1. `/demos/board/react/` does what the vanilla one does, with no page error or React warning.
  2. The switcher goes between the two frameworks of the Board demo.
- **Files:** about 8, 260 lines: `Demo.astro`, `board.tsx`, `astro.config.mjs` or
  `site/package.json`, a site test, PLAN, HISTORY (STATE too).
- **References:** SITE §1.5; react's README; legacy `site/react-demo.tsx`.

### L12.8 · The Player demo, vanilla: the playlist
- **Status:** waiting (L12.7)
- **Goal:** a playlist, one list drawn by `mount`, whose tracks move by drag and keyboard and play
  by a click or Enter.
- **Depends on:** L12.7.
- **In scope:** `src/demos/player/vanilla/` from legacy's `player.ts` (its first half): the
  playlist, the pretend play (ten times faster, no sound), `onActivate`; its look (legacy's
  `player.css`); `site.config.ts`'s `demos.player`; a site test.
- **Out of scope:** previous and next, the swap (L12.9).
- **Public API:** None.
- **Acceptance criteria:**
  1. A track moves by drag and by keyboard; a click or Enter plays it.
- **Files:** about 7, 260 lines: `Demo.astro`, `player.ts`, the player's CSS, `site.config.ts`, a
  site test, PLAN, HISTORY (STATE too).
- **References:** SITE §1.5; legacy `site/player.ts`, `site/player.css`, `site/player.html`.

### L12.9 · The Player demo, vanilla: next, previous and the swap
- **Status:** waiting (L12.8)
- **Goal:** the player's previous and next follow the playlist's current order, and two ticked
  tracks swap.
- **Depends on:** L12.8.
- **In scope:** previous and next from `board.neighbours`; ticking two tracks swaps them
  (`board.swapCards`); a site test.
- **Out of scope:** React's (L12.10).
- **Public API:** None.
- **Acceptance criteria:**
  1. After a move, next plays the track now below; two ticked tracks swap places.
- **Files:** about 5, 150 lines: `player.ts`, `Demo.astro`, a site test, PLAN, HISTORY.
- **References:** legacy `site/player.ts`.

### L12.10 · The Player demo, React
- **Status:** waiting (L12.9)
- **Goal:** the same player in React.
- **Depends on:** L12.9.
- **In scope:** `src/demos/player/react/` from legacy's `player-react.tsx`, in the player's CSS; a
  site test with no React warning.
- **Out of scope:** the playground (L12.11).
- **Public API:** None.
- **Acceptance criteria:**
  1. `/demos/player/react/` does what the vanilla one does, with no page error or React warning.
- **Files:** about 5, 260 lines: `Demo.astro`, `player.tsx`, a site test, PLAN, HISTORY (STATE too).
- **References:** legacy `site/player-react.tsx`.
- **Review:** the owner's local test of the four demos (checkpoint 2).

### L12.11 · The playground: the board and the event log
- **Status:** waiting (L12.10)
- **Goal:** a developer page with a Board drawn by `mount` and a log of its events.
- **Depends on:** L12.10.
- **In scope:** `src/pages/playground.astro` and its script, from legacy's `playground/`: the board,
  in the site's one look (SITE §1.6); the `move` and `change` events logged as they happen; a site
  test.
- **Out of scope:** the forms that edit the board (L12.12).
- **Public API:** None.
- **Acceptance criteria:**
  1. A drop on the playground logs its `move` event (`kind`, `id`, `toListId`, `prevId`, `nextId`).
- **Files:** about 6, 250 lines: `playground.astro`, its script and CSS, a site test, PLAN, HISTORY
  (STATE too).
- **References:** SITE §1.6; legacy `playground/main.ts`, `playground/index.html`.

### L12.12 · The playground: editing the board
- **Status:** waiting (L12.11)
- **Goal:** the playground's forms add, rename, move and remove lists and cards through the Board's
  API, and `mount` redraws.
- **Depends on:** L12.11.
- **In scope:** legacy's "Edit the board" forms on today's API, each call logged; a site test.
- **Out of scope:** the deploy (L12.13).
- **Public API:** None.
- **Acceptance criteria:**
  1. Each form changes the Board and the page draws it; a bad id shows the library's error.
- **Files:** about 5, 230 lines: `playground.astro`, its script, a site test, PLAN, HISTORY (STATE
  too).
- **References:** legacy `playground/main.ts`.

### L12.13 · The deploy
- **Status:** waiting (L12.12)
- **Goal:** the new site replaces the old one at https://fabiomrosa.github.io/list-picker/, deployed
  from `main` on every merge.
- **Depends on:** L12.12.
- **In scope:** `.github/workflows/pages.yml` from keel's template, Node 26 (the gate job's), with
  the packages built before the site if the demos need their `dist`; STATE's known issue about it
  removed; the root README's line on the old site removed; the owner's local test of the whole site
  (SITE §2's script: 320, 375 and 1280px, light and dark, the keyboard), then the merge, which
  deploys.
- **Out of scope:** a custom domain.
- **Public API:** None.
- **Acceptance criteria:**
  1. After the merge, the Pages run is green and the live site is the new one (each page answers).
  2. The owner's local test passes (their answer in the pull request).
- **Files:** about 5, 70 lines: `pages.yml`, `README.md`, STATE, PLAN, HISTORY.
- **References:** SITE §2, §4; REWRITE §6; keel's
  `template/modules/lib/repo/.github/workflows/pages.yml`.
- **Review:** owner (the live site replaced; checkpoint 3, the whole site).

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
