# 0001 · Linked lists against arrays for the board model

- **Status:** Accepted (owner, 2026-11-22, in `list-picker-legacy`; carried over by DEC-30 and
  measured again in L7.13, 2026-12-15). It records a measurement; DEC-31 stands.

## Context
DEC-31 chose doubly linked lists with an id Index for the Board, on the theory that a move is then a
few pointer changes instead of index arithmetic and array shifting. PRODUCT asks that performance
claims be measured. This measures the model only; the DOM and layout cost belong to the engine
(M8, M9, and the drag's trace in record 0002).

## Method
`npm run bench` (`bench/run.ts`) times the same 2000 seeded random card moves (within and across
lists, before a random card or to the end) on:
- the `Board` from `@list-picker/core`: linked lists, the card-to-list map, validation, events (no
  listeners) and the Snapshot's invalidation, as shipped;
- `ArrayBoard` (`bench/array-board.ts`): plain arrays with `findIndex` and `splice`, and a
  card-to-list map, so finding a card's list is O(1) too. The cost left is the work inside a list.

Each sample builds a fresh board outside the timing. Both sides warm up for about 100 ms, then 40
rounds alternate which side runs first; the result is the median. A plain Node runner rather than
`vitest bench`, because every sample needs a fresh board built outside the timing.
`bench/array-board.test.ts` (in the gate) checks, for all three shapes, that both boards return the
same results (no-op moves included) and end in the same order, so they do the same work.

Machine: Apple M4 Pro, 24 GB, macOS 27.0.1, Node 26.13.1. Ids are short strings; no listeners.
Three runs:

| Board (lists × cards per list) | Linked list (µs/move) | Arrays (µs/move) | Arrays / linked |
|---|---|---|---|
| 10 × 10 | 0.141 – 0.155 | 0.119 – 0.122 | 0.8 – 0.9× |
| 10 × 100 | 0.192 – 0.197 | 0.386 – 0.401 | 2.0 – 2.1× |
| 20 × 500 | 0.217 – 0.223 | 1.447 – 1.487 | 6.5 – 6.9× |

**Against the first measurement:** `list-picker-legacy` measured this at L1.11: 0.10, 0.14 and
0.18 µs, and 1.2×, 2.9× and 8.0×. The same runner on legacy's code at each step shows where it
changed. Legacy matches the first measurement up to L4.23. From L4.24 (`swapCards`) it matches
this one: 0.15, 0.19 and 0.22 µs. L4.24 made every move go through `#emitMoves`, which wraps it in
a tuple and builds its events with two `map`s and a spread, where L4.23 built one array and two
closures. Putting L4.23's single-move emit back inside L4.24, and nothing else, brings 10 × 10
back to 0.10 µs: that path costs about 0.05 µs, a third of a small board's move. This rewrite
keeps 1.0.0's code, so it measures the same.

## Decision
Keep the linked-list model (DEC-31). From 10 to 500 cards per list (50× longer), a linked-list move
gets about 1.5× slower (likely memory and cache; the work itself is O(1)), while an array move gets
about 12× slower (`findIndex` and `splice` are O(n)). Arrays are about 20% faster on lists of 10
cards (0.8 – 0.9×), the linked list about 2× faster at 100 and 6.5× at 500.

## Consequences
- The theory holds for the model, but the absolute numbers are tiny: the slowest case is 1.5 µs
  per move, and a drag makes one move per drop. For a UI the cost that matters is layout and
  rendering (the engine), not the model; the linked list's other gains are the API (a position is
  "before this card", as the DOM's `insertBefore` and DEC-36's events say) and the invariants it
  makes explicit.
- The gap matters for long lists and bulk work: replaying many moves from a server, scripted
  reorders.
- The events' overhead since L4.24 decides the small boards. A single move could emit without
  `#emitMoves`' arrays; PLAN's Later holds it, measured by this benchmark.
- Not measured: memory per card, `snapshot()` (O(n) after each change), other machines and
  engines, long ids.
