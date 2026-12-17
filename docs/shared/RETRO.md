# Retro backlog

The retro proposals the owner accepted that have not landed yet (SESSION §3.6, §7). A proposal
starts in a pull request's Retro section (the `retro` skill). The moment the owner accepts it, in
any repository, before or after the merge, it gets a line here; the pull request that applies it
removes the line. Declined proposals never get one; `git log` keeps the ones done.

- **Status:** `accepted (YYYY-MM-DD)`; `deferred (M<n>: why)` when the owner moves it to a
  milestone, flipped back to `accepted` when that milestone starts; `upstream (keel)` when it
  changes a file the project takes from keel (SESSION, a shared skill, a hook, a check): it is
  applied in keel, and the line leaves when the project updates from keel.
- **From:** the pull request that proposed it, `<repo>#<n>`.
- **Ids** are never reused: whoever adds a line takes the next id and bumps it here.

Next id: R-29

| Id | Proposal | File | Status | From |
|---|---|---|---|---|
| R-09 | The release check runs `npm run bench` against record 0001 | ROADMAP M11's release slice | deferred (M11: the release) | list-picker#161 |
| R-13 | Test what can break, not what the framework already guarantees | the tdd skill or CONVENTIONS §5 | deferred (M10: React) | list-picker#117 |
| R-14 | GOTCHAS: a timer moved into a React effect runs on every render; guard the effect | docs/GOTCHAS.md | deferred (M10: React) | list-picker#129 |
| R-26 | `check-pr-width.py` also reads the comments a pull request adds to `.ts` files | keel's check-pr-width.py | upstream (keel) | list-picker#185 |
| R-27 | `check-docs.py` also fails when STATE's "Last session" keeps fewer than three entries, once HISTORY has three slices | keel's check-docs.py | upstream (keel) | list-picker#208 |
| R-28 | A benchmark or trace checks that its scenario happened, not only that it measured something | docs/CONVENTIONS.md §5 | accepted (2026-12-17) | list-picker#208 |
