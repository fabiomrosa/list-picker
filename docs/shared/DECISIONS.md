# Decisions

The register of product and cross-project decisions. Accepted entries are binding for every
repository. The statuses:
- **Proposed:** the agent's recommendation, waiting for the owner; until accepted, a slice that
  depends on one stops and asks.
- **Accepted (owner, YYYY-MM-DD):** the owner decided.
- **Accepted (delegated by the owner, YYYY-MM-DD):** the owner left the call to the agent ("you
  decide"); the entry quotes the owner's words, says where they were said (the session's date, or
  the pull request or comment link), and gives the agent's reasons. It binds like any accepted one,
  and the owner can supersede it at any time. A delegation is the owner's own message about that
  question, product ones included: it covers only that question, never a whole level, a later
  decision or a stop for something outward or irreversible (SESSION §4 "Levels").
- **Superseded by DEC-nn.**

Only the owner accepts a decision, directly or by delegating it. Never edit an accepted decision;
supersede it with a new entry and mark the old one "Superseded by DEC-nn".

**Numbers.** DEC-01 to DEC-29 are keel's: the process every project shares, which a keel update may
extend in that range; a project never edits them, and one of its own that overrides a keel decision
says "Supersedes DEC-nn (keel)". This project's decisions start at DEC-30, proposed ones too: add
an entry with the next free number under "Proposed", with the decision, why, and consequences; once
accepted, it moves to "This project's decisions" with its number. These ranges are for new
projects, a rewrite included, even in the same repository (REWRITE §2: its old decisions go into
DEC-30 or after it); an existing project that adopts keel without a rewrite keeps its numbers.

---

## keel's decisions (DEC-01 to DEC-29)

## DEC-01 · Small slices, merged by pull request — Accepted (owner, 2026-12-15)
Every change is one slice from a `docs/PLAN.md`, one session, one pull request of at most 15 files
and 400 lines (SESSION §0). The agent squash-merges it once CI is green and its review is clean
(SESSION §4); the owner can stop any merge with the `hold` label and reads the result in
`git log main`.
- **Why:** small diffs stay reviewable, the plan keeps sessions from drifting, and every merge
  leaves one titled commit on `main`.
- **Consequences:** CI enforces the size and the title; a slice that won't fit is split before
  coding.

## DEC-02 · Any coding agent can work on the project — Accepted (owner, 2026-12-15)
The instructions live in agent-neutral files: `AGENTS.md` (`CLAUDE.md` imports it), skills in
`.agents/skills/`, and the rules that must always hold as CI checks. `.claude/hooks/` repeat them
earlier for Claude Code only.
- **Why:** the workflow must not depend on one tool.
- **Consequences:** a rule that matters gets a CI check, not only a hook or a sentence.

## DEC-03 · YAGNI, KISS and test-first — Accepted (owner, 2026-12-15)
Build only what the current slice needs, test first, and add a mechanical check only when a real
mistake shows it is needed.

## DEC-04 · Nothing reaches main except a merged pull request — Accepted (owner, 2026-12-15)
No agent commits or pushes to `main`, force-pushes a branch under review, or merges around a red
check.
- **Why:** with merges automated, the pull request is the only record of what changed and why.
- **Consequences:** protect `main` (pull requests only, CI required) when the GitHub plan allows it;
  GitHub Free cannot protect a private repository's branches, so `guard-git.py` blocks it in Claude
  Code and the CI job `main-via-pr` flags it for any agent.

## DEC-05 · One name per component, `list-picker-<role>`, in every tool — Accepted (owner, 2026-12-15)
Each repository's name (`list-picker`) is also its local folder and the name of its project in every
provider (hosting, error tracking, analytics, builds) and in alerts. A new component is
`list-picker-<role>`, with a role noun that will not need renaming (`site` for a public site, `web`
only for a web version of an app).
- **Why:** outside the code host the organization is not shown, so a bare `site` or `admin` says
  nothing in a terminal tab, an alert or a provider's project list, and global names are often
  taken, which would give a component a second name.
