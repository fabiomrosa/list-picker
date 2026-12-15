# Roadmap

## The end goal
<!-- One paragraph: what "launched" means. -->

## How to use this plan
- Each repository's `docs/PLAN.md` holds the full entries of its open slices and their status; the
  done ones are lines in its `docs/HISTORY.md`. Slice ids start with the repository's prefix:
  `L` (list-picker). This file is the map, the prerequisites and the order; `docs/plan/` draws the map,
  step by step (its README).
- Only the current milestones have slices. A later milestone is split into slices for all
  repositories together, with the owner, before its first slice starts: ordered by feature, with its
  prerequisites, and every entry with its expected files.
- A slice is one session and one small pull request (SESSION §0).
- The map and its order change only with the owner, through a docs pull request (the drawn plan's
  step statuses follow the slices: SESSION §4, "Levels").
- A milestone is planned before its first slice and closed after its last (SESSION §7); its heading
  then reads `M<n> · Name · done (YYYY-MM-DD)`.

## M7 · Foundations
The rewrite on keel starts here (REWRITE.md): M0 to M6 are the old repository's, in `git log`
and in `list-picker-legacy`. L7.1 replaced the old tree with keel's scaffold; the docs' "slice
0.1" (CONVENTIONS, SITE, `.agents/gate.json`) is L7.2.
<!-- Per repository: the runnable skeleton, CI gate, the contract pipeline. -->

| Repository | Slices |
|---|---|

## Prerequisites (only the owner can do these)
<!-- Accounts, credentials, approvals. Id them P1, P2… and name the slice that needs each. -->

## Later milestones (split when they start)

## Recommended order (one session at a time)

## Open decisions (see DECISIONS.md)
| Id | Question | Status | Needed by |
|---|---|---|---|
