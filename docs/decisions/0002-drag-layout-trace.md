# 0002 · No forced layout per pointer move: a trace of real drags

- **Status:** Accepted (2026-11-23, in `list-picker-legacy`; carried over by DEC-30 and measured
  again on the rewrite in L9.18, 2026-12-17). It records a measurement; the engine is unchanged.

## Context
AGENTS forbids a layout read after a style write in the same frame, in a `pointermove` handler above
all, and DEC-33 moves the Clone with `translate` inside `requestAnimationFrame`. Record 0001 found
the model's cost tiny next to layout, so the claim that a drag forces no layout per pointer move is
the one that matters, and PRODUCT asks for it to be measured. Legacy measured it on its engine; the
rewrite's engine is new code, so it is measured again.

## Method
`npm run trace` builds the packages, then `bench/drag-trace.ts` serves the repository with a static
server of its own and opens the browser tests' demo page (`e2e/board.html`) in the installed Chrome
(Playwright, headless, 1100×900, real scrollbars). It records a `devtools.timeline` trace of five
drags, each 60 pointer steps: a card within To do, a card into Doing, a card into the empty Done, a
card to the bottom of To do resting 1.5 s near its edge (auto-scroll), and a list by its title.

A layout (`Layout`) or style recalculation (`UpdateLayoutTree`) on the renderer's main thread that
falls inside a JavaScript task was forced by that script. The script counts them inside each
`pointermove` dispatch (`EventDispatch`) and each animation-frame callback (`FireAnimationFrame`),
and totals every layout. It fails if it finds no `pointermove` dispatch or no animation frame, so a
wrong thread cannot read as zero (seen: a filter on a wrong event type throws), and if a drag did
not land where its comment says (read from the Board after each drag), so a press that misses a
card cannot shrink the run. Call sites were read once by adding the
`disabled-by-default-devtools.timeline.stack` category (not part of `npm run trace`).

Machine: Apple M4 Pro, macOS 27.0.1, Node 26.13.1, Chrome 159.0.8154.107, Playwright 1.65.1.

## Results
Three runs, identical:

| Inside | Count | Forced layouts | Forced style recalcs |
|---|---|---|---|
| `pointermove` dispatch | 335 | 0 | 0 |
| animation-frame callback | 328 | 2 | 17 |

All layouts on the main thread: 19 per run.

- **`pointermove`: zero,** as in legacy (333 – 335 dispatches, 0 and 0). The handlers store the
  pointer; the drag start reads the item's box before it writes.
- **Animation frames, by call site:** both layouts and 12 of the recalcs are forced by
  auto-scroll's `scrollTop` write, which comes after `place()` moves the Placeholder (GOTCHAS: the
  write order and scroll anchoring). The other 5 recalcs are forced by the frame's first read,
  `elementFromPoint`.
- **Legacy's frames forced 12 layouts and 34 recalcs:** its page, its board and its drags differ,
  so the two runs are not comparable beyond the `pointermove` claim.

## Decision
Keep the engine as it is: the claim (no forced layout per pointer move) holds on the rewrite.

## Consequences
- Repeat it with `npm run trace` after changing the engine's frame loop; it is not part of the gate
  (a trace is slow and its counts depend on the browser).
- Auto-scroll's scroll write is the one call site that forces layout in this run; the order that
  costs it is kept on purpose (GOTCHAS).
