# list-picker plan

This repository's track of `docs/shared/ROADMAP.md`, with entries in the template of
`docs/shared/SESSION.md` §0. Slice ids start with `L`. Only what is still to do: a done
slice moves to `docs/HISTORY.md` in its own pull request.

---

### L5.8 · First publish of the React adapter
- **Status:** paused (the publish waits for the redo on keel; owner, 2026-12-03)
- **Goal:** `@list-picker/react` is on npm.
- **Depends on:** L5.7.
- **In scope:** a last `npm publish --dry-run`; the owner publishes `@list-picker/vanilla` 1.1.0,
  then, once the registry shows it (about two minutes), `@list-picker/react` 1.0.0 (`--otp`); the
  agent tags `vanilla-v1.1.0` and `react-v1.0.0` and checks the install from the registry; the
  home's Install chooser shows the React command.
- **Out of scope:** a release workflow in CI.
- **Contract:** none. **Public API:** none.
- **Acceptance criteria:**
  1. `npm install @list-picker/react` in an empty folder installs it with core and vanilla 1.1.0,
     and the README example runs against them.
  2. The tags point at the published commits.
- **Files:** ~3: `site/index.html`, PLAN, STATE.
- **References:** L4.26, GOTCHAS (Publishing).

## Later
Ideas not planned yet; a milestone's planning picks from here.
- Click to select several cards, then click a target List to move them all (from list-picker-js).
- A "keep original order" mode: a card returning to a List goes back to its original position
  (list-picker-js `order`).
- A grab-side state attribute so the user can tilt the Clone (list-picker-js).
- Fractional ranks (LexoRank-like) computed from a move event, as a helper for persistence.
- Virtualised Lists for very long boards.
- `addList` and `addCard` generating the id when the value has none (`crypto.randomUUID()`), and
  returning it; additive, for prototypes without a backend (owner, 2026-11-23).
- `mount` keeps the focus and keyboard grab of a card its writes move (Chrome blurs it; L4.2). Seen
  again in L5.13: a Board change from outside (a failed save put back) ends a keyboard pick-up.
- Esc during a drag also reaches the page's other Esc handlers (a dialog around the board would
  close too); stopping it needs a capture-phase listener (L2.5 review).
