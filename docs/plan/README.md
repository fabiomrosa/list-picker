# list-picker · the plan

The project is planned in a diagram before it is coded: long text loses track of what is being
built, a drawing that builds up step by step doesn't. The questions stay in the conversation; the
diagram is the picture. `plan.json` is that map, drawn by `index.html` (the viewer, from keel). Its
home view has the milestones (or, past about 10 of them, phases, each with a view of its
milestones); a milestone, when it is planned, gets a view with its features or slices (and a
feature its flows, when it needs them), linked from its step. Each step says what it adds, what
changes, what the owner decided, and how far it got. `docs/shared/ROADMAP.md` keeps the
prerequisites and the open decisions; each repository's `docs/PLAN.md` keeps its slices. SESSION
§7 says when a milestone is drawn, and §4 ("Levels") how the plan keeps up.

- **See it:** `python3 -m http.server -d docs/plan 8000`, then open http://localhost:8000 (the
  viewer reads `plan.json`, so it needs a server, not a file opened directly).
- **Check it:** `scripts/check-plan.py docs/plan/plan.json` (CI runs it): parts a step names that
  its view lacks, arrows to parts not drawn yet, links between views, unknown levels, kinds or
  statuses, overlapping boxes; a warning over 10 steps.
- **The owner's page:** a private page that mirrors this folder; the agent adds its link here when
  it first publishes it (SESSION §4, "Levels").
- **Don't edit `index.html`:** it comes from keel and is replaced when the project updates from it.

## The format
`{"views": [...]}`; the first view is the home. Fields marked optional may be left out.
- **A view:** `key` (its id, lowercase letters only), `name`, `level` (`project`, `phase`,
  `milestone`, `feature`, `flow`), `parent` (the key of the view above it; none on the home),
  `groups` (optional column labels: `{"x", "y", "label"}`), `nodes` and `steps`. More than 10 steps
  gets a warning: it is two levels in one.
- **A node** (a part of the diagram): `{"kind", "x", "y", "title", "caption"}`, `caption` optional.
  Positions are set by hand, in pixels; the boxes of a view must not overlap. Kinds and their box
  (width × height): `service` 150 × 62, `data` 130 × 80 (a cylinder), `external` 160 × 56 (a dashed
  cloud), `user` 64 × 84, `screen` with `"device": "phone"` (96 × 160) or `"browser"` (180 × 120,
  the default). A screen may hold a sketch, blocks from top to bottom: `"sketch": ["bar", "image",
  "card", "button"]` (also `space`, `input`, `tabs`).
- **A step:** `name` (short, in the step bar), `title`, `text` (two or three lines), and optionally
  `add` (the nodes it draws), `touch` (the ones it changes, added by an earlier step), `arrows`
  (`[from, to, label]`, between parts already drawn), `changes` (the "What changes" list),
  `decision` (the "Your decision" box: what the owner decided), `status` (`done`, `doing` or
  `next`, the default), `opens` (the key of the view that details it, reached by "See in
  detail") and `review` (`"owner"` when its pull request waits for the owner's review before the
  merge, as its slice entry's `Review: owner`; the viewer doesn't draw it).
