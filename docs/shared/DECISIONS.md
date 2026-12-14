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
projects; an existing project's entries keep their numbers.

---

## keel's decisions (DEC-01 to DEC-29)

## DEC-01 · Small slices, merged by pull request — Accepted (owner, 2026-11-22)
Every change is one slice from a `docs/PLAN.md`, one session, one pull request of at most 15 files and
400 lines (SESSION §0). The agent squash-merges it once CI is green and its review is clean (SESSION
§4); the owner can stop any merge with the `hold` label and reads the result in `git log main`.
- **Why:** small diffs stay reviewable, the plan keeps sessions from drifting, and every merge leaves
  one titled commit on `main`.
- **Consequences:** CI enforces the size and the title; a slice that won't fit is split before coding.

## DEC-02 · Any coding agent can work on the project — Accepted (owner, 2026-11-22)
The instructions live in agent-neutral files: `AGENTS.md` (`CLAUDE.md` imports it), skills in
`.agents/skills/`, and the rules that must always hold as CI checks. `.claude/hooks/` repeat them
earlier for Claude Code only.
- **Why:** the workflow must not depend on one tool.
- **Consequences:** a rule that matters gets a CI check, not only a hook or a sentence.

## DEC-03 · YAGNI, KISS and test-first — Accepted (owner, 2026-11-22)
Build only what the current slice needs, test first, and add a mechanical check only when a real
mistake shows it is needed.

## DEC-04 · Nothing reaches main except a merged pull request — Accepted (owner, 2026-11-22)
No agent commits or pushes to `main`, force-pushes a branch under review, or merges around a red
check.
- **Why:** with merges automated, the pull request is the only record of what changed and why.
- **Consequences:** protect `main` (pull requests only, CI required) when the GitHub plan allows it;
  GitHub Free cannot protect a private repository's branches, so `guard-git.py` blocks it in Claude
  Code and the CI job `main-via-pr` flags it for any agent.

## DEC-05 · One name per component, `list-picker-<role>`, in every tool — Accepted (owner, 2026-11-22)
Each repository's name (`list-picker`) is also its local folder and the name of its project in every
provider (hosting, error tracking, analytics, builds) and in alerts. A new component is
`list-picker-<role>`, with a role noun that will not need renaming (`site` for a public site, `web`
only for a web version of an app).
- **Why:** outside the code host the organization is not shown, so a bare `site` or `admin` says
  nothing in a terminal tab, an alert or a provider's project list, and global names are often taken,
  which would give a component a second name.
- **Consequences:** a hostname or slug a provider forces differently is noted in that repository's
  README "Config".

---

## This project's decisions (from DEC-30)

## DEC-30 · What carries over from list-picker before keel — Accepted (owner, 2026-12-14)
list-picker is redone on keel in its own repository, with its code where it is (REWRITE §6, "The
code stays"; owner, 2026-12-13): L6.1 (#138) brought keel's process over the tree, and the clone
in `labs/list-picker` is the reference. What it had settled, in three lists:
- **Stand:**
  - its product decisions, renumbered: DEC-06 to DEC-18 are DEC-31 to DEC-43, in the same order and
    words (each heading ends "(from DEC-nn)"; the milestones they name are the old ones: Angular,
    their M6, is M8). The docs cite the new numbers from the M6 plan, STATE and the code from L6.2
    and L6.3;
  - the code as it is: `core` 1.0.0, `vanilla` 1.1.0 and `react` 1.0.0, with their tests, the
    benchmark and the trace (`bench/`) and the playground; it is not ported (REWRITE §6);
  - PRODUCT's language and invariants, the decision records `docs/decisions/0001` and `0002`, and
    every trap in GOTCHAS (each is about code or tools still used);
  - the stack: Node 26, one npm workspace, TypeScript 7, Biome, Vitest with happy-dom, Playwright;
  - npm: the `@list-picker` org on the owner's account, MIT, a tag per package (DEC-43), the
    versions continuing (REWRITE §4);
  - PLAN's "Later" list, as ideas for a later milestone's planning.
- **Overridden:**
  - its process decisions: DEC-01 to DEC-04 are keel's (the same words), and DEC-05 too (the same
    rule, now keel's DEC-05);
  - SESSION, PLAN, STATE and the CI jobs `title`, `review`, `size`, `frozen` and `secrets`: keel's
    (L6.1), its `checks` job required on `main` with `gate` (owner, 2026-12-14);
  - L5.8, the held publish: L6.8 releases vanilla 1.1.0 and react 1.0.0 with a changelog per
    package (REWRITE §4), L6.9 shows React's install once it works, and it closes #120;
  - the Vite site: keel's Astro site (`docs/SITE.md`) in M7, with list-picker's current look as its
    design (no Claude Design brief; owner, 2026-12-13);
  - the milestones: M6 is the redo on keel, M7 the Astro site, M8 the Angular adapter (ROADMAP's old
    M6).
- **Dropped:**
  - the full text of the done slices: HISTORY keeps a line each, and `labs/list-picker` the rest;
  - keel's `scripts/check-pack.ts`: the project's `check-packed.ts` already checks the packed
    packages against their READMEs;
  - the local branch `wip/site-adjustments`, once M7's site has what it holds (the owner deletes
    it with `labs/list-picker`).
