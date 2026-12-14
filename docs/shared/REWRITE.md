# list-picker · the rewrite

list-picker redoes `list-picker` (`../../labs/list-picker` from `list-picker`) on keel.

The previous repository is a **reference only** (AGENTS.md): read it before re-deciding anything it
settled, never edit it, and never copy its code without the test-first loop of the current slice.
This file is the order of the work until the rewrite is done (§7).

## 1. Survey it first
Before the first milestone's plan (SESSION §7), one session reads `list-picker` whole and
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
"What carries over from `list-picker`", proposed by the agent and accepted (or delegated) by
the owner, in three lists:
- **Stand:** what the old repository settled and the new plan doesn't mention. It holds as it is,
  as a line of this decision; a slice that relies on it cites DEC-30.
- **Overridden:** what the new plan decides differently, listed so the old way isn't revived.
- **Dropped:** what the new project won't do (a feature, a dependency, a workaround for a bug since
  fixed), with the reason in a few words.

The old process decisions are left out: keel's own (DEC-01 to DEC-29) replace them, and one that
differs goes to "Overridden". An old decision whose reasons a line can't hold becomes a decision
of its own after DEC-30, ending "(from `list-picker` DEC-nn)". Changing any of them later
takes a new decision, as for any other.

## 3. Lessons move with their source
- A trap kept goes to this project's `docs/GOTCHAS.md` ending "(from `list-picker`)", once
  its versions are checked: a trap of a version no longer used is dropped.
- A plan entry that ports an old slice names it (`list-picker X1.4`): its session reads that
  slice's pull request and code for what worked, then writes the code again, test first, to this
  project's ARCHITECTURE and CONVENTIONS.
- An old slice too large for this project's limit is split in the plan, not ported whole.

## 4. Versions continue
What `list-picker` published keeps its names and its version line: a package last published at
`1.2.0` is next published at `1.2.1`, `1.3.0` or `2.0.0`, never again at `0.1.0` (a published
version can't be reused; a new package's `0.1.0` is for one never published). Each published
package's changelog is carried over whole, and its new entries continue it. A breaking change to
what users call is a major version, as for any release.

## 5. The old plan's open items
Each open item of the survey goes to a milestone of the new plan or to the decision's "Dropped"
(§2): none stays only in the old repository.

## 6. Same repository or a new one
Chosen before the scaffold ran (`scaffold.py --help`, `--previous`):
- **A new repository:** the old one stays as it is, and the owner archives it on GitHub once the
  new one has shipped what it shipped.
- **The same repository**, when its address matters (links, stars, a package's `repository`
  field): `list-picker` is a second clone of it, and the first slice's pull request brings
  the scaffold's files in, on a slice branch of the first clone, in one of two ways:
  - **The code is redone:** the old tree is removed first (`git rm -r -q .`), then the scaffold
    writes.
  - **The code stays** (a published library whose code works): `scaffold.py --force` writes over
    the tree; the code, its tests and the files keel doesn't have are untouched. Then each file in
    git's diff goes one of five ways:
    1. **Keel's version:** the hooks, `CLAUDE.md`, SESSION, the pull request template, the plan
       viewer, keel's `scripts/check-*`. A project script keel's replaced goes with the CI job that
       called it; a keel script that duplicates one of the project's is left out until a slice
       chooses.
    2. **Merged, the project's content kept in keel's file:** `.gitignore`, `.agents/protected.json`
       (its lists), `.agents/gate.json` (its fast checks), `ci.yml` (the project's live `gate` job
       replaces keel's commented one; keel's `checks` job replaces the old check jobs), the shared
       skills (a lesson the project added stays), AGENTS.md (the project's text plus keel's
       reference paragraph), the shared README (keel's rows added).
    3. **Back from `main`**, until the docs slices bring each into keel's shape against a scaffold
       run into an empty folder: README, PRODUCT, DECISIONS (renumbered by §2), ROADMAP,
       ARCHITECTURE, CONVENTIONS, GOTCHAS.
    4. **Keel's shape now**, because keel's CI checks them: STATE keeps its last three sessions,
       PLAN only its open slices, and each done slice becomes a line of HISTORY (the full text
       stays in `list-picker`).
    5. **The project's version until its own slices:** its site and Pages workflow come back from
       `main`, and the template's `site/` files are removed (`git clean -fd site`).

    Code that stays isn't ported (§3): it keeps its tests and its history.

  That pull request takes the place of OWNER_PLAN's initial commit (`main` already has its history),
  so nothing is pushed to `main` directly; it is over the size limit by nature, and the owner waives
  it with `oversized-ok`. When the rewrite is done, the second clone is deleted.

## 7. Done
The rewrite is done when the decision (§2) is accepted, every open item (§5) is placed, and the
new project has shipped what the old one had. Then `list-picker` is archived or deleted
(§6); this file stays as the record of how the project began.
