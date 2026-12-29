# Roadmap

## The end goal
What list-picker had, redone from zero on keel (DEC-30, REWRITE.md): `core` with the linked-list
model, the drag engine, the vanilla and React adapters, published on npm continuing their versions,
and a written answer to the lab's question (do linked lists make the board simpler and faster than
arrays?) backed by a benchmark; then the documentation site on keel's template, and Angular.

## How to use this plan
- Each repository's `docs/PLAN.md` holds the full entries of its open slices and their status; the
  done ones are lines in its `docs/HISTORY.md`. Slice ids start with the repository's prefix:
  `L` (list-picker). This file is the map, the prerequisites and the order; `docs/plan/` draws the
  map, step by step (its README).
- Only the current milestones have slices. A later milestone is split into slices for all
  repositories together, with the owner, before its first slice starts: ordered by feature, with its
  prerequisites, and every entry with its expected files.
- A slice is one session and one small pull request (SESSION §0).
- The map and its order change only with the owner, through a docs pull request (the drawn plan's
  step statuses follow the slices: SESSION §4, "Levels").
- A milestone is planned before its first slice and closed after its last (SESSION §7); its heading
  then reads `M<n> · Name · done (YYYY-MM-DD)`.

## M7 · The workspace and core · done (2026-12-15)
The rewrite starts here (REWRITE.md): M0 to M5 are in `list-picker-legacy`, and M6, a first try on
keel (#138 to #146), in `git log`; L7.1 replaced the old tree with keel's scaffold, and the docs'
"slice 0.1" (CONVENTIONS, SITE, `.agents/gate.json`) is L7.3. M7 brings back the product and its
decisions, the npm workspace and `@list-picker/core`, each slice porting the old ones it names, test
first: the doubly linked list and its Index, the Board, moves, events, the Snapshot, the rest of
core's v1 API and the benchmark against arrays. keel's K6 came after it (the update from keel
88e35a9).

| Repository | Slices |
|---|---|
| `list-picker` | L7.2 → L7.3 → … → L7.14 |

## M8 · The drag engine · done (2026-12-17)
`@list-picker/vanilla`'s `createDrag(root, board, options?)` over the user's markup (DEC-38), ported
test-first from legacy's M2 and the engine's parts of M4 and M5: a card picked up, its Clone and
Placeholder, the Clone following the pointer, the drop target, the drop, cancel, auto-scroll and
lists by a handle (L2.1 to L2.8, and the fixes #29, #69, #76, #100, #102); the keyboard's steps for
cards and lists (L4.2, L4.3); a pointer drop left to the renderer, `moveElements: false` (L5.1). The
browser tests start with its second slice, in Chrome, on a test page of their own (the demo page is
M9's), and every later drag slice adds its own. AGENTS gets the rule on what the engine writes on
the user's elements and restores. M9 keeps what the engine's options add on top: announcements,
`onActivate` and Enter, the click ending a drag, `canMove`, and the keyboard with
`moveElements: false`.

| Repository | Slices |
|---|---|
| `list-picker` | L8.1 → L8.2 → … → L8.13 |

## M9 · The vanilla adapter · done (2026-12-17)
`@list-picker/vanilla`'s `mount(root, board, renderers, options?)` and the v1 options, ported
test-first from legacy's M3, M4 and M5: `mount` drawing a Board from the Renderers and following it
by id (Renderer errors, during a drag, a changed value), the test page drawn by `mount`, live
announcements, `onActivate` and the click after a drag, `canMove`, a keyboard pick-up surviving a
redraw, the bugs DEC-30 places here (a Board change from outside, Esc reaching the page, timers
outliving `destroy()`), the README as 1.0.1's with saving the order, and the drag's trace with
record 0002. The site's demos stay M12's.

| Repository | Slices |
|---|---|
| `list-picker` | L9.1 → L9.2 → … → L9.18 |

## M10 · The React adapter · done (2026-12-21)
`@list-picker/react`, hooks over core and the engine (DEC-43), ported test-first from legacy's M5
(L5.3 to L5.7, L5.14): the package and `useBoard` (the Board's Snapshot as React state),
`useListPicker` (a root ref and the attribute getters, the engine with `moveElements: false`, the
options of the latest render), activation, messages and StrictMode, a React board in Chrome on a
test page bundled by esbuild (the pointer, then the keyboard), and the README. vanilla already has
what DEC-43 asked of the engine (M8, M9); the versions are M11's. The site's React demos stay M12's.

| Repository | Slices |
|---|---|
| `list-picker` | L10.1 → L10.2 → … → L10.6 |

## M11 · The release · done (2026-12-22)
`@list-picker/core` 1.0.1, `@list-picker/vanilla` 1.1.0 (`moveElements`) and `@list-picker/react`
1.0.0 on vanilla `^1.1.0` (1.0.1 lacks the option React needs), continuing each package's version
(REWRITE §4, DEC-43): the browser suite in Firefox too, by hand like WebKit's (CI stays Chrome's),
and its failures fixed; each changelog and README written for npm's users; the release check (the
suite in three engines, the bench against record 0001, the packed tarballs) and the owner's check
in real Safari and Firefox; the owner's publish (P4); then the packages checked from npm, and
tagged.

| Repository | Slices |
|---|---|
| `list-picker` | L11.1 → L11.2 → L11.3 → L11.4 → (P4) → L11.5 |

## M12 · The site · done (2026-12-23)
The documentation site on keel's Astro template (`docs/SITE.md`), with the old site's look and
demos, rewritten on today's API: the site in the workspace and the gate; the look of
`list-picker-legacy`'s `wip/site-adjustments` (its colours, type, logo), in place of SITE §4's
design brief (the owner's decision); the home (the hero's board in its three skins, the idea's
three cards) and the about page; the Board demo in vanilla and React, saving to a pretend server;
the Player demo in vanilla and React; the playground; a pass over the whole site; then the Pages
workflow back, which replaces the live site. The owner tests the site locally at three checkpoints
(after the home, after the demos, the whole site before the deploy). Two keel template files change
here first and go upstream (`site/playwright.config.ts`, `site/src/demos.ts`).

| Repository | Slices |
|---|---|
| `list-picker` | L12.1 → L12.2 → … → L12.16 |

## M13 · The Angular adapter · done (2026-12-25)
`@list-picker/angular` 0.1.0 (DEC-45), built from zero (legacy never had it): the package and
`injectBoard`, the Board's Snapshot as a signal; TestBed and the directives marking the user's
template; `[lpBoard]` running the engine with `moveElements: false`; activation, messages and
zone.js; an Angular board compiled ahead of time in Chrome (the pointer, then the keyboard, and the
suite in WebKit and Firefox); the README; the release check and the owner's check in real Safari and
Firefox; the owner's publish (P5); the package checked from npm and tagged; then the site: Angular's
package page and Install, and the Board and Player demos in Angular, tested by the owner locally
before they go live; between the Board and Player demos, the engine stepping from the Board, so
keys faster than Angular's redraw all count (L13.11's review), released after them as vanilla
1.1.3 by the owner's publish (P6).

| Repository | Slices |
|---|---|
| `list-picker` | L13.1 → … → L13.8 → (P5) → L13.9 → … → L13.11 → L13.13 → L13.12 → L13.14 → (P6) → L13.15 |

## M14 · Robustness · done (2026-12-26)
The defects PLAN's "Later" kept since the engine's and the adapters' reviews, each reproduced
first by a spike: a card's radio button unchecked by its Clone; a `destroy()` from a listener
during a pointer drop leaving the DOM out of the Board's order; a card that is itself a button or a
link, and a `root` that is itself a list; Firefox's own drag taking a link card or a press on a
card's image; `onActivate` given or removed during a drag restarting React's and Angular's engine;
Esc held down reaching the page's handlers. Fixed test-first, then released as vanilla 1.1.4,
react 1.0.1 and angular 0.1.1 by the owner's publish (P7).

| Repository | Slices |
|---|---|
| `list-picker` | L14.1 → … → L14.8 → (P7) → L14.9 |

## M15 · Forms and control cards · done (2026-12-28)
The defects PLAN's "Later" kept from M14 and one more M15's spikes found, each reproduced first by
a spike: a form around the board reading a dragged card's named controls twice; a button or input
card's Placeholder reachable, announced and a form's default button; Enter held on a card
activating, submitting or following at each repeat, Enter on a picked-up card doing so, and Space
held activating a button card or scrolling the page; Enter on a link or button card doing less
than a click.
Fixed test-first, then released as vanilla 1.1.5, with angular 1.0.0 (the owner's call), by the
owner's publish (P8).

| Repository | Slices |
|---|---|
| `list-picker` | L15.1 → … → L15.5 → (P8) → L15.6 |

## M16 · What M15 left · done (2026-12-29)
The defects M15 left in PLAN's "Later" and one more M16's spikes found, each reproduced first by a
spike: Enter on a list handle that is a button submitting while its pointer click doesn't; Enter on
an `<input>` button card doing less than a click; a form-associated element's Clone sending its
FormData value to a form around the board; Space's scroll test passing with its bug in; the
playground's editor and dialog closing under a held Enter.
Fixed test-first, then released as vanilla 1.1.6 by the owner's publish (P9).

| Repository | Slices |
|---|---|
| `list-picker` | L16.1 → … → L16.5 → (P9) → L16.6 |

## Prerequisites (only the owner can do these)
- **P1** · The GitHub repository, `main` protected (`gate`, `checks`), GitHub Pages on. Done.
- **P2** · The npm org `@list-picker` and its package names. Done (2026-11-24).
- **P3** · The license: MIT. Done (2026-11-23).
- **P4** · The publish of core, vanilla and react from the rewrite: after L11.4, before L11.5.
  Done (2026-12-22).
- **P5** · The publish of `@list-picker/vanilla` 1.1.2 and `@list-picker/angular` 0.1.0: after
  L13.8, before L13.9.
  Done (2026-12-25).
- **P6** · The publish of `@list-picker/vanilla` 1.1.3: after L13.14, before L13.15.
  Done (2026-12-25).
- **P7** · The publish of `@list-picker/vanilla` 1.1.4, `@list-picker/react` 1.0.1 and
  `@list-picker/angular` 0.1.1: after L14.8, before L14.9.
  Done (2026-12-26).
- **P8** · The publish of `@list-picker/vanilla` 1.1.5 and `@list-picker/angular` 1.0.0: after
  L15.5, before L15.6.
  Done (2026-12-28).
- **P9** · The publish of `@list-picker/vanilla` 1.1.6: after L16.5, before L16.6.
  Done (2026-12-29).

## Later milestones (split when they start)
None yet.

## Recommended order (one session at a time)
L7.2 to L7.14 in order, then keel's K6 (done, 2026-12-16), then L8.1 to L8.13 in order, then L9.1 to
L9.18 in order, then L10.1 to L10.6 in order, then L11.1 to L11.5 in order, then L12.1 to L12.16
in order, then L13.1 to L13.11 in order (P5 after L13.8), then L13.13, L13.12, L13.14 and L13.15
(P6 after L13.14), then L14.1 to L14.9 in order (P7 after L14.8), then L15.1 to L15.6 in
order (P8 after L15.5), then L16.1 to L16.6 in order (P9 after L16.5).

## Open decisions (see DECISIONS.md)
None.
