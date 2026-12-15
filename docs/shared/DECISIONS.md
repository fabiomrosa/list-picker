# Decisions

The register of product and cross-project decisions. Accepted entries are binding for every
repository. The statuses:
- **Proposed:** the agent's recommendation, waiting for the owner; until accepted, a slice that
  depends on one stops and asks.
- **Accepted (owner, YYYY-MM-DD):** the owner decided.
- **Accepted (delegated by the owner, YYYY-MM-DD):** the owner left the call to the agent ("you
  decide"); the entry quotes the owner's words, says where they were said (the session's date, or
  the pull request or comment link), and gives the agent's reasons. It binds like any accepted one,
  and the owner can supersede it at any time. A delegation is the owner's own message about that
  question, product ones included: it covers only that question, never a whole level, a later
  decision or a stop for something outward or irreversible (SESSION §4 "Levels").
- **Superseded by DEC-nn.**

Only the owner accepts a decision, directly or by delegating it. Never edit an accepted decision;
supersede it with a new entry and mark the old one "Superseded by DEC-nn".

**Numbers.** DEC-01 to DEC-29 are keel's: the process every project shares, which a keel update may
extend in that range; a project never edits them, and one of its own that overrides a keel decision
says "Supersedes DEC-nn (keel)". This project's decisions start at DEC-30, proposed ones too: add
an entry with the next free number under "Proposed", with the decision, why, and consequences; once
accepted, it moves to "This project's decisions" with its number. These ranges are for new
projects; an existing project's entries keep their numbers.

---

## keel's decisions (DEC-01 to DEC-29)

## DEC-01 · Small slices, merged by pull request — Accepted (owner, 2026-12-15)
Every change is one slice from a `docs/PLAN.md`, one session, one pull request of at most 15 files and
400 lines (SESSION §0). The agent squash-merges it once CI is green and its review is clean (SESSION
§4); the owner can stop any merge with the `hold` label and reads the result in `git log main`.
- **Why:** small diffs stay reviewable, the plan keeps sessions from drifting, and every merge leaves
  one titled commit on `main`.
- **Consequences:** CI enforces the size and the title; a slice that won't fit is split before coding.

## DEC-02 · Any coding agent can work on the project — Accepted (owner, 2026-12-15)
The instructions live in agent-neutral files: `AGENTS.md` (`CLAUDE.md` imports it), skills in
`.agents/skills/`, and the rules that must always hold as CI checks. `.claude/hooks/` repeat them
earlier for Claude Code only.
- **Why:** the workflow must not depend on one tool.
- **Consequences:** a rule that matters gets a CI check, not only a hook or a sentence.

## DEC-03 · YAGNI, KISS and test-first — Accepted (owner, 2026-12-15)
Build only what the current slice needs, test first, and add a mechanical check only when a real
mistake shows it is needed.

## DEC-04 · Nothing reaches main except a merged pull request — Accepted (owner, 2026-12-15)
No agent commits or pushes to `main`, force-pushes a branch under review, or merges around a red
check.
- **Why:** with merges automated, the pull request is the only record of what changed and why.
- **Consequences:** protect `main` (pull requests only, CI required) when the GitHub plan allows it;
  GitHub Free cannot protect a private repository's branches, so `guard-git.py` blocks it in Claude
  Code and the CI job `main-via-pr` flags it for any agent.

## DEC-05 · One name per component, `list-picker-<role>`, in every tool — Accepted (owner, 2026-12-15)
Each repository's name (`list-picker`) is also its local folder and the name of its project in every
provider (hosting, error tracking, analytics, builds) and in alerts. A new component is
`list-picker-<role>`, with a role noun that will not need renaming (`site` for a public site, `web`
only for a web version of an app).
- **Why:** outside the code host the organization is not shown, so a bare `site` or `admin` says
  nothing in a terminal tab, an alert or a provider's project list, and global names are often taken,
  which would give a component a second name.
- **Consequences:** a hostname or slug a provider forces differently is noted in that repository's
  README "Config".

---

## This project's decisions (from DEC-30)

## DEC-30 · What carries over from `list-picker-legacy` — Accepted (owner, 2026-12-15)
list-picker is redone from zero on keel (owner, 2026-12-14; `docs/shared/REWRITE.md`). Its
previous version, `list-picker-legacy` (this repository at L5.15, `6d83cbe`, with the uncommitted
`wip/site-adjustments`), is a reference: read before re-deciding what it settled, its code ported
test-first.
- **Stand:**
  - The product: PRODUCT's language and invariants (L7.2 brings PRODUCT back).
  - Its product decisions, DEC-06 to DEC-18, as DEC-31 to DEC-43, each ending "(from
    `list-picker-legacy` DEC-nn)" (L7.2).
  - What npm has: `@list-picker/core` 1.0.0 and `@list-picker/vanilla` 1.0.1, MIT, in the owner's
    `@list-picker` org. Their public API is the rewrite's floor: removing or changing any of it is a
    major version (REWRITE §4).
  - What was built and never published is the target of M8 to M10: `moveElements: false`, a
    keyboard pick-up surviving a redraw, Esc's refocus, README's saving section; the React adapter.
  - The traps of GOTCHAS, and the macOS scroll-bar trap of the first try (`fa52815`), each brought
    by the slice that touches its area, its versions checked.
  - The stack keel's lib module leaves open: TypeScript strict, Biome, Vitest with fast-check,
    Playwright.
  - The technical records 0001 (linked lists against arrays) and 0002 (the drag's layout trace),
    with the slices that redo their measures (L7.13, M9).
- **Overridden:**
  - The process: keel's DEC-01 to DEC-29 replace the old DEC-01 to DEC-05 and the old CI jobs.
  - The code: rewritten test-first, not carried (owner, 2026-12-14). The first try, keel's process
    over the old code (#138 to #145), was replaced by L7.1.
  - The Vite site: keel's Astro site template, with the look of `wip/site-adjustments` (M12).
  - The milestones go on from M7; Angular (legacy's M6, the first try's M8) is M13.
  - The held publish (the old L5.8, #120, #146): the rewrite's release (M11).
- **Dropped:**
  - The text of the old done slices: it stays in their pull requests and `git log`.
  - `wip/site-adjustments` as code: it is M12's visual reference only.
  - The playground that drew the model in M1: core is checked by its tests; keel's site brings a
    playground page (M12).
- **The open items (REWRITE §5):**
  - PLAN's "Later" ideas stay ideas for a milestone's planning. Its two bugs (the focus lost after
    an outside Board change; Esc reaching the page's other handlers) and the keyboard's two
    `setTimeout` that outlive `destroy()` go to M9.
  - The Retro sections of M5's and M6's pull requests (#111 to #146) were never gathered: M7's
    close reads them, and what still applies goes to keel or to RETRO.md.
  - "A check in real Safari and Firefox before each publish" (#113) goes to M11.
- **Why:** the owner's decision to redo the project from zero, with the old one as a reference only.
- **Consequences:** every port names the old slice it reads (REWRITE §3); M7 is the first milestone,
  and keel's K6 comes between M7 and M8.

---

## Proposed (waiting for the owner)
