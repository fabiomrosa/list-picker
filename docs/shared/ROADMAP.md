# Roadmap

## The end goal
v1 is a published vanilla library and a demo board: `core` with the linked-list model, the drag
engine with Clone and Placeholder, the vanilla adapter, and a written answer to the lab's question
(do linked lists make the board simpler and faster than arrays?), backed by a benchmark. React and
Angular adapters follow v1.

## How to use this plan
- `docs/PLAN.md` holds the full entries of the slices and their status. Slice ids start with the
  repository's prefix: `L` (list-picker). This file is the map, the prerequisites and the order.
- Only the current milestones have slices. A later milestone is split into slices with the owner
  before its first slice starts: ordered by feature, with its prerequisites, and every entry with its
  expected files.
- A slice is one session and one small pull request (SESSION §0).
- The plan changes only with the owner, through a docs pull request.
- A milestone is planned before its first slice and closed after its last (SESSION §7); its heading
  then reads `M<n> · Name · done (YYYY-MM-DD)`.

## M0 · Foundations · done (2026-11-22)
The npm workspace with `packages/core` empty, TypeScript strict, format, lint, tests with coverage,
build, and the gate in CI.

| Repository | Slices |
|---|---|
| `list-picker` | L0.1 runnable skeleton |

## M1 · Core model · done (2026-11-22)
The doubly linked list with its Index, the Board, moves, events, the Snapshot, property tests of the
PRODUCT invariants, and a benchmark against arrays. No DOM in `core`; a local playground page draws
the model and grows with every slice; the owner checks it in the browser at the end of M1.

| Repository | Slices |
|---|---|
| `list-picker` | L1.1 → L1.2 → L1.3 → (L1.4 ∥ L1.5 → L1.6 → L1.7) → L1.8 → L1.9 → L1.10 → L1.11 |

## M2 · Drag engine · done (2026-11-23)
`@list-picker/vanilla`'s drag engine over the user's markup (DEC-35, DEC-38): pointer down and
threshold, the Clone moved with `transform` in `requestAnimationFrame`, the Placeholder before or
after the card under the pointer or at the end of a list, drop into `Board.moveCard`, Esc and
`pointercancel` to cancel, browser tests, auto-scroll at the edges, dragging lists. The playground
becomes draggable at L2.4.

| Repository | Slices |
|---|---|
| `list-picker` | L2.1 → L2.2 → L2.3 → L2.4 → L2.5 → L2.6 → L2.7 → L2.8 |

## M3 · Vanilla adapter and demo · done (2026-11-23)
`mount(root, board, { renderList, renderCard })` draws a Board from the user's Renderers into the
DEC-38 containers, starts the drag engine and follows Board changes by id (DEC-39); the playground
becomes the demo board; a recorded trace shows no forced layout per pointer move (decision 0002).

| Repository | Slices |
|---|---|
| `list-picker` | L3.1 → L3.2 → L3.3 → L3.4 |

## M4 · v1 release · done (2026-11-24)
Keyboard moving for cards and lists (DEC-40), live announcements with overridable English defaults
(DEC-41), the two M3 known issues fixed, a README per package, the lab write-up in the root README,
the rest of the v1 API (DEC-42: changing values, activating, move rules; plus a card's neighbours and
swapping two cards, for the owner's playlist), the site with docs, the
demo and a live board on the home, and the first npm publish.

| Repository | Slices |
|---|---|
| `list-picker` | L4.1 → L4.2 → L4.3 → L4.4 → L4.5 → L4.6 → L4.7 → L4.8 → L4.9 → L4.10 → L4.11 → L4.12 → L4.13 → L4.14 → L4.15 → L4.16 → L4.17 → L4.18 → L4.19 → L4.20 → L4.21 → L4.22 → L4.23 → L4.24 → L4.25 → L4.26 |

## Prerequisites (only the owner can do these)
- **P1** · The GitHub repository `list-picker`, `main` pushed, labels and squash settings
  (OWNER_PLAN §0). Done.
- **P2** · The npm account and package names (DEC-37). Done: `@list-picker/core` and
  `@list-picker/vanilla` (the owner's `list-picker` npm org), published from the owner's account
  in L4.26 (2026-11-24, `1.0.0`, tag `v1.0.0`).
- **P3** · The license of the packages. Done: MIT (left to the agent by the owner, 2026-11-23).
- **P4** · GitHub Pages turned on for the repository (Settings → Pages → Source: GitHub Actions).
  Needed by L4.12.

## M5 · React adapter
Hooks over core and the engine (DEC-43): the engine first learns to leave the DOM to a renderer
(a pointer drop, then the keyboard), then `@list-picker/react` turns the Board into React state and
attaches the engine; a React demo on the site, a README and its page, the site's demos switcher,
the Board saving its order (vanilla and React) and the demos' code; and the first publish (vanilla
1.1.0, then react 1.0.0). The publish, L5.8, moved to M6 as L6.8 and L6.9 (DEC-30). M5 closes with
M6: that close gathers the Retro sections of M5's pull requests (#111 to #137) with M6's (SESSION
§7).

| Repository | Slices |
|---|---|
| `list-picker` | L5.1 → L5.2 → L5.3 → L5.4 → L5.5 → L5.6 → L5.7 → L5.9 → L5.10 → L5.11 → L5.12 → L5.13 → L5.14 → L5.15 |

## M6 · On keel
The redo of the process on keel, the code where it is (DEC-30, `docs/shared/REWRITE.md`): keel's
process over the tree, the code citing the renumbered decisions, the docs in keel's sections, and
the held publish, with a changelog per package.

| Repository | Slices |
|---|---|
| `list-picker` | L6.1 → L6.2 → L6.3 → L6.4 → L6.5 → L6.6 → L6.7 → L6.8 → L6.9 |

## Later milestones (split when they start)
- **M7 · The Astro site.** keel's site (`docs/SITE.md`) with list-picker's current look: the Vite
  site moves to `site-vite/` and keeps deploying, then the package pages, the home with the live
  board, about, the demos (board and player, vanilla and React, with saving), the playground, and
  the swap, and keel's CONVENTIONS §8 (the site), left out of L6.5 until then. Planned when M6
  closes; the owner tests each page before it merges.
- **M8 · Angular adapter.**

## Recommended order (one session at a time)
L6.2 to L6.9 in order; the owner publishes after L6.8's merge, before L6.9. Then M7, then M8.

## Open decisions (see DECISIONS.md)
| Id | Question | Status | Needed by |
|---|---|---|---|
| – | None open | – | – |
