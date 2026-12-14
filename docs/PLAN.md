# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

## M6 · On keel

### L6.2 · The packages cite the renumbered decisions
- **Status:** waiting (DEC-30)
- **Goal:** a comment in `packages/` that cites a product decision names its number on keel.
- **Depends on:** DEC-30.
- **In scope:** each `DEC-06` to `DEC-18` in `packages/*/src`, `packages/*/test` and STATE becomes
  `DEC-31` to `DEC-43` (DEC-30's map: the old number plus 25).
- **Out of scope:** the browser tests and the playground (L6.3); any change to the code itself.
- **Public API:** none (the JSDoc of `drag.ts` and the hooks cites the new numbers).
- **Acceptance criteria:**
  1. `git grep -E 'DEC-(0[6-9]|1[0-8])([^0-9]|$)' -- packages docs/STATE.md` finds nothing.
  2. `npm run verify` passes, the build's `.d.ts` changed only in comments.
- **Files:** 13: `core/src/board.ts`, `core/src/linked-list.ts`, `react/src/use-board.ts`,
  `react/src/use-list-picker.ts`, `vanilla/src/announce.ts`, `drag.ts`, `keyboard.ts`,
  `mount.ts`, `vanilla/test/drag.test.ts`, `keyboard.test.ts`; PLAN, HISTORY, STATE. About 50 lines.
- **References:** DEC-30, REWRITE §2.

### L6.3 · The browser tests and the playground cite them too
- **Status:** waiting (L6.2)
- **Goal:** no file in the repository cites a product decision by its old number.
- **Depends on:** L6.2.
- **In scope:** the same map in `e2e/` and `playground/`.
- **Out of scope:** `OWNER_PLAN.md` and HISTORY, which record what was (their numbers are the old
  ones); the Vite site (it cites none).
- **Public API:** none.
- **Acceptance criteria:**
  1. `git grep -E 'DEC-(0[6-9]|1[0-8])([^0-9]|$)' -- packages e2e playground site` finds nothing.
  2. `npm run verify` passes.
- **Files:** 8: `e2e/home.e2e.ts`, `react.e2e.ts`, `redraw.e2e.ts`, `playground/main.ts`,
  `redraw.ts`; PLAN, HISTORY, STATE. About 20 lines.
- **References:** DEC-30.

### L6.4 · AGENTS in keel's sections
- **Status:** waiting (L6.3)
- **Goal:** an agent who knows keel finds list-picker's rules where keel puts them.
- **Depends on:** L6.3.
- **In scope:** a scaffold of keel's lib (`--type lib`) into an empty folder is the shape; AGENTS
  takes its sections in its order, with list-picker's own text in them (the principles, the
  non-negotiables, the commands, the skills table); keel's lines the project lacks are added.
- **Out of scope:** the other docs (L6.5 to L6.7); a rule changed in meaning (that is a decision).
- **Public API:** none.
- **Acceptance criteria:**
  1. Each heading of the scaffold's AGENTS is in list-picker's, in the same order; each rule of the
     old text is still there (the pull request lists where each moved).
  2. `scripts/check-docs.py` and the gate pass.
- **Files:** 4: `AGENTS.md`; PLAN, HISTORY, STATE. About 200 lines (a moved line counts twice).
- **References:** REWRITE §6 (3), keel's `template/repo/AGENTS.md`.

### L6.5 · CONVENTIONS in keel's sections
- **Status:** waiting (L6.4)
- **Goal:** list-picker's conventions in keel's order, with keel's lib sections it lacks.
- **Depends on:** L6.4.
- **In scope:** L6.4's method for `docs/CONVENTIONS.md`; keel's §7 (versions and publishing:
  the changelogs, prereleases, a release pull request) is added, which L6.8 follows.
- **Out of scope:** the changelogs themselves (L6.8).
- **Public API:** none.
- **Acceptance criteria:** as L6.4's, for CONVENTIONS.
- **Files:** 4: `docs/CONVENTIONS.md`; PLAN, HISTORY, STATE. About 220 lines.
- **References:** REWRITE §6 (3), keel's `template/modules/lib/sections/CONVENTIONS.md`.

### L6.6 · ARCHITECTURE and PRODUCT in keel's sections
- **Status:** waiting (L6.5)
- **Goal:** the project's map and its language in keel's shape.
- **Depends on:** L6.5.
- **In scope:** L6.4's method for `docs/ARCHITECTURE.md` and `docs/shared/PRODUCT.md`.
- **Out of scope:** a change in meaning (as L6.4).
- **Public API:** none.
- **Acceptance criteria:** as L6.4's, for these two files.
- **Files:** 5: the two docs; PLAN, HISTORY, STATE. About 250 lines.
- **References:** REWRITE §6 (3).

