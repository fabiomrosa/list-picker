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
wrong thread cannot read as zero (seen: a filter on a wrong event type throws).

Machine: Apple M4 Pro, macOS 27.0.1, Node 26.13.1, Chrome 159.0.8154.107, Playwright 1.65.1.

## Results
Three runs, identical:

| Inside | Count | Forced layouts | Forced style recalcs |
|---|---|---|---|
| `pointermove` dispatch | 333 | 0 | 0 |
| animation-frame callback | 208 | 4 | 24 |

All layouts on the main thread: 15 per run.

- **`pointermove`: zero,** as in legacy (333 – 335 dispatches, 0 and 0). The handlers store the
  pointer; the drag start reads the item's box before it writes.
- **Animation frames: the auto-scroll drag accounts for 2 layouts and 11 recalcs.** Without it
  (a run with the other four drags only) the frames force 2 layouts and 13 recalcs, at most about
  one per drag: consistent with legacy's first-frame read (`elementFromPoint` after the drag start's
  writes). The scroll write after `place()` needs a fresh layout (GOTCHAS: the write order and scroll
  anchoring).
- **Fewer than legacy's 12 layouts and 34 recalcs** in frames: the demo page's To do list is short
  (it scrolled about 60 px), where legacy's Backlog was tall. It is not a faster engine.

## Decision
Keep the engine as it is: the claim (no forced layout per pointer move) holds on the rewrite.

## Consequences
- Repeat it with `npm run trace` after changing the engine's frame loop; it is not part of the gate
  (a trace is slow and its counts depend on the browser).
- Auto-scroll still costs a forced layout per frame while it scrolls, by the frame order GOTCHAS
  records.
