# How a session runs

One session works on **one slice** in **one repository** and ends with one pull request, or on a run
of slices one after another up to the level the owner gives (§4 "Levels"). Follow the steps in
order.

## 0. Slices
A slice is an entry in a repository's `docs/PLAN.md`: **one endpoint, one screen or one acceptance
criterion**, never a whole feature.

**Size limit:** a slice's pull request changes **at most 15 files and 400 lines** (added + removed).
Lockfiles, the drawn plan (`docs/plan/plan.json`), generated files and the `size_excluded` globs of
`.agents/protected.json` don't count, and a renamed file counts once, with the lines it changed. CI
enforces it (`scripts/check-pr-size.py`); the generated files are reviewed by the gate instead,
which fails when one is stale (`scripts/check-generated.py`). Plan a slice at about two-thirds of
the limit (10 files, 270 lines), so the review's fixes still fit. A slice that won't fit is split in
`docs/PLAN.md` with the owner before coding. The owner may waive the limit for one pull request with
the `oversized-ok` label; an agent never adds it.

**Status** (as written on `main`). `docs/PLAN.md` holds only what is still to do; CI checks it
(`scripts/check-docs.py`).
- `next`: the one slice to work on now; one per repository at most.
- `waiting (<ids>)`: the slices and decisions in "Depends on" that are not done or accepted yet.
- `waiting: owner (<what>)`: something only the owner gives (an account, a design, an answer).
- `paused (<why>)`: started or planned, then put aside by the owner; it resumes on their word.
- **Done:** the slice's own pull request removes its entry from `docs/PLAN.md` and adds one line
  to `docs/HISTORY.md`, so both reach `main` with the merge.