### L6.7 · GOTCHAS and the README in keel's sections
- **Status:** waiting (L6.6)
- **Goal:** the last of REWRITE §6 (3): the traps and the root README in keel's shape.
- **Depends on:** L6.6.
- **In scope:** L6.4's method for `docs/GOTCHAS.md` and the root `README.md` (keel's "Online
  versions" added; the lab write-up stays whole).
- **Out of scope:** the package READMEs (npm's pages; M7 builds the site's from them).
- **Public API:** none.
- **Acceptance criteria:**
  1. As L6.4's, for these two files.
  2. The README's code blocks are unchanged.
- **Files:** 5: the two docs; PLAN, HISTORY, STATE. About 150 lines.
- **References:** REWRITE §6 (3).

### L6.8 · The release: vanilla 1.1.0 and react 1.0.0
- **Status:** waiting (L6.7)
- **Goal:** `@list-picker/react` is on npm, with `@list-picker/vanilla` 1.1.0 under it.
- **Depends on:** L6.7.
- **In scope:** a `CHANGELOG.md` in each package, carried from the tags and HISTORY (REWRITE §4),
  each opening with `## Unreleased`: core `1.0.0`; vanilla `1.0.0`, `1.0.1`, `1.1.0`; react
  `1.0.0`; `CHANGELOG.md` in vanilla's and react's `files` (core's ships with its next release);
  keel's `scripts/check-changelog.py` back (its CI step is already there); a check in the real
  Safari and Firefox before the publish (M5's retro, #113). After the merge the owner publishes
  vanilla, then react (`--otp`, about two minutes apart); the agent tags `vanilla-v1.1.0` and
  `react-v1.0.0` and installs from the registry.
- **Out of scope:** anything users see before the packages are on npm (L6.9); a release workflow
  in CI.
- **Public API:** none (the versions are already set).
- **Acceptance criteria:**
  1. `npm pack --dry-run` in vanilla and react lists `CHANGELOG.md`; `npm run verify` passes.
  2. `npm install @list-picker/react` in an empty folder installs it with core 1.0.0 and vanilla
     1.1.0, and the README example runs against them.
  3. The tags point at the published commit.
- **Files:** 9: three CHANGELOGs, two `package.json`, `scripts/check-changelog.py`; PLAN,
  HISTORY, STATE. About 200 lines.
- **References:** L5.8 (now L6.8 and L6.9), DEC-30, CONVENTIONS §7 (L6.5), GOTCHAS (Publishing).
- **Review:** owner (the publish is outward and irreversible).

### L6.9 · React on the home, once it installs
- **Status:** waiting (L6.8)
- **Goal:** the site and the README offer the React install, now that it works.
- **Depends on:** L6.8, published.
- **In scope:** the Vite home's Install chooser shows the React command (and its browser test);
  the root README lists react as published; #120 closed, pointing here and to L6.8.
- **Out of scope:** the Astro site (M7).
- **Public API:** none.
- **Acceptance criteria:**
  1. On the home, React shows its install command for npm, yarn and pnpm, and it installs.
  2. `npm run verify` passes.
- **Files:** 6: `site/index.html`, `e2e/home.e2e.ts`, `README.md`; PLAN, HISTORY, STATE. About 60
  lines.
- **References:** #120, SITE.md §2 (the site never documents what npm doesn't have).
- **Review:** owner (a site change: tested locally before the merge).

## Later
Ideas not planned yet; a milestone's planning picks from here.
- Click to select several cards, then click a target List to move them all (from list-picker-js).
- A "keep original order" mode: a card returning to a List goes back to its original position
  (list-picker-js `order`).
- A grab-side state attribute so the user can tilt the Clone (list-picker-js).
- Fractional ranks (LexoRank-like) computed from a move event, as a helper for persistence.
- Virtualised Lists for very long boards.
- `addList` and `addCard` generating the id when the value has none (`crypto.randomUUID()`), and
  returning it; additive, for prototypes without a backend (owner, 2026-11-23).
- `mount` keeps the focus and keyboard grab of a card its writes move (Chrome blurs it; L4.2). Seen
  again in L5.13: a Board change from outside (a failed save put back) ends a keyboard pick-up.
- Esc during a drag also reaches the page's other Esc handlers (a dialog around the board would
  close too); stopping it needs a capture-phase listener (L2.5 review).
