# list-picker conventions

The exact shape of the code. Match it exactly; when something is not covered here, follow the
nearest existing code and propose an addition to this file in the pull request.

Rules are checked by the review (`list-picker-code-review`) unless tagged with the check that
enforces them (**[lint]**, **[test]**). A rule gets a mechanical check only when a real mistake
shows it is needed (DEC-03).

Markdown wraps its prose at 100 characters **[ci]**: the lines a pull request adds, apart from table
rows, headings, fenced code, frontmatter, a line of one word (a long URL) and the shared skills kept
as adapted from upstream. So do the comment lines a pull request adds to `.ts` and `.tsx` files,
which the formatter leaves alone (a comment of one word may run over too). keel's text can pass 100
once the names fill it; a pull request that edits such a line rewraps it, and the next update from
keel may conflict there.

## 1. One role per file
- One exported class or function family per file, named after it.
- `src/index.ts` of each package is its public API and only re-exports.
- Layering: `core` ← engine ← adapters. A lower layer never imports a higher one.

## 2. Layout
One npm workspace. Slice 0.1 builds this skeleton with the tools' current versions; keel ships none.
```
package.json           private; type module; engines.node; workspaces core, vanilla, react,
                       angular in build order (npm builds a glob alphabetically) and site; scripts
                       verify (the gate: lint, typecheck, test:coverage, build,
                       node scripts/check-pack.ts, then the browser tests and the site's
                       tests on the site that build wrote (`npm exec -w site -- playwright
                       test`; `npm run e2e -w site` builds it first)), format, lint,
                       typecheck, test, test:coverage (its include adds angular's compiled
                       tests' src, DEC-47), build, e2e, bench, trace
biome.json             recommended rules; **/*.md, .claude, .agents, docs/plan and keel.json
                       excluded (its formatter rewrites keel's JSON and the plan viewer); for
                       site/**/*.astro, noUnusedVariables and noUnusedImports off (GOTCHAS)
.gitignore             also node_modules/, dist/, coverage/ and the browser tests' output
LICENSE                the license each package.json names (§7); the site's footer links it
scripts/check-pack.ts  the packages as npm ships them, from keel
tsconfig.json          strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes,
                       verbatimModuleSyntax, module nodenext, rewriteRelativeImportExtensions;
                       types ["node"] (@types/node in the root's devDependencies); jsx
                       react-jsx; noEmit; paths map each package to its src (GOTCHAS)
packages/<name>/
  package.json         name @<scope>/<name>; type module; exports "." (types, default) to dist/;
                       files [dist, CHANGELOG.md] (npm 11 adds no changelog by itself)
  CHANGELOG.md         `## Unreleased`, then the releases (§7); check-pack.ts requires it
  LICENSE, README.md   a copy of the root's license, and the package's page; check-pack.ts
                       requires both and type-checks the README's ts blocks
  tsconfig.json        extends the root; noEmit false, rootDir src, outDir dist, declaration;
                       paths {}; types [] (a browser package's build sees no Node: GOTCHAS);
                       angular's adds angularCompilerOptions (partial), and its build is ngc
  tsconfig.spec.json   angular only: ngc in full mode compiles src and test to coverage/spec
  vitest.config.ts     angular only: its Vitest project, run on that output (DEC-47)
  src/
    index.ts           public API
    <thing>.ts
  test/
    <thing>.test.ts    .test.tsx in react
vitest.config.ts       two projects: "workspace" aliases each package to its src (GOTCHAS)
                       and skips packages/angular; "angular" is that package's config
bench/                 the benchmarks, `npm run bench`, and the drag's trace, `npm run trace`
                       (decision records cite them, §5)
  run.ts               the runner: fresh fixtures untimed, warm-up, alternating order, median
  <thing>.test.ts      in the gate: both sides of a comparison do the same work
  drag-trace.ts        `npm run trace`: five drags on the demo page, forced layouts counted
playwright.config.ts   the installed Chrome with real scrollbars (WebKit or Firefox by hand:
                       E2E_BROWSER=webkit|firefox), the repository served by
                       `python3 -m http.server` on port 5180, after esbuild bundles the React page
e2e/board.html         the demo page: a Board drawn by `mount` from Renderers (the site's demos
                       are M12's), the packages' `dist` through an import map (`npm run e2e`
                       builds first)
e2e/react.html         the React test page: the same Board drawn by React from `useBoard` and
                       `useListPicker`, in `e2e/react-board.tsx`, bundled by esbuild from the
                       packages' `dist` into the ignored `e2e/dist/`
e2e/angular.html       the Angular test page: the same Board drawn by Angular from `injectBoard`
                       and `[lpBoard]`, in `e2e/angular-board.ts`, compiled by angular's `ngc`
                       (`e2e/tsconfig.angular.json`) and bundled by `e2e/build-angular.ts`
                       (esbuild with Angular's linker) from the packages' `dist` into `e2e/dist/`
e2e/angular-readme.html
                       angular's README example, its first `ts` block as written, built the
                       same way: the README's component, compiled and dragged
e2e/helpers.ts         what the browser tests share (a press and a move, the Board against the DOM)
e2e/<flow>.e2e.ts      Playwright, against the demo page, the React page or the Angular page
site/                  the documentation site (docs/SITE.md, §8), from keel: an Astro workspace
                       with its own tsconfig (the root tsconfig excludes site), which the root
                       `typecheck` runs too (`npm run typecheck -w site`: `astro sync`, then tsc)
  src/site.config.ts   its name, line, repository and packages; the rest reads it
```

## 3. Naming
- Files in kebab-case; types and classes in PascalCase; functions and variables in camelCase.
- Domain names are exactly the Terms of `docs/shared/PRODUCT.md`.
- Events are nouns of what happened (`change`).
- State the user may style: attributes start with `data-<prefix>-`, CSS variables with
  `--<prefix>-`. <!-- the library's prefix -->

## 4. Errors
- Bad input at mount or in a public call throws an `Error` whose message starts with `list-picker:`
  and names the value.
- Nothing is logged with `console` in library code.

## 5. Tests
| Behaviour | Seam | Test |
|---|---|---|
| A model behaviour | the `core` public API | `packages/core/test/<thing>.test.ts`, `it('<does what> when <case>')` |
| A PRODUCT invariant | the `core` public API, random inputs | property test beside the unit tests |
| An engine behaviour | the engine with `happy-dom` (and a fake clock for time) | `packages/vanilla/test/<thing>.test.ts` |
| A hook's behaviour | a component using it, rendered by `@testing-library/react` in `happy-dom` | `packages/react/test/<thing>.test.tsx` |
| An Angular directive's or function's behaviour | a component using it, in TestBed (zoneless) in `happy-dom`, compiled by the package's `ngc` (DEC-47) | `packages/angular/test/<thing>.test.ts`; a zone.js app in a file of its own (`zone.test.ts`) |
| A real interaction | the demo page (`e2e/board.html`, drawn by `mount`) in Playwright, in Chrome (WebKit and Firefox by hand) | `e2e/<flow>.e2e.ts` |
| A real interaction through React | the React page (`e2e/react.html`), with no page error or React warning | `e2e/react.e2e.ts` |
| A real interaction through Angular | the Angular page (`e2e/angular.html`), compiled ahead of time, with no page error or Angular warning | `e2e/angular.e2e.ts` |

**Browser tests** are seen red against the bug they guard, not only without the feature: the pull
request's "Seen red" breaks that code once, on a copy, and names the break. In M8 three passed with
their bug in (a width a block list already gave, a click that never moved, Space scrolling a list
rather than the page).
A slice that changes the engine because of a browser test also runs that test in WebKit and
Firefox (`E2E_BROWSER=webkit npm run e2e`, then `firefox`) before the review: L10.5's engine fix
regressed only in WebKit, and only the review found it. A test that can't hold in one engine for a
reason outside the library is skipped there with its reason (`test.skip(browserName === …)`), not
weakened for every engine.

**A new adapter** first matches its framework's redraw to one of the renderers of
`keyboard.test.ts`'s `moveElements: false` tests: one drawing during the Board's change, one in a
microtask, one in a timer, each also given keys faster than it draws. A framework that draws
otherwise adds its renderer there before the adapter's slices are planned. Zoneless Angular draws
after the key, in a timer or a frame, which L13.6 and L13.11 found only in the browser.

**Internal helpers:** a test goes through the package's public API. An internal helper with its own
contract, used by several public methods (core's `Emitter`), may have its own test too, imported
from its file; the public behaviour it serves is still tested through the API.

**What can break:** a test guards what our code can get wrong (an effect's cleanup, a dependency
list, a ref read when the engine calls it), not what React or the browser already guarantee (that a
state update renders again, that a `key` keeps an element). A test that still passes with our code
removed guards nothing: break that code once and watch it fail (R-13; legacy's StrictMode tests in
#117 couldn't fail, since the engine started from an update StrictMode doesn't run twice).

**Property tests** assert that they reached their interesting outcomes (a minimum count of each),
so a weak generator fails instead of passing blind. A new operation dilutes the others' counts:
after adding one, print the counts over a few runs and raise the runs (or lower the floor) until
each floor is about half the lowest count, or the floor fails only as a flake (L7.12).

**Benchmarks** build their fixtures outside the timing, warm up each side, alternate which side runs
first, and report a median; a decision record states the method next to the numbers. A benchmark or
trace checks that its scenario happened (the moves made, each drag landed: `bench/drag-trace.ts`
reads the Board after each drag), not only that it measured something.

**Coverage floor:** 80% of lines (`--coverage.thresholds.lines` in the root `test:coverage` script),
measured by the gate over `packages/*/src` (tests and configuration excluded). It is raised when
coverage grows past it and lowered only with the owner's ok. A floor proves tests exist, not that
they came first: the "Seen red" line of the pull request does that.

**A new workspace or dependency:** the slice that adds one runs `npm ci` and the gate in a clean
clone of its branch before the review. The local gate can pass with a stale lockfile, through the
Vitest alias and the tsconfig `paths`, while CI's `npm ci` fails (L10.1).

## 6. Formatting and style
Biome's formatter and its recommended lint rules, configured in `biome.json` **[lint]**. Markdown,
`.claude/`, `.agents/`, `docs/plan` and `keel.json` are outside Biome (§2). No `any` without a
comment saying why.

Markdown at 100 characters (the rule at the top): text kept word for word keeps its lines, since the
check reads only the lines a pull request adds. That is PRODUCT (the owner's), the decisions brought
from `list-picker-legacy` and core's README until its next release.

## 7. Versions and publishing
- **Changelog:** each package keeps a `CHANGELOG.md`, in the Keep a Changelog format
  (https://keepachangelog.com/en/1.1.0/), with plain headings: `## Unreleased`, then
  `## <version> - <date>` (no brackets or link references). A pull request that changes a package
  (outside its `test/`) adds what users will see under its `## Unreleased` **[ci]**
  (`scripts/check-changelog.py`); one that changes nothing they see (a refactor, a comment) gets
  the `no-changelog` label, which the agent may add.
- **Versions:** SemVer. A new package starts at `0.1.0` and stays at `0.x` until its API settles (a
  breaking change bumps the minor); `1.0.0` is the owner's call. A version is published once:
  npm never takes it again, even after an unpublish (GOTCHAS).
- **Prereleases:** `<version>-next.<n>`, published with `--tag next`, so `latest` doesn't move.
- **A release:** a pull request sets the versions and moves each `## Unreleased` under
  `## <version> - <date>`. Its check dry-runs the publish commands it gives the owner
  (`npm publish <path> --dry-run`) from a fresh clone of its branch, in the owner's shell (zsh):
  L13.8's dry run found a shell trap no other check had (GOTCHAS "Publishing"). The commands carry
  no `#` comment, their notes after the block (GOTCHAS "Publishing"). Their build line and each
  `npm publish` line open with `test -z "$(git status --porcelain)" &&`, so a dirty tree stops
  them before anything builds or is published (a publish builds too, through `prepublishOnly`),
  whoever left the edits; a stopped line prints nothing, so the notes say that a build or publish
  line with no output found the tree dirty (L14.9). The notes also say that `npm publish` may print
  "Your package is being processed and may take a few minutes" (a 202): the version is staged, a
  success, and reaches the registry minutes later; another `npm publish` of it meanwhile answers
  409 "Cannot publish over previously staged version", so the owner waits rather than publishing
  again (GOTCHAS "Publishing", L16.6). After its merge the owner publishes (the agent stops before
  it: it is outward and irreversible), after `npm whoami` answers. From the merge until the owner
  says it is published, the agent works in a separate worktree (`git worktree add`), outside the
  repository or under the ignored `.claude/worktrees/`, never in the tree the owner publishes from
  (L14.9). Then a pull request runs `CHECK_PACK_FROM=npm node scripts/check-pack.ts` once npm's
  404s are over, and pushes the tags `<package>-v<version>` (DEC-43), each on its version's
  `gitHead` (`npm view <package>@<version> gitHead`, L11.5). A published version that is wrong is
  deprecated (`npm deprecate`) and fixed by the next one, never unpublished.
- **What npm shows:** each package's `package.json` also has description, license, repository (with
  its directory), homepage and keywords; `sideEffects: false` when importing it runs nothing;
  `prepublishOnly` builds; `publishConfig.access: public` for a scoped name.

## 8. The site
The documentation site follows `docs/SITE.md`: its pages, its rules and the design brief that comes
before it. It is `site/`, an npm workspace (Astro): `npm run dev -w site` serves it and `npm run
build -w site` writes `site/dist/`. `npm run e2e -w site` builds it and runs the structure's tests
(`site/e2e/`, Playwright, on port 4322: every link inside the site answers, no sideways scroll from
320 to 1400px, the header's breakpoint, the skip link, the theme button); a new page joins them by
being linked. The pages read `src/site.config.ts` (slice 0.1 fills its `<…>`) and each package's
`package.json` (name, description, license), so a package's description is written once.
`.github/workflows/pages.yml` deploys it from `main` (SITE.md §2, §4); slice 0.1 fills its Node
major, as the gate job's.

A package's page is its README: it opens with a paragraph, the page's lede (the build fails
otherwise); a link to another package (`../<name>`, or its GitHub folder) goes to that package's
page, other relative links and images to the file on GitHub; the version shown is npm's, none before
the first publish. A phone gets no section index.

The home (`src/pages/index.astro`) is the library's to fill: its words, the library running in the
hero, each idea's picture; `site.config.ts`'s `install` names each framework's packages (a framework
not all on npm shows "Coming soon"). The about page, when there is a long text, is
`src/pages/about.md` with `layout: ../layouts/Prose.astro`, a `title` and a `lede`, or
`src/pages/about.astro` in `Prose` when the text is a README's section (list-picker's: its root
README's "The lab's question", one source); the header and footer link it then.

A demo is `src/demos/<demo>/<framework>/Demo.astro` (the framework one of `install`'s, in lower
case) with the scripts it runs beside it, which its page shows as its code (each page loads only its
own demo); the scripts its frameworks share sit in `src/demos/<demo>/` and show under each, after
the framework's own. Its title and lede are in `site.config.ts`'s `demos`. The playground, the
library's own, is `src/pages/playground.astro`.
