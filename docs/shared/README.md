# list-picker

<!-- One paragraph: what the product is, who it serves, how it makes money, the first market. -->

These docs are shared by every repository of the project. They live in `list-picker` because it owns the
business rules and the contract.

## Repositories
Cloned side by side so the docs can use sibling paths (`../list-picker/docs/shared/…`).

| Repository | What | Stack |
|---|---|---|
| `list-picker` | <!-- what --> | <!-- stack --> |

## Shared docs
| File | What |
|---|---|
| `SESSION.md` | How every session runs. **Follow it exactly.** |
| `PRODUCT.md` | What the product is, the business model, the launch scope, the ubiquitous language |
| `DECISIONS.md` | Product and cross-project decisions |
| `ROADMAP.md` | Milestones and the order of slices |
| `RETRO.md` | The retro proposals the owner accepted, until they land |
| `RUNS.md` | One line per run of the agent: the level asked, how far it went, why it stopped |
| `REWRITE.md` | How the project is redone: the survey, what carries over, the versions |
| `CONTRACT.md` | The contract rules between repositories (delete it if there is only one) |
| `../plan/` | The plan, drawn step by step: the milestones, then each one's features (its README) |

## Rules everywhere
- One slice per session, one small pull request (SESSION §0), squash-merged by the agent when CI is
  green (SESSION §4). Nothing reaches `main` any other way (DEC-04).
- `list-picker` owns every business rule. Other repositories talk to it only through the generated
  contract.
- Decisions are written down: product and cross-project ones in `DECISIONS.md` (the owner decides
  or delegates, the agent proposes; keel's are DEC-01 to DEC-29, the project's from DEC-30);
  repository-only technical ones in that repository's `docs/decisions/`.
