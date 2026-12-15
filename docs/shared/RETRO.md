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

Next id: R-25

| Id | Proposal | File | Status | From |
|---|---|---|---|---|
| R-01 | When the hook blocks a command, nothing in it runs; the block message says so, and GOTCHAS records it | the hooks (keel); docs/GOTCHAS.md | accepted (2026-12-15); the hooks' part upstream (keel) | list-picker#133 |
| R-02 | The code-review skill tells the fresh reviewer to remove only the files it creates | the code-review skill | upstream (keel) | list-picker#138 |
| R-03 | `check-pr-review.py` refuses "(pending)" as a review | scripts/check-pr-review.py | upstream (keel) | list-picker#147 |
| R-04 | Commit only when `verify` exits 0: the fast gate runs only lint and types | SESSION §4.1 | upstream (keel) | list-picker#136 |
| R-05 | Lines of at most 100 characters in Markdown, as a written rule and a check (after a cleanup) | CONVENTIONS; check-docs.py (keel) | accepted (2026-12-15); the check upstream (keel) | list-picker#155 |
| R-06 | A rewrite's plan pull request fits the size limit: a compact plan.json, or the plan out of the size check | docs/plan/README.md, check-pr-size.py | upstream (keel) | list-picker#148 |
| R-07 | After adding an operation to a property test, measure the rarest outcome over a few runs | docs/CONVENTIONS.md §5 | accepted (2026-12-15) | list-picker#160 |
| R-08 | GOTCHAS: macOS's automatic scroll bars hide the scrollbar test's difference | docs/GOTCHAS.md | deferred (M8: the engine's first browser test) | list-picker#140 |
| R-09 | The release check runs `npm run bench` against record 0001 | ROADMAP M11's release slice | deferred (M11: the release) | list-picker#161 |
| R-10 | GOTCHAS: the clipboard's promise doesn't settle under fake timers | docs/GOTCHAS.md | accepted (2026-12-15) | list-picker#123 |
| R-11 | CONVENTIONS §5 says when an internal helper is tested directly | docs/CONVENTIONS.md §5 | accepted (2026-12-15) | list-picker#157 |
| R-12 | A decision that amends DEC-36: the move event's `kind`, and the `null` lists of a List move | docs/shared/DECISIONS.md | accepted (2026-12-15) | list-picker#157 |
| R-13 | Test what can break, not what the framework already guarantees | the tdd skill or CONVENTIONS §5 | deferred (M10: React) | list-picker#117 |
| R-14 | GOTCHAS: a timer moved into a React effect runs on every render; guard the effect | docs/GOTCHAS.md | deferred (M10: React) | list-picker#129 |
| R-15 | GOTCHAS: when `verify` fails with no visible cause, keep its log (`tee`) | docs/GOTCHAS.md | accepted (2026-12-15) | list-picker#116 |
| R-16 | Rename a pull request's branch only through GitHub's rename API | SESSION §4 | upstream (keel) | list-picker#150 |
| R-17 | A plan that contradicts a written keel rule is an explicit "Your decision" | SESSION §7 | upstream (keel) | list-picker#163 |
| R-18 | The DECISIONS header's numbering rule has an exception for a redo in the same repository | the DECISIONS template | upstream (keel) | list-picker#139 |
| R-19 | REWRITE §6: the old clone's protected.json blocks the restart; the owner runs the removal | REWRITE §6 | upstream (keel) | list-picker#147 |
| R-20 | The scaffold writes no OWNER_PLAN.md for a same-repository rewrite | scaffold.py | upstream (keel) | list-picker#147 |
| R-21 | keel's lib module: biome.json leaves out `.agents` and `docs/plan`; LICENSE and the .gitignore entries | keel's lib module | upstream (keel) | list-picker#138 |
| R-22 | The skeleton slice's plan counts the build files | SESSION §0 or keel's first-slice entry | upstream (keel) | list-picker#151 |
| R-23 | The plan README lists the steps' `review` field | docs/plan/README.md | upstream (keel) | list-picker#148 |
| R-24 | The shared README has no CONTRACT row for a single-repository lib | docs/shared/README.md | upstream (keel) | list-picker#138 |