- **Why:** a published library whose code works keeps its code, its address and its versions; what
  the redo changes is the process and the site, and the old numbers would collide with keel's
  DEC-01 to DEC-29.
- **Consequences:** keel's rule that an existing project keeps its numbers gives way here: the redo
  starts the register as a new project would. A slice relying on a "Stand" line cites DEC-30.

## DEC-31 · The model is doubly linked lists with an id index — Accepted (owner, 2026-11-22) (from DEC-06)
The Board is a doubly linked list of Lists and each List a doubly linked list of Cards. Each linked
list keeps a `Map<id, Node>` next to it, so find, insert before/after, remove and move are all O(1).
- **Why:** the lab's theory: with a node in hand, a move is a few pointer changes, with no index
  arithmetic and no recomputing positions. The Index removes the O(n) search a bare linked list has
  when the drag starts from an `id` or an element.
- **Consequences:** every operation keeps the Index and the links in step (PRODUCT invariants);
  renderers that need arrays read a Snapshot. Whether it is faster than arrays is measured, not
  assumed: the real cost of a board is usually layout, not splicing.

## DEC-32 · Headless: the user renders every card and list — Accepted (owner, 2026-11-22) (from DEC-07)
The library ships containers, the Clone and the Placeholder, and no visual style. The user passes
their own Renderer for cards (and lists), with its own behaviour.
- **Why:** `list-picker-js` fixed the markup and the styles, which made it rigid.
- **Consequences:** no default theme in v1; the demo styles live in the demo only. State the user
  may style is exposed as attributes or classes (e.g. dragging, drop target), never as inline styles
  the user must fight.

## DEC-33 · Drag with a clone and a placeholder, in the normal flow — Accepted (owner, 2026-11-22) (from DEC-08)
On drag start the card is cloned; the Clone follows the pointer and the original's place is held by
a Placeholder of the same size. Over a List the Placeholder goes before or after the card under the
pointer, or at the end below the last card. Cards stay in the document flow, so nothing recomputes
sizes or positions. Drop moves the node in the model and emits the move event (or calls the
callback).
- **Why:** the browser already stacks elements; the 2017 version positioned every card absolutely
  and recomputed `top` and `height` after each change.
- **Consequences:** the engine reads layout only when it must and moves the Clone with `transform`
  inside `requestAnimationFrame` (no layout thrashing).

## DEC-34 · Vanilla first, then React and Angular — Accepted (owner, 2026-11-22) (from DEC-09)
`core` (no DOM) and the drag engine are plain TypeScript with no dependencies. The vanilla adapter
ships first; React and Angular adapters come after v1 as thin layers over the same core and engine.
- **Why:** one implementation of the behaviour, tested once; adapters only bind it.
- **Consequences:** `core` exposes an event emitter of its own and a Snapshot, so frameworks can
  subscribe and render arrays; nothing in `core` or the engine imports a framework.

