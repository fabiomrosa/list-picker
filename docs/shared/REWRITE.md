# list-picker · the rewrite

list-picker redoes `list-picker-legacy` (`../list-picker-legacy` from `list-picker`) on keel.

The previous repository is a **reference only** (AGENTS.md): read it before re-deciding anything it
settled, never edit it, and never copy its code without the test-first loop of the current slice.
This file is the order of the work until the rewrite is done (§7).

## 1. Survey it first
Before the first milestone's plan (SESSION §7), one session reads `list-picker-legacy` whole and
lists, in the description of the hub's plan pull request:
- its decisions (`docs/shared/DECISIONS.md`, `docs/decisions/`), one line each;
- its traps (`docs/GOTCHAS.md`), and the conventions a test or a check enforces;
- what it shipped: the released versions of each package or app, and where they are published;
- what it left open: the slices planned and not done, the retro proposals not landed, the known
  bugs;
- what the owner asks of the new project that it doesn't have.

Nothing is copied yet: the survey feeds the decision below.

## 2. One decision: what carries over
The hub's plan pull request adds one decision to `DECISIONS.md`, the project's first (DEC-30),
"What carries over from `list-picker-legacy`", proposed by the agent and accepted (or delegated) by
the owner, in three lists:
- **Stand:** what the old repository settled and the new plan doesn't mention. It holds as it is,
  as a line of this decision; a slice that relies on it cites DEC-30.
- **Overridden:** what the new plan decides differently, listed so the old way isn't revived.
- **Dropped:** what the new project won't do (a feature, a dependency, a workaround for a bug since
  fixed), with the reason in a few words.

The old process decisions are left out: keel's own (DEC-01 to DEC-29) replace them, and one that
differs goes to "Overridden". An old decision whose reasons a line can't hold becomes a decision
of its own after DEC-30, ending "(from `list-picker-legacy` DEC-nn)". Changing any of them later
takes a new decision, as for any other.

## 3. Lessons move with their source
- A trap kept goes to this project's `docs/GOTCHAS.md` ending "(from `list-picker-legacy`)", once
  its versions are checked: a trap of a version no longer used is dropped.
- A plan entry that ports an old slice names it (`list-picker-legacy X1.4`): its session reads that
  slice's pull request and code for what worked, then writes the code again, test first, to this
  project's ARCHITECTURE and CONVENTIONS.
- An old slice too large for this project's limit is split in the plan, not ported whole.

## 4. Versions continue
What `list-picker-legacy` published keeps its names and its version line: a package last published at
`1.2.0` is next published at `1.2.1`, `1.3.0` or `2.0.0`, never again at `0.1.0` (a published
version can't be reused; a new package's `0.1.0` is for one never published). Each published
package's changelog, if it has one, is carried over whole, and its new entries continue it. A
breaking change to what users call is a major version, as for any release.

## 5. The old plan's open items
Each open item of the survey goes to a milestone of the new plan or to the decision's "Dropped"
(§2): none stays only in the old repository.

## 6. Same repository or a new one
Chosen before the scaffold ran (`scaffold.py --help`, `--previous`). Either way the project starts
from keel's scaffold, as a new one would: the old code is a reference, ported test-first (§3), even
when it is published and works.
- **A new repository:** the old one stays as it is, and the owner archives it on GitHub once the
  new one has shipped what it shipped.
- **The same repository**, when its address matters (links, stars, a package's `repository`
  field): `list-picker-legacy` is a second clone of it. On a slice branch of the first clone, from
  an up-to-date `main`, the first slice removes the old tree: `git rm -r -q .`, then
  `git clean -fdxq`, which deletes the untracked and ignored files too (uncommitted work is lost
  here; it stays in the second clone). Until then the first clone runs the old tree's hooks: when
  they block the removal (list-picker's: a read-only rule from an earlier try matched the first
  clone after a folder rename), the owner runs the removal and the scaffold from their own terminal
  (`!` in Claude Code). The scaffold then writes into the empty folder, and the first slice fixes
  what an empty tree can't run yet:
  - **The required checks:** when `main` requires `gate`, it uncomments the `gate` job in
    `.github/workflows/ci.yml` with one step, `scripts/check-docs.py` (in the hub also
    `scripts/check-plan.py docs/plan/plan.json`); the skeleton slice puts back the setup steps
    and the gate command.
  - **A deployed site:** it deletes the deploy workflow the scaffold wrote (the lib module's
    `pages.yml`), so the live site stays as last deployed; the site's milestone brings it back
    from keel.
  - **The numbers:** the scaffold writes milestone 0 and slice `L0.1` (PLAN, STATE,
    README, the plan's home view); they go on after the old ones instead, so a pull request title
    never repeats one in the history, and the skeleton becomes the next free slice.

  That pull request takes the place of OWNER_PLAN's initial commit (`main` already has its history),
  so nothing is pushed to `main` directly; it is over the size limit by nature, and the owner waives
  it with `oversized-ok`. The packages it removes need no changelog line (`check-changelog.py`).
  When the rewrite is done, the second clone is deleted.

## 7. Done
The rewrite is done when the decision (§2) is accepted, every open item (§5) is placed, and the
new project has shipped what the old one had. Then `list-picker-legacy` is archived or deleted
(§6); this file stays as the record of how the project began.
