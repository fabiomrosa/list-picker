# list-picker architecture

A layered library in one npm workspace: a pure model at the bottom, a DOM drag engine on top of it,
and thin adapters on top of both. Behaviour is written and tested once, in the lower layers;
adapters only bind it to a UI layer (DEC-34, DEC-37).

## Stack
Exact versions are pinned in the root `package.json`.
- **Language:** TypeScript 7, `strict` plus `noUncheckedIndexedAccess` and
  `exactOptionalPropertyTypes`, ES modules (`nodenext`), target ES2024. Node 26 (npm 11).
  `packages/angular` also has TypeScript 6.0 among its own dev dependencies, nested beside the
  root's 7: Angular's compiler needs it (DEC-45). So does `site/`, for its Angular 22.
- **Workspace:** npm workspaces, packages under `packages/`. The root `tsconfig.json` type-checks
  every package's `src` and `test`, `scripts/`, `bench/`, `e2e/` and the tools' configs; each
  package's `tsconfig.json` extends it to build its `src`.
- **Tests:** Vitest 5 with V8 coverage. `fast-check` for the model's property tests (L7.5),
  `happy-dom` for the engine (M8), `@testing-library/react` in `happy-dom` for the React hooks
  (M10), Angular's TestBed in `happy-dom` for angular, in a Vitest project of its own whose
  tests the package's `ngc` compiles first (DEC-47), and Playwright for the browser tests (L8.2).
- **Format and lint:** Biome 2.
- **Build:** `tsc` per package, to ESM plus type declarations in `dist/`; angular's by Angular's
  `ngc` (21.2) in partial mode, the same layout with the declarations an app's build links.
- **Site:** keel's Astro template in `site/`, the workspace's last (M12); its own tsconfig, checked
  by the root's `tsc` after `astro sync` (the `.astro` files' frontmatter is not: GOTCHAS). Its
  Angular, with angular's source, is compiled ahead of time by Analog's Vite plugin
  (`site/tsconfig.angular.json`, L13.10). Its test pages (`site/src/test-pages/`) are built for its
  tests, not deployed.

## Modules
| Package | Owns | May depend on |
|---|---|---|
| `packages/core` | The doubly linked list and its Index, the Board, Move, the event emitter, the Snapshot (L7.4 to L7.12). No DOM. | nothing |
| `packages/vanilla` (M8, M9) | The drag engine over the user's markup (DEC-38) and the vanilla mount (DEC-39) | `core` |
| `packages/react` (M10) | Hooks over `core` and the engine (DEC-43) | `core`, `vanilla`'s engine; `react` as a peer |
| `packages/angular` (M13) | A signal and directives over `core` and the engine (DEC-45) | `core`, `vanilla`'s engine; `@angular/core` as a peer |
| `site/` (M12) | The documentation site (docs/SITE.md) | the packages' READMEs |

Each package is created by the first slice that needs it. If the engine must be shared by the
framework adapters without the vanilla mount, it splits into its own package then, not before.

## Request flow
A call on the Board (L7.6 to L7.12) changes the linked lists and their Indexes, then emits its event
(L7.9); a renderer reads the Snapshot.

A drag (`packages/vanilla`'s `createDrag`, DEC-38): `pointerdown` on a card, or on a list's
`[data-lp-list-handle]` (the list then moves among its siblings, by `board.moveList`), captures the
pointer;
past 4 px the item is hidden, its Clone appended to `root` and a Placeholder put in its place.
Each `pointermove` stores the position; one animation frame reads what is under the pointer, then
writes the Clone's `translate`, moves the Placeholder to the drop target, then scrolls a container
whose edge the pointer is near; frames go on while it rests there. The release calls
`board.moveCard` with the Placeholder's list and next card, which emits the move event, then puts
the card where the Placeholder was and removes the Clone. Esc and `pointercancel` end the drag
with nothing moved, the pointer capture given back.

A React board (`packages/react`, DEC-43): `useBoard` subscribes the component to the Board's
`change` and returns the Snapshot; the component draws it with the attributes `useListPicker`'s
getters give, and its root's ref starts `createDrag` with `moveElements: false`. A drop or a
keyboard step then only changes the Board; React draws the move in its commit, and the engine finds
a picked-up item's new element by id (a `MutationObserver` on `root`) to put the focus back on it.

An Angular board (`packages/angular`, DEC-45): `injectBoard` gives the component the Snapshot as a
signal; its template draws it (`@for … track id`), marked by `[lpList]`, `[lpListHandle]`,
`[lpCards]` and `[lpCard]`. `[lpBoard]` on the root starts `createDrag` with `moveElements: false`
once rendered (`afterRenderEffect`), outside Angular's zone, and again on another Board. A drop or
a keyboard step changes the Board; the signal schedules Angular's redraw, and the engine finds the
picked-up item's new element by id, as in React. A key pressed before that redraw finds the DOM a
step behind, so with `moveElements: false` the engine steps from the Board's order (L13.13).

## Persistence
None. The library holds the order in memory and reports changes through events; the user persists.

## Configuration
Options passed to the constructor or the adapter; no environment. An invalid option (a missing
container, a duplicate `id`) throws an `Error` with a plain message, never fails silently.

## Security
The user's data never goes through `innerHTML`; Renderers return elements. No network access.

## External providers
None. GitHub for the code and CI; npm for publishing (M11).

## Design references
None: the library is headless (DEC-32). The site's look is in `site/` (M12).