## DEC-35 · Pointer Events, not the HTML5 drag-and-drop API — Accepted (owner, 2026-11-22) (from DEC-10)
The engine listens to `pointerdown`/`pointermove`/`pointerup` with pointer capture.
- **Why:** the native API has no touch support and almost no control over the drag image; Pointer
  Events cover mouse, touch and pen with one code path.
- **Consequences:** the engine owns the threshold, the Clone, auto-scroll and Esc to cancel.

## DEC-36 · The move event names neighbours, not indexes — Accepted (owner, 2026-11-22) (from DEC-11)
A move event carries `{ id, fromListId, toListId, prevId, nextId }` (`null` at the ends).
- **Why:** it maps one-to-one onto the linked list, and a backend can persist the order from it
  (or compute a fractional rank) without trusting indexes that shift.
- **Consequences:** indexes, when a renderer wants them, come from the Snapshot.

## DEC-37 · One repository, an npm workspace of packages — Accepted (owner, 2026-11-22) (from DEC-12)
`packages/core`, `packages/vanilla`, then `packages/react` and `packages/angular`, each created by
the slice that first needs it, with one gate (`npm run verify`) over all of them.
- **Why:** the adapters change together with core; one repository keeps one plan, one CI and atomic
  changes across packages.
- **Consequences:** DEC-05's one-name-per-repository applies to the repository; package names on npm
  are chosen when the first one is published.

## DEC-38 · The engine finds elements by data attributes and applies drops itself — Accepted (owner, 2026-11-22; amended by DEC-43) (from DEC-13)
The drag engine (`createDrag(root, board)` in `@list-picker/vanilla`) finds cards by
`data-lp-card="<id>"` inside list containers `data-lp-cards="<listId>"`, and lists by
`data-lp-list="<id>"` dragged by a `data-lp-list-handle` inside them. On a drop it calls
`board.moveCard` (or `moveList`) and moves the dragged element to where the Placeholder was.
- **Why:** attributes work with any markup the user writes (DEC-32: no required classes or
  structure); moving the one element keeps the DOM and the model in step without re-rendering, and
  a renderer that redraws from the Snapshot (M3, M5, M6) simply overwrites it.
- **Consequences:** the user's markup must carry the attributes; the engine never creates cards,
  only the Clone and the Placeholder; if `moveCard` throws, the card goes back where it was.

## DEC-39 · `mount` builds the containers and follows the Board by id — Accepted (owner, 2026-11-23) (from DEC-14)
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

## DEC-40 · Keyboard moving: pick up, arrows, drop — Accepted (owner, 2026-11-23; amended 2026-11-23; amended by DEC-43) (from DEC-15)
On a focused card, Space picks it up; ↑ ↓ move it within its list, ← → to the neighbouring
list; Space drops; Esc puts it back where it was picked up. A list moves the same way by
its focused handle, with ← →. Each step is a real Board move.
- **Why:** the common pattern for accessible sortable lists, one card at a time like the pointer
  drag; it needs no multi-select, which PRODUCT keeps out of v1.
- **Consequences:** `mount` makes cards and handles focusable; the engine listens to `keydown` on
  `root` and moves the element itself (DEC-38); the move events are the same as for a drag.
- **Amended (owner, 2026-11-23):** Enter no longer picks up or drops; it activates the item
  (DEC-42), as on a button or a link. Space alone picks up and drops.

## DEC-41 · Live announcements in English by default, replaceable — Accepted (owner, 2026-11-23) (from DEC-16)
The engine announces pick up, moves, drop and cancel in an `aria-live` region, with short English
messages; a `messages` option replaces any of them.
- **Why:** a board should be usable with a screen reader without extra work; teams with other
  languages replace the text.
- **Consequences:** the one exception to "the library has no user-facing text of its own"
  (AGENTS); the default messages are part of the public behaviour, changed only with a note in the
  pull request.

## DEC-42 · The v1 API is complete before the first publish — Accepted (owner, 2026-11-23) (from DEC-17)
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

## DEC-43 · The React adapter: hooks over core and the engine — Accepted (owner, 2026-11-25; the approach left to the agent) (from DEC-18)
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

---

## Proposed (waiting for the owner)
None.
