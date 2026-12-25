# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

## M13 · The Angular adapter
`@list-picker/angular` (DEC-45): `injectBoard` and directives over core and the engine, the
package, its tests and a test page in Chrome, its release, then the site's Angular pages. Built
from zero: legacy never had it.

### L13.12 · The Player demo in Angular
- **Status:** next
- **Goal:** the Player demo has an Angular tab, and the owner has tested the Angular site.
- **Depends on:** L13.13.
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

### L13.14 · The release: vanilla 1.1.3
- **Status:** waiting (L13.12)
- **Goal:** `main` holds vanilla 1.1.3 (L13.13's fix), checked and ready for the owner's publish.
- **Depends on:** L13.12.
- **In scope:** vanilla's version and its changelog dated; the release check (the gate, the
  browser suite in WebKit and Firefox, the tarball, an Angular CLI app on the packed packages with
  quick keys); the owner's check in real Safari and Firefox; the publish commands in the pull
  request. Angular stays 0.1.0: its `^1.1.2` takes 1.1.3.
- **Out of scope:** angular 1.0.0 (Later, the owner's call).
- **Public API:** None.
- **Acceptance criteria:**
  1. The gate and the browser suite in WebKit and Firefox pass; the tarball holds 1.1.3.
  2. The owner's check passes (their answer in the pull request).
- **Files:** about 6, 40 lines: vanilla's `package.json` and CHANGELOG, the lockfile, ROADMAP,
  STATE, PLAN, HISTORY.
- **References:** L13.8 (#263).
- **Review:** owner (a version npm keeps forever, and the check in real Safari and Firefox).

### L13.15 · After the vanilla 1.1.3 publish
- **Status:** waiting (L13.14, P6)
- **Goal:** what npm has is checked, and tagged.
- **Depends on:** L13.14; P6.
- **In scope:** check-pack's npm mode with vanilla 1.1.3; the tag `vanilla-v1.1.3` on its
  `gitHead`; STATE says what npm has; ROADMAP marks P6 done.
- **Out of scope:** nothing else is released.
- **Public API:** None.
- **Acceptance criteria:**
  1. `CHECK_PACK_FROM=npm node scripts/check-pack.ts` passes with vanilla 1.1.3.
  2. `git ls-remote --tags origin` shows `vanilla-v1.1.3` on the publish's `gitHead`.
- **Files:** about 5, 30 lines: ROADMAP, PLAN, HISTORY, STATE (GOTCHAS if a trap shows).
- **References:** L13.9 (#264).

## Later
Ideas not planned yet, from list-picker (DEC-30); a milestone's planning picks from here.
- `@list-picker/angular` 1.0.0 once the site's demos (L13.11, L13.12), its first app, have used
  the API unchanged: the owner's call (CONVENTIONS §7; their choice of 0.1.0 for P5, 2026-12-25).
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