- **Flipping to `next`:** the first slice in the plan's order whose dependencies are all done
  (slices, in the owning repository's `docs/HISTORY.md`) or accepted (decisions); none ready, none
  flips. The done slice's pull request flips it; when nothing did (a dependency done in another
  repository, a decision accepted, the owner's answer), the session that starts it does, on its
  branch. CI runs the check on `main` too, so two merges that each flipped one turn it red.

**Entry template.** Never start coding a slice whose entry is incomplete: complete it and ask the
owner to confirm.

```markdown
### X1.6 · Short name               <- X = the repository's slice prefix; milestone.number
- **Status:** next | waiting (X1.4) | waiting: owner (the logo) | paused (why)
- **Goal:** one sentence: what someone can do afterwards.
- **Depends on:** slice ids and decisions (DEC-nn).
- **In scope:** the behaviours, as a short list.
- **Out of scope:** what a reader might expect but this slice does not do.
- **Public API:** what the slice adds to or changes in a package's `src/index.ts` (names and
  signatures). "None" when it changes nothing there.
- **Acceptance criteria:** numbered, observable; each becomes at least one test.
- **Files:** the files it expects to add or change, docs included (PLAN, HISTORY, STATE and any
  other doc it changes); an estimate; over 15 → split it. A slice with an interaction (a drag, a
  gesture, a form) counts a UI test (browser or simulator) and a round of review fixes in its
  estimate; a slice that starts a workspace or a package counts each of its build files (every
  config, the linter's, `.gitignore`, the package's CHANGELOG).
- **References:** design screens, decisions, docs sections.
- **Review:** owner (why). Only when the owner reviews the pull request before the merge (§4
  "Levels"); otherwise leave the line out.
```

## 1. Start
1. `git switch main && git pull` in every repository of the project.
2. Read the repository's `AGENTS.md`, `docs/STATE.md`, `docs/PLAN.md` (in Claude Code, the
   SessionStart hook prints the handoff and the current slice's goal), the slice entry, the
   repository's `docs/CONVENTIONS.md`, and whatever the entry references. Read `PRODUCT.md`,
   `DECISIONS.md` and the packages' public API (`src/index.ts`) for what the slice touches.
3. Read the code nearest to what you will change and match it. After a context summary, do this
   again: if what you were told disagrees with the files on disk, the files win.
4. `git fetch`: if `origin/slice/<id>-…` exists, continue that branch: its review comments (§5), or
   its merge (§4.4) when the pull request is open and only waiting for it.
5. Check the dependencies. A proposed decision or an unfinished slice dependency: stop and ask the
   owner (in a level, first skip to a slice that needs neither, §4 "Levels"), unless the owner
   delegated that decision (DECISIONS.md).
6. Restate the goal, scope and acceptance criteria in a few lines and wait for the owner's go
   (unless already given; a level gives it, §4 "Levels").
7. Branch `slice/<id>-<short-name>` from `main`.

## 2. Build
1. **Public API first** when the slice changes it: write the exported types and signatures and the
   README example that uses them, and check them against the entry.
2. **Test first** (`tdd` skill): one acceptance criterion, one failing test, the least code that
   passes. Then the next criterion.
3. Only what the entry asks (YAGNI). Ideas go to the "Later" list in `docs/PLAN.md`; defects found
   outside the scope go to `docs/STATE.md` "Known issues".
4. Wiring (routes, navigation, i18n, module dependencies, configuration) belongs to the slice that
   adds the feature.
5. Blocked (missing decision, design gap, slice too big, a rule that contradicts a higher document):
   stop and ask (in a level, first skip to a slice that is not blocked, §4 "Levels"). Never
   improvise a product decision; one the owner delegated is decided, not improvised (DECISIONS.md).
6. A hard bug or a check failing for no clear reason: the `diagnosing-bugs` skill.

## 3. Verify
1. The repository's gate passes (`AGENTS.md` "Commands"). When the slice adds a module or a
   cross-module import, run it once from a fresh clone, so stale build output cannot hide a missing
   build step.
2. Every acceptance criterion has a test that was seen red, and coverage stays at or above the
   floor (`docs/CONVENTIONS.md` §5; the gate checks it).
3. Run it once live (curl for an API; simulator or browser for a client; the binary for a CLI).
   For a page or a screen, check its first render and its console before any scripted input.
4. The size check passes: `scripts/check-pr-size.py main`.
5. Review in a fresh context: a reviewer that did not write the slice (a fresh subagent, not a fork,
   given the entry and the diff without your summary; or a new session) runs the repository's
   `list-picker-code-review` skill. Fix what it finds, or list it under "Deviations and proposals".
   Fixes that add more than about 50 lines of code get a second fresh reviewer: nobody else has read
   them. Record who reviewed and the findings in the pull request's Review section; CI checks it
   (`scripts/check-pr-review.py`).
6. Run the `retro` skill; its proposals go in the pull request, never applied without the owner.
   The moment the owner accepts one, it gets a line in the hub's `docs/shared/RETRO.md`: in this
   pull request when it is open in the hub, otherwise in a `docs/retro` pull request in the hub
   right after.
7. Update the docs on the branch: `docs/STATE.md` (what exists, known issues, and the "Last session"
   handoff: this slice's entry on top, the oldest dropped past three, never fewer than three once
   HISTORY has three slices), `docs/PLAN.md` (this slice's entry removed, the next one flipped to
   `next`, "Later"), `docs/HISTORY.md` (this slice's line), `docs/GOTCHAS.md` (new traps).

## 4. Pull request and merge
Nothing reaches `main` except a squash-merged pull request (DEC-04). Its title becomes the commit on
`main`, so `git log main` is the list of merged slices.

1. Commit on the slice branch, never on `main`, and only once the gate (§3.1) has exited 0 on what
   it commits: the hook's fast gate before a commit runs only quick checks, so a commit chained
   after a red gate goes through. A short imperative subject; a body saying what changed, why and
   how it was verified.
2. `git push -u origin <branch>`. Never push to `main`; never force-push a branch with an open pull
   request (add commits). Never rename or delete the branch of an open pull request: GitHub closes
   the pull request either way (its rename too). A new name means a new pull request that links the
   old one.
3. Open the pull request: `gh pr create --base main --title "<type>(<id>): <name>" --body-file
   <filled .github/pull_request_template.md>`. The title follows Conventional Commits with the slice
   id as scope (`feat(X1.2): sign in with email`; types `feat`, `fix`, `refactor`, `perf`,
   `test`, `docs`, `build`, `ci`, `chore`, `revert`). The name is imperative and starts in
   lowercase; the rest is written normally, so acronyms and names keep their case
   (`fix(X2.1): keep API errors in RFC 9457`). No final period. CI checks it.
4. `gh pr checks <n> --watch`, then merge when **all** of these hold:
   - every check is green (a red one is fixed on the branch and step 4 starts again);
   - every `list-picker-code-review` finding is fixed, or listed under "Deviations and proposals";
   - no `hold` label, no review requesting changes, no unanswered comment (§5);
   - a pull request that changes what only the owner decides (`PRODUCT.md`, a decision's status, the
     roadmap or another slice's entry, beyond the flip to `next`, marking a slice the owner blocks
     `waiting: owner` and the drawn plan's step statuses), or whose entry says `Review: owner`, has
     the owner's explicit ok, in the session or as an approval (a delegated decision has it: the
     owner's words, quoted in it with where they were said).

   Merge with `gh pr merge <n> --squash --delete-branch`. Never `--admin`, never a merge commit or
   a rebase merge.
5. `git switch main && git pull`, and check that the slice is in `docs/HISTORY.md` on `main`; when
   the merge deploys (a site, a store build), check that the deploy run is green too, not only the
   pull request's checks.
6. Start §1 again with the next slice of the level the owner gave, without waiting at §1.6, until a
   stop below.

**Levels.** The owner says how far a run goes: a slice ("do the next slice"), a feature (the slices
of one ROADMAP item: "do <feature>"), a milestone ("do M<n>") or a phase (several milestones, when
the ROADMAP groups them). The agent runs §1 to §4 slice after slice, merging each one itself, and
stops only:
- **at the end of the level:** with the merged links, and a local test script: the few commands the
  owner runs on their machine to see what landed (run it, open this, try that);
- **at a "Your decision":** a choice only the owner makes (product, a proposed or open decision, an
  owner prerequisite, an entry that is incomplete or contradicts a higher document); first skip to
  the next slice in the plan's order that needs none, if the level has one. A call the owner
  delegated ("you decide") is not a stop: the agent decides it and records it
  `Accepted (delegated by the owner)` (DECISIONS.md);
- **at an entry marked `Review: owner`:** its pull request is opened and waits for the owner's ok
  before the merge, as does one that changes what only the owner decides (§4.4);
- **at a red it cannot fix:** a check still red after a real attempt, or a review asking for
  changes;
- **before anything outward or irreversible:** publishing a package, a release or a deploy to
  production, sending anything to a person or an outside service beyond the slice's own push and
  pull request and the owner's private plan page (below), deleting data, a repository or a branch
  someone else pushed, changing a provider's or GitHub's settings;
- **when the owner says stop,** or adds `hold` to a pull request.

Each stop says why, in the summary's "Your decision" when the owner has to act. A context summary
does not end the run: after it, §1.3 again, then carry on. Each run adds one line to the hub's
`docs/shared/RUNS.md`: in its last slice's pull request when the run ends at its level in the hub,
otherwise in a `docs/runs` pull request in the hub ("Docs-only changes" below). The last slice's
retro (§3.6) says what could have run in parallel.

The drawn plan (the hub's `docs/plan/plan.json`) keeps up: in a milestone's view, a step whose
first slice starts is `doing`, one whose slices are all merged is `done`, in that slice's pull
request when it is in the hub, otherwise with the run's line in RUNS.md; the home view's step for
the milestone is `doing` from its first slice and `done` at its close (§7). When the agent can
publish a private page for the owner (in Claude, an artifact), it mirrors `docs/plan` there at the
end of each level and after drawing a milestone (§7): the viewer without its document skeleton,
with `plan.json` beside it. The first publish adds the page's link to `docs/plan/README.md`; the
repository stays the source.

Only the owner adds the `oversized-ok` and `hold` labels. In Claude Code,
`.claude/hooks/guard-git.py` blocks pushes and commits to `main`, a commit while the fast gate
(`.agents/gate.json`) fails, force-pushes and non-squash merges; in CI, the `main-via-pr` job turns
`main` red for any commit that did not come from a merged pull request.

**Docs-only changes** (accepting a decision, a plan change the owner asked for): branch
`docs/<topic>` in the repository that owns the file (shared docs: the hub), title
`docs(<topic>): <what>`, same flow.

## 5. Review comments
Before the merge, on the same branch: fix each comment with new commits, re-run §3 for what changed,
push, and reply to each comment with what was done. After the merge, a comment becomes a fix in a
new pull request (or a slice in `docs/PLAN.md`); `main` is never rewritten.

## 6. Hotfix
A defect on `main` that cannot wait for the plan. The owner asks: "hotfix: <what is broken>".
1. §1 steps 1–3. Reproduce the defect, then restate it (how to reproduce, the probable cause, the
   intended fix) and wait for the owner's go. A hard one: the `diagnosing-bugs` skill.
2. Branch `fix/<short-name>` from `main`.
3. A test that reproduces the defect, seen red; then the smallest fix that turns it green. No
   refactoring or other changes alongside.
4. §3 in full: urgency skips no check.
5. §4, with the title `fix(<id>): <what>`, where `<id>` is the slice that introduced the defect, or
   `fix(<topic>): <what>` when none did. In `docs/STATE.md`, the "Last session" handoff, and the
   item removed from "Known issues" if it was there.

**Revert first** when the fix is not quick: branch `fix/revert-<short-name>`, `git revert <sha>` of
the merge that caused it (squash merges have one parent), title `revert(<id>): <what>`, §3 and §4.
The real fix follows as a hotfix or a slice.

## 7. Milestones
A milestone is planned before its first slice and closed after its last one, both in the hub, both
through a docs pull request that merges only after the owner's explicit ok.

**Plan** ("plan M<n>"; "grill me on <idea>" first, with the `grilling` skill, when the idea is still
open):
1. Read `PRODUCT.md`, `DECISIONS.md`, `ROADMAP.md` and every repository's
   `docs/STATE.md`.
   A rewrite surveys the previous repository first (`REWRITE.md` §1–§2).
2. Split M<n> into slices for all repositories together (§0): ordered by feature, each entry
   complete, with its dependencies and expected files. In each repository, the first slice ready is
   `next`.
3. Draw M<n> in the hub's `docs/plan/plan.json` (its README has the format): a view of level
   `milestone`, its key in lowercase letters (`payments`), one step per feature (per slice when the
   milestone is small), at most 10, each with what changes and what the owner decided or has to
   decide. The home view's step for M<n> (added if missing) opens it. Then
   `scripts/check-plan.py docs/plan/plan.json`.
4. One pull request per repository: `docs/plan-m<n>`, title `docs(M<n>): plan the slices`, the hub's
   with the `ROADMAP.md` map and order and the drawn view. A plan that departs from a written rule
   (a shared doc, a check, a decision) says so as a "Your decision" in its pull request, never
   only in its text. Mirror the plan on the owner's page (§4, "Levels") so they see it drawn, and
   wait for their ok.

**Close** ("close M<n>", once every M<n> slice is in `docs/HISTORY.md` on `main`):
1. Check M<n> against `ROADMAP.md`: what was promised, what landed, what moved to a later milestone.
   An undone slice stops the close: ask the owner.
2. Read `docs/shared/RETRO.md` first: every line still there is an accepted proposal that has not
   landed, and leads the list (a `deferred` one only when its milestone has come). Then gather the
   Retro sections of every pull request merged since the last close, in each repository (slices,
   fixes and docs alike): the proposals not in RETRO.md, the ones that repeat (a "repeats R-nn"
   raises that line's rank), the "Known issues" still open.
3. Branch `docs/close-m<n>` in the hub, title `docs(M<n>): close the milestone`. The pull request
   lists the summary, the backlog and the gathered proposals ranked most severe first, and the next
   milestone's open decisions and prerequisites. `ROADMAP.md` marks M<n> `done (<today>)`, and the
   plan its step `done`. Apply no proposal. The owner answers each gathered one: accepted (a line
   in RETRO.md before the merge), deferred (a line marked `deferred`) or declined (nothing).
4. After the owner's ok and the merge, each accepted proposal is its own pull request in the
   repository it changes, which removes its line from RETRO.md (a sibling's: a `docs/retro` pull
   request in the hub right after); then "plan M<n+1>".

## 8. Precedence
When documents disagree, the higher one wins; report the conflict. If the slice entry contradicts a
higher document, stop and ask.
1. `PRODUCT.md`
2. `DECISIONS.md` (accepted)
3. the design references (`docs/ARCHITECTURE.md` "Design references"), when the project has them
4. the packages' public API (`src/index.ts`)
5. the repository's `AGENTS.md` and `docs/ARCHITECTURE.md`
6. the repository's `docs/CONVENTIONS.md`
7. the slice entry
8. skills

`docs/STATE.md` and `docs/GOTCHAS.md` are facts about the code, not rules.
