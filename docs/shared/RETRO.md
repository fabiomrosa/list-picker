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

Next id: R-54

| Id | Proposal | File | Status | From |
|---|---|---|---|---|
| R-32 | The template site's Playwright runs the installed Chrome (`channel: "chrome"`), as the root's tests: CI downloads no Playwright browser | `site/playwright.config.ts` | upstream (keel) | list-picker#232 |
| R-33 | The template's `site/src/scripts/copy.ts` ends with `export {};`: without it tsc reads it as a global script, and its `status` collides with `window.status` | `site/src/scripts/copy.ts` | upstream (keel) | list-picker#232 |
| R-34 | The template's Install puts each package's name in a `.pkg` span, `white-space: nowrap`: a name broke at its hyphen at 375px, against the comment that it wraps whole | `site/src/components/Install.astro`, `site/src/styles/site.css` | upstream (keel) | list-picker#234 |
| R-35 | The template's `site/tsconfig.json` maps each package to its `src` (`paths`), as `astro.config.mjs` does for Vite: without it a site file importing a package is type-checked against `dist/`, which CI lacks | `site/tsconfig.json` | upstream (keel) | list-picker#234 |
| R-36 | The template's Install shows the radios a browser restores on coming back (`pageshow`), not only those of the first run: Chrome restores them after the page's scripts ran, so a chosen yarn showed `npm install` | `site/src/components/Install.astro` | upstream (keel) | list-picker#235 |
| R-37 | The template's about page may be `about.astro` in `Prose` when its text is a README's section (one source), not only `about.md`: CONVENTIONS §8 and `Prose.astro`'s comment say so | `docs/CONVENTIONS.md` (keel's section), `site/src/layouts/Prose.astro` | upstream (keel) | list-picker#236 |
| R-38 | The template's demo reader also shows the scripts a demo's frameworks share, `src/demos/<demo>/*.ts`, under each framework after its own (`demos.ts`, CONVENTIONS §8, the code test): list-picker's Board saves through `saving.ts` and `fake-server.ts` in vanilla and React | `site/src/demos.ts`, `site/e2e/demos.e2e.ts`, `docs/CONVENTIONS.md` (keel's section) | upstream (keel) | list-picker#238 |
| R-40 | The template's `demos.ts` comment says no demo's style reaches another, but Astro bundles every demo's CSS (imported by the globbed `Demo.astro`s) into every page: the comment says so, and that a demo scopes its CSS under its root class | `site/src/demos.ts` | upstream (keel) | list-picker#240 |
| R-41 | The template's site: whatever the page scrolls to stops below the sticky header (`html { scroll-padding-top }` from 49rem, in place of `[id] { scroll-margin-top }`: the focus too, WCAG 2.4.11); a wide table's wrapper is reachable by keyboard (`tabindex="0"`, `role="group"`, a name), as WebKit doesn't focus a scrolling box | `site/src/styles/site.css`, `site/src/readme.ts`, `site/src/pages/about.astro` | upstream (keel) | list-picker#246 |
| R-45 | A milestone's plan checks each new tool's peers (`npm view <pkg> peerDependencies`) against the repository's before its pull request: Analog's weren't, which led to DEC-47 and the site's Angular 22 | `docs/shared/SESSION.md` (§7) | upstream (keel) | list-picker#257 |
| R-47 | keel's site template ships the axe test (every page found from the home, both themes, 320 and 1280px), so every library site starts with it | `site/e2e/structure.e2e.ts`, `site/package.json` | upstream (keel) | list-picker#253 |
| R-50 | The publish commands' build line opens with `test -z "$(git status --porcelain)" &&`: a dirty tree stops it before anything builds, whoever left the edits (an agent's uncommitted R-49 docs were in the owner's tree during P7) | `docs/CONVENTIONS.md` (§7) | accepted (2026-12-26) | list-picker#287 |
| R-51 | Between a release's merge and the owner's "feito", the agent works in a separate worktree (`git worktree add`), never in the tree the owner publishes from | `docs/CONVENTIONS.md` (§7) | accepted (2026-12-26) | list-picker#287 |
| R-52 | `.gitignore` lists `.claude/worktrees/`: an agent's worktree shows as untracked, and a `git add -A` would stage it as an embedded repository | `.gitignore` | accepted (2026-12-26) | list-picker#277 |
| R-53 | `scripts/check-docs.py` fails on a `docs/**/*.md` that doesn't end with a newline: Biome doesn't format Markdown, and STATE lost its `\n` unseen | `scripts/check-docs.py` | upstream (keel) | list-picker#287 |