- **Consequences:** a hostname or slug a provider forces differently is noted in that repository's
  README "Config".

---

## This project's decisions (from DEC-30)

## DEC-30 · What carries over from `list-picker-legacy` — Accepted (owner, 2026-12-15)
list-picker is redone from zero on keel (owner, 2026-12-14; `docs/shared/REWRITE.md`). Its
previous version, `list-picker-legacy` (this repository at L5.15, `6d83cbe`, with the uncommitted
`wip/site-adjustments`), is a reference: read before re-deciding what it settled, its code ported
test-first.
- **Stand:**
  - The product: PRODUCT's language and invariants (L7.2 brings PRODUCT back).
  - Its product decisions, DEC-06 to DEC-18, as DEC-31 to DEC-43, each ending "(from
    `list-picker-legacy` DEC-nn)" (L7.2).
  - What npm has: `@list-picker/core` 1.0.0 and `@list-picker/vanilla` 1.0.1, MIT, in the owner's
    `@list-picker` org. Their public API is the rewrite's floor: removing or changing any of it is a
    major version (REWRITE §4).
  - What was built and never published is the target of M8 to M10: `moveElements: false`, a
    keyboard pick-up surviving a redraw, Esc's refocus, README's saving section; the React adapter.
  - The traps of GOTCHAS, and the macOS scroll-bar trap of the first try (`fa52815`), each brought
    by the slice that touches its area, its versions checked.
  - The stack keel's lib module leaves open: TypeScript strict, Biome, Vitest with fast-check,
    Playwright.
  - The technical records 0001 (linked lists against arrays) and 0002 (the drag's layout trace),
    with the slices that redo their measures (L7.13, M9).
- **Overridden:**
  - The process: keel's DEC-01 to DEC-29 replace the old DEC-01 to DEC-05 and the old CI jobs.
  - The code: rewritten test-first, not carried (owner, 2026-12-14). The first try, keel's process
    over the old code (#138 to #145), was replaced by L7.1.
  - The Vite site: keel's Astro site template, with the look of `wip/site-adjustments` (M12).
  - The milestones go on from M7; Angular (legacy's M6, the first try's M8) is M13.
  - The held publish (the old L5.8, #120, #146): the rewrite's release (M11).
- **Dropped:**
  - The text of the old done slices: it stays in their pull requests and `git log`.
  - `wip/site-adjustments` as code: it is M12's visual reference only.
  - The playground that drew the model in M1: core is checked by its tests; keel's site brings a
    playground page (M12).
- **The open items (REWRITE §5):**
  - PLAN's "Later" ideas stay ideas for a milestone's planning. Its two bugs (the focus lost after
    an outside Board change; Esc reaching the page's other handlers) and the keyboard's two
    `setTimeout` that outlive `destroy()` go to M9.
  - The Retro sections of M5's and M6's pull requests (#111 to #146) were never gathered: M7's
    close reads them, and what still applies goes to keel or to RETRO.md.
  - "A check in real Safari and Firefox before each publish" (#113) goes to M11.
- **Why:** the owner's decision to redo the project from zero, with the old one as a reference only.
- **Consequences:** every port names the old slice it reads (REWRITE §3); M7 is the first milestone,
  and keel's K6 comes between M7 and M8.

## DEC-31 · The model is doubly linked lists with an id index — Accepted (owner, 2026-11-22) (from `list-picker-legacy` DEC-06)
The Board is a doubly linked list of Lists and each List a doubly linked list of Cards. Each linked
list keeps a `Map<id, Node>` next to it, so find, insert before/after, remove and move are all O(1).
- **Why:** the lab's theory: with a node in hand, a move is a few pointer changes, with no index
  arithmetic and no recomputing positions. The Index removes the O(n) search a bare linked list has
  when the drag starts from an `id` or an element.
- **Consequences:** every operation keeps the Index and the links in step (PRODUCT invariants);
  renderers that need arrays read a Snapshot. Whether it is faster than arrays is measured, not
  assumed: the real cost of a board is usually layout, not splicing.

## DEC-32 · Headless: the user renders every card and list — Accepted (owner, 2026-11-22) (from `list-picker-legacy` DEC-07)
The library ships containers, the Clone and the Placeholder, and no visual style. The user passes
their own Renderer for cards (and lists), with its own behaviour.
- **Why:** `list-picker-js` fixed the markup and the styles, which made it rigid.
- **Consequences:** no default theme in v1; the demo styles live in the demo only. State the user
  may style is exposed as attributes or classes (e.g. dragging, drop target), never as inline styles
  the user must fight.

## DEC-33 · Drag with a clone and a placeholder, in the normal flow — Accepted (owner, 2026-11-22) (from `list-picker-legacy` DEC-08)
On drag start the card is cloned; the Clone follows the pointer and the original's place is held by
a Placeholder of the same size. Over a List the Placeholder goes before or after the card under the
pointer, or at the end below the last card. Cards stay in the document flow, so nothing recomputes
sizes or positions. Drop moves the node in the model and emits the move event (or calls the
callback).
- **Why:** the browser already stacks elements; the 2017 version positioned every card absolutely
  and recomputed `top` and `height` after each change.
- **Consequences:** the engine reads layout only when it must and moves the Clone with `transform`
  inside `requestAnimationFrame` (no layout thrashing).

## DEC-34 · Vanilla first, then React and Angular — Accepted (owner, 2026-11-22) (from `list-picker-legacy` DEC-09)
`core` (no DOM) and the drag engine are plain TypeScript with no dependencies. The vanilla adapter
ships first; React and Angular adapters come after v1 as thin layers over the same core and engine.
- **Why:** one implementation of the behaviour, tested once; adapters only bind it.
- **Consequences:** `core` exposes an event emitter of its own and a Snapshot, so frameworks can
  subscribe and render arrays; nothing in `core` or the engine imports a framework.

## DEC-35 · Pointer Events, not the HTML5 drag-and-drop API — Accepted (owner, 2026-11-22) (from `list-picker-legacy` DEC-10)
The engine listens to `pointerdown`/`pointermove`/`pointerup` with pointer capture.
- **Why:** the native API has no touch support and almost no control over the drag image; Pointer
  Events cover mouse, touch and pen with one code path.
- **Consequences:** the engine owns the threshold, the Clone, auto-scroll and Esc to cancel.

## DEC-36 · The move event names neighbours, not indexes — Accepted (owner, 2026-11-22; amended by DEC-44) (from `list-picker-legacy` DEC-11)
A move event carries `{ id, fromListId, toListId, prevId, nextId }` (`null` at the ends).
- **Why:** it maps one-to-one onto the linked list, and a backend can persist the order from it
  (or compute a fractional rank) without trusting indexes that shift.
- **Consequences:** indexes, when a renderer wants them, come from the Snapshot.

## DEC-37 · One repository, an npm workspace of packages — Accepted (owner, 2026-11-22) (from `list-picker-legacy` DEC-12)
`packages/core`, `packages/vanilla`, then `packages/react` and `packages/angular`, each created by
the slice that first needs it, with one gate (`npm run verify`) over all of them.
- **Why:** the adapters change together with core; one repository keeps one plan, one CI and atomic
  changes across packages.
- **Consequences:** DEC-05's one-name-per-repository applies to the repository; package names on npm
  are chosen when the first one is published.

## DEC-38 · The engine finds elements by data attributes and applies drops itself — Accepted (owner, 2026-11-22; amended by DEC-43) (from `list-picker-legacy` DEC-13)
The drag engine (`createDrag(root, board)` in `@list-picker/vanilla`) finds cards by
`data-lp-card="<id>"` inside list containers `data-lp-cards="<listId>"`, and lists by
`data-lp-list="<id>"` dragged by a `data-lp-list-handle` inside them. On a drop it calls
`board.moveCard` (or `moveList`) and moves the dragged element to where the Placeholder was.
- **Why:** attributes work with any markup the user writes (DEC-32: no required classes or
  structure); moving the one element keeps the DOM and the model in step without re-rendering, and
  a renderer that redraws from the Snapshot (M3, M5, M6) simply overwrites it.
- **Consequences:** the user's markup must carry the attributes; the engine never creates cards,
  only the Clone and the Placeholder; if `moveCard` throws, the card goes back where it was.

## DEC-39 · `mount` builds the containers and follows the Board by id — Accepted (owner, 2026-11-23) (from `list-picker-legacy` DEC-14)
`mount(root, board, { renderList, renderCard })` in `@list-picker/vanilla` builds each list's
container (`data-lp-list`, `data-lp-cards`) and marks the Renderers' elements (`data-lp-list-handle`
on the list's, `data-lp-card` on each card's), then starts `createDrag`. On each `change` it
reconciles against the Snapshot by id: a Renderer runs once per list or card, kept elements are
moved, never redrawn.
- **Why:** the user writes only what a card and a list look like (DEC-32) and cannot get the
  attributes wrong; keyed updates keep the user's element state (focus, inputs) and make a drop,
  already applied by the engine (DEC-38), cost no DOM write.
- **Consequences:** the Renderer's element is the card itself, with no wrapper; content changes to a
  card are out of v1 (the Board has no update operation).

## DEC-40 · Keyboard moving: pick up, arrows, drop — Accepted (owner, 2026-11-23; amended 2026-11-23; amended by DEC-43) (from `list-picker-legacy` DEC-15)
On a focused card, Space picks it up; ↑ ↓ move it within its list, ← → to the neighbouring
list; Space drops; Esc puts it back where it was picked up. A list moves the same way by
its focused handle, with ← →. Each step is a real Board move.
- **Why:** the common pattern for accessible sortable lists, one card at a time like the pointer
  drag; it needs no multi-select, which PRODUCT keeps out of v1.
- **Consequences:** `mount` makes cards and handles focusable; the engine listens to `keydown` on
  `root` and moves the element itself (DEC-38); the move events are the same as for a drag.
- **Amended (owner, 2026-11-23):** Enter no longer picks up or drops; it activates the item
  (DEC-42), as on a button or a link. Space alone picks up and drops.

## DEC-41 · Live announcements in English by default, replaceable — Accepted (owner, 2026-11-23) (from `list-picker-legacy` DEC-16)
The engine announces pick up, moves, drop and cancel in an `aria-live` region, with short English
messages; a `messages` option replaces any of them.
- **Why:** a board should be usable with a screen reader without extra work; teams with other
  languages replace the text.
- **Consequences:** the one exception to "the library has no user-facing text of its own"
  (AGENTS); the default messages are part of the public behaviour, changed only with a note in the
  pull request.

## DEC-42 · The v1 API is complete before the first publish — Accepted (owner, 2026-11-23) (from `list-picker-legacy` DEC-17)
Before 1.0.0, the Board changes a list's or a card's value in place (`updateList`, `updateCard`;
the id never changes, so a list's display name is the app's own field), and `mount` redraws just
that item; `createDrag` and `mount` take `onActivate({ kind, id })` (a click that started no drag,
or Enter) and `canMove({ kind, id, toListId, beforeId })` (refused places are never shown or
applied). Drag start and end callbacks are left for a later 1.x.
- **Why:** 1.0.0 is the base of the React and Angular adapters: what an app commonly needs (rename,
  open a card, rules) must not change the API afterwards. A click on a card must open the app's
  modal, and the click ending a drag must not. Start and end callbacks only add API (CSS already
  sees `data-lp-dragging`), so they can come later without a break.
- **Consequences:** DEC-40 amended (Enter activates); M4 gains L4.8–L4.13 and a site published
  before the packages; the engine adds one capture-phase `click` listener on `root`.

## DEC-43 · The React adapter: hooks over core and the engine — Accepted (owner, 2026-11-25; the approach left to the agent) (from `list-picker-legacy` DEC-18)
`@list-picker/react` depends on `@list-picker/core` and `@list-picker/vanilla` (for `createDrag`),
with `react` `^18.3.0 || ^19.0.0` as a peer. It offers hooks, not components: `useBoard(board)`
returns the Board's Snapshot as React state (`useSyncExternalStore`; the Snapshot is the same object
until the Board changes), and `useListPicker(board, options)` attaches the engine to a root element
and returns the attributes each list, list handle, card container and card needs. The user's
components render the Snapshot; the engine finds them by those attributes (DEC-38).

The engine gains a framework-neutral option, `createDrag(root, board, { moveElements: false })`
(default `true`), for any renderer that draws from the Snapshot (React now, Angular in M6):
- a drop, a keyboard step and Esc change only the Board; the engine removes the Placeholder and the
  Clone, shows the item again where it was, and moves no element;
- a keyboard pick-up follows the item by id: while it lasts, the engine watches `root` for the
  renderer's commit, finds the item's element again, puts `data-lp-grabbed` and the focus back on
  it, and ignores the `focusout` the redraw causes; the pick-up's origin is kept by id;
- a Board change that removes the dragged item, or the list its Placeholder is in, cancels the drag.
- **Why:** the common shape of a framework adapter for a DOM library (`@dnd-kit/react` over
  `@dnd-kit/dom`): no separate DOM package, so the engine stays in vanilla and DEC-37 stands, and
  nothing published breaks (the option is additive). Hooks with attribute getters, as in other
  headless libraries (downshift, TanStack, react-aria), keep the markup the user's (DEC-32). React
  must own its DOM: an element the engine moves to another list is one React then fails to remove
  from its old parent (`NotFoundError` in the commit, which unmounts the app).
- **Consequences:** amends DEC-38 (a renderer that draws from the Snapshot sets `moveElements:
  false` instead of overwriting the engine's move) and DEC-40 (with it, the engine moves no element
  on a step). `mount` keeps the default and is dropped from a React bundle (`sideEffects: false`).
  The option ships in `@list-picker/vanilla` 1.1.0, before `@list-picker/react` 1.0.0. Tags name
  the package from now on (`vanilla-v1.1.0`, `react-v1.0.0`). A card moved to another list is a new
  component instance in React: its local state does not travel (the README says so).

## DEC-44 · The move event names its kind; a List's move has no lists — Accepted (owner, 2026-12-15, R-12 at #163)
Amends DEC-36: a move event is `{ kind, id, fromListId, toListId, prevId, nextId }`. `kind` is
`"card"` or `"list"`; for a List's move `fromListId` and `toListId` are `null`, and `prevId` and
`nextId` name Lists. A swap emits one event per card that moved, in an order a consumer can replay
with `moveCard(id, toListId, nextId)`.
- **Why:** core 1.0.0 shipped it so (its README and types; the swap since legacy's L4.24, L7.12
  here); DEC-36 didn't say it (#157's review).
- **Consequences:** the event's shape is 1.0.0's; changing it is a major version.

## DEC-45 · The Angular adapter: a signal and directives — Accepted (owner, 2026-12-24, M13's plan at #254; amended by DEC-46 and DEC-47)
`@list-picker/angular` depends on `@list-picker/core` and `@list-picker/vanilla` (for `createDrag`),
with `@angular/core` `^21.0.0 || ^22.0.0` as a peer (the majors Angular supports today: 22 active,
21 LTS), and is built from Angular 21.2, the range's floor (Angular supports an app on the same
version as a library's build, or newer). It starts at 0.1.0 (CONVENTIONS §7). It offers what DEC-43
gives React, in Angular's terms: `injectBoard(board)` returns the Board's Snapshot as a `Signal`,
and standalone directives mark the user's template: `[lpBoard]` on the root runs the engine with
`moveElements: false`, outside Angular's zone, and takes `[lpOptions]` (vanilla's options but
`moveElements`); `[lpList]`, `[lpListHandle]`, `[lpCards]` and `[lpCard]` set the engine's
attributes from an id. The user's template draws the Snapshot (`@for … track id`); the engine finds
it by those attributes (DEC-38).
- **Why:** directives are how Angular attaches behaviour to markup (Angular's CDK drag and drop
  does too), where React spreads getters; a signal is Angular's state, as `useSyncExternalStore`
  is React's, and change detection follows it, zoneless or not, while the drag's pointer moves
  run none. Angular must own its DOM, as React (DEC-43). Options in one input keep the README's
  options the same in all three adapters.
- **Consequences:**
  - The package is built by `ngc` in partial mode: one ESM file per source file, with the
    declarations an app's build links, in the same `dist` layout as core's and react's. Not
    ng-packagr's Angular Package Format (one bundled file per entry point, published from
    `dist/`): one entry point doesn't need it, and its tool brings about 200 MB of dependencies.
  - `@angular/compiler-cli` needs TypeScript 6.0, so the package has its own beside the root's 7,
    and what imports the compiler (the tests, the test page's linker) resolves it from the
    package; the root's `tsc` 7 still type-checks the sources, and the site keeps 7 for its check.
  - Tests run Angular's TestBed under Vitest in a project of the package's own, compiled by
    `@analogjs/vite-plugin-angular` (public), which the site uses too; Angular's own JIT transform
    for Vitest is a private API. The test page compiles ahead of time (esbuild with Angular's
    linker); the site with Analog's Vite plugin in Astro.
  - A card moved to another list is a new view: its component state does not travel (the README
    says so). No engine change is expected: DEC-43's option serves it.

## DEC-46 · Angular's peer starts at 21.2, the build's version — Accepted (owner, 2026-12-24, at #255)
Amends DEC-45: `@list-picker/angular`'s peer is `@angular/core` `^21.2.0 || ^22.0.0`, still built
from Angular 21.2.
- **Why:** Angular supports a library in an app on the version the library is built with, or
  newer; DEC-45's `^21.0.0` let in apps on 21.0 and 21.1, older than the build (#255's review).
  Building from 21.0 instead would need a third TypeScript: 21.0's and 21.1's compilers accept
  only 5.9. An app on 21 reaches 21.2 by a minor update, with no new major.
- **Consequences:** the README says Angular 21.2 or 22; L13.8's apps made by the Angular CLI
  are on 21.2 and 22.

## DEC-47 · Angular's tests run compiled by the package's `ngc` — Accepted (owner, 2026-12-24, in L13.2's session)
Amends DEC-45's tests: `@list-picker/angular`'s tests are compiled ahead of time by the package's
own `ngc` in full mode (`packages/angular/tsconfig.spec.json`), and Vitest runs the output, with
TestBed, in the package's project. Not by `@analogjs/vite-plugin-angular`.
- **Why:** Analog's plugin loads `@angular/build`, whose 21.2 accepts only TypeScript 5.9 and
  Vitest 4 (the repository has 6 for the compiler and Vitest 5); only 22's accepts Vitest 5. The
  compiled tests run the code an app's build makes, `ngc` type-checks their templates (a stub
  directive failed to compile), and it adds no dependency. Angular's JIT transform for Vitest
  stays out: a private API.
- **Consequences:** coverage maps the compiled code back to `src` by its inline source maps, so
  `test:coverage` includes the compiled folder (`packages/angular/coverage/spec`, gitignored);
  the compile runs when Vitest loads the project's config, in about a second. The site's Angular
  (L13.10) still plans Analog's plugin, with 22's `@angular/build`, checked in that slice.

---

## Proposed (waiting for the owner)
None.
