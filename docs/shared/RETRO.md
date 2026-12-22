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

Next id: R-32

| Id | Proposal | File | Status | From |
|---|---|---|---|---|
| R-31 | CONVENTIONS §7's release procedure ends with what comes after the publish: `npm whoami` before it, `CHECK_PACK_FROM=npm node scripts/check-pack.ts` once the 404s are over, the `<package>-v<version>` tags on `gitHead` | `docs/CONVENTIONS.md` | accepted (2026-12-22) | list-picker#228 |
