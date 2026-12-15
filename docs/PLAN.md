# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L7.2 · Runnable skeleton
- **Status:** next
- **Goal:** an empty project that builds, formats, tests and runs, with its gate in CI.
- **Depends on:** the M7 plan (the survey and DEC-30, REWRITE.md §1–§2).
- **In scope:**
  - The build tool and the toolchain at the ARCHITECTURE versions.
  - `.gitignore`: `node_modules/`, `dist/`, `coverage/` and the browser tests' output.
  - The formatter and linter, wired into the gate.
  - One smoke test.
  - Coverage in the gate, failing below the floor of `docs/CONVENTIONS.md` §5 (fill it in: start
    at 80% of lines, or what the skeleton reaches if higher).
  - CI: the `gate` job in `.github/workflows/ci.yml` running `npm run verify`, replacing L7.1's
    stand-in.
  - `README.md`: Tech references, Requirements, Running locally, Config (as far as the skeleton
    goes).
  - The gate as one command (`npm run verify`), the same one CI runs, and its fast part (lint, types) in
    `.agents/gate.json`, which the commit hook runs.
- **Out of scope:** any feature.
- **Public API:** none.
- **Acceptance criteria:**
  1. `npm run verify` passes from a clean clone.
  2. A badly formatted file fails the gate (seen once).
  3. The smoke test passes, and fails when broken (seen once).
  4. Coverage below the floor fails the gate (seen once).
  5. CI is green on the pull request.
- **Files:** ~10: the build files, the entry point, the smoke test, `ci.yml`, `README.md`; then PLAN,
  HISTORY, STATE and CONVENTIONS.
- **References:** ARCHITECTURE "Stack", GOTCHAS.

## Later
