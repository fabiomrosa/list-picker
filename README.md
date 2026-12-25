<!-- INITIATE VARS --->

<!-- One link and one badge per environment and per technology, e.g.
[PRD__URL]: https://example.com
[PRD__BADGE]: https://img.shields.io/badge/Production-00AB68?style=flat
[NODE__URL]: https://nodejs.org/en/download
[NODE__BADGE]: https://img.shields.io/badge/Node-5FA04E?style=flat&logo=nodedotjs&logoColor=fff -->

<!-- END VARS --->

# list-picker

A headless TypeScript library for lists people reorder (a kanban board, a playlist), by pointer and
keyboard, in your own markup. Four packages on npm:
- [`@list-picker/core`](packages/core): the model, ordered lists of ordered cards, as doubly linked
  lists with an id index; no DOM.
- [`@list-picker/vanilla`](packages/vanilla): the drag engine, and `mount`, which draws a Board
  from your Renderers.
- [`@list-picker/react`](packages/react): React hooks over the same engine.
- [`@list-picker/angular`](packages/angular): an Angular signal and directives over the same
  engine.

Redone from zero on keel; the code before the rewrite is in this repository's history before L7.1.
[The site](https://fabiomrosa.github.io/list-picker/) has each package's docs, the demos and a
playground.

<!-- What it is, in one sentence, and where it lives. Environment badges here once deployed:
[![production][PRD__BADGE]][PRD__URL] -->

Agents: start with `AGENTS.md`.

## The lab's question

Do doubly linked lists (with an id Index) make a board simpler and faster than arrays?

**Faster: on long lists, for the model, and it hardly matters for the page.** On the same 2000
seeded card moves ([decision 0001](docs/decisions/0001-linked-lists-vs-arrays.md), Apple M4 Pro,
Node 26, three runs):

| Board (lists × cards per list) | Linked list (µs/move) | Arrays (µs/move) | Arrays / linked |
| --- | --- | --- | --- |
| 10 × 10 | 0.141 – 0.155 | 0.119 – 0.122 | 0.8 – 0.9× |
| 10 × 100 | 0.192 – 0.197 | 0.386 – 0.401 | 2.0 – 2.1× |
| 20 × 500 | 0.217 – 0.223 | 1.447 – 1.487 | 6.5 – 6.9× |

Arrays are slightly faster on lists of 10 cards; the linked list is about 2× faster at 100 cards per
list and 6.5× at 500. But even the slowest case is 1.5 µs per move, and a drag makes one move per
drop: what a drag costs is layout, and that comes from the engine, not the model. The drag's trace
([decision 0002](docs/decisions/0002-drag-layout-trace.md)) finds no layout forced per pointer
move.

**Simpler: partly.**
- Simpler: in the Board's API a position is "before this item" (or the end), never an index. That
  is what the DOM's `insertBefore` takes and what the `move` event reports (`prevId`, `nextId`), so
  no index arithmetic sits between them, and a move is checked in full before anything is unlinked.
- Not simpler: a page still needs arrays to draw from, so `snapshot()` builds at most one per
  change (O(n)); and removing a list visits its cards to clear the index.

To repeat the measurement (Node 26):

```sh
npm ci
# decision 0001: linked lists against arrays, 2000 moves per board shape
npm run bench
# decision 0002: forced layouts in five drags in Chrome (the installed one)
npm run trace
```

Each decision explains its method and what it does not cover; numbers vary by machine.

## Tech references

<!-- One badge per technology: [![node][NODE__BADGE]][NODE__URL] -->

## Requirements

- [Node](https://nodejs.org/en/download) 26 or later, with npm 11.
- Google Chrome and Python 3, for the browser tests.

## Running locally

The packages build and test in Node, and in Chrome, WebKit and Firefox.

```sh
git clone git@github.com:fabiomrosa/list-picker.git
cd list-picker
npm ci
npm test            # the tests once
npm run format      # format and apply safe lint fixes
npm run e2e         # build, then the browser tests in Chrome (e2e/*.html: vanilla, React, Angular)
E2E_BROWSER=webkit npm run e2e    # the same in Playwright's WebKit, or firefox (by hand, not CI;
                                  # once: npx playwright install webkit firefox)
```

Check everything CI checks (lint and format, types, tests with the coverage floor, build, the
packed packages against their READMEs, the browser tests):

```sh
npm run verify
```

## Config

<!-- Every configuration value: what it does, its local default, and what happens without it. A
     required value that is missing or malformed stops startup with a plain message. Then the
     procedures that touch configuration: changing the schema, rotating a secret, a provider's
     spending cap. -->

## Docs

| File | Purpose |
| --- | --- |
| `AGENTS.md` (`CLAUDE.md`) | Standing instructions: principles, non-negotiables, commands |
| `docs/STATE.md`, `docs/PLAN.md` | What exists and the last handoff; the slices |
| `docs/ARCHITECTURE.md`, `docs/CONVENTIONS.md` | The shape of the code and its rules |
| `docs/GOTCHAS.md` | Traps of this stack and machine |
| `docs/decisions/` | Technical decisions of this repository |
| `docs/shared/` | Session flow, product, decisions, roadmap (its `README.md` lists them) |
<!-- | `docs/design/` | Tokens, components, screen mocks, copy and brand files | -->

## Online versions

<!-- The living versions of documents kept elsewhere (specs, design canvases). If they change,
     export them again into `docs/`. Delete the section if there are none. -->

## Standards

**Branches:** `slice/<id>-<short-name>` for a slice of `docs/PLAN.md`
(`slice/L1.2-sign-in`), `fix/<short-name>` for a hotfix (`fix/lost-draft`), `docs/<topic>`
for a docs-only change. Kebab-case, never `main`.

**Pull request titles** follow
[Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0), with the slice id (or the
docs topic) as scope: `<type>(<scope>): <short name>`, imperative, starting in lowercase, with
acronyms and names in their usual case and no final period. Every pull request is squash-merged, so
its title becomes the commit on `main` and `git log main` is the list of merged slices. CI checks
the title.

| Type | For |
| --- | --- |
| `feat` | a new behaviour |
| `fix` | a bug fix |
| `refactor` | a code change that neither adds a behaviour nor fixes a bug |
| `perf` | a code change that improves performance |
| `test` | adding or fixing tests only |
| `docs` | documentation only |
| `build` | the build system or dependencies |
| `ci` | CI configuration and scripts |
| `chore` | configuration files only |
| `revert` | reverting an earlier merge |

Examples: `feat(L1.2): sign in with email`,
`fix(L1.4): keep the draft after a timeout`, `docs(roadmap): split M2`.
