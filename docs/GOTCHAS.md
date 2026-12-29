# list-picker gotchas

Non-obvious facts about this exact stack and machine. Read the section for what you are touching
before you start; it saves hours. Add new ones as you learn them (SESSION §3.7). Facts, not rules.

## Toolchain
Learned in list-picker, tilespace and curvesel (npm workspaces, TypeScript 7, Vitest, Biome,
Playwright):
- Node 26 and npm 11 locally (pnpm is installed too, but the workspace uses npm) (from
  `list-picker-legacy`).
- A scripted edit that replaces everything between a start and an end marker silently deletes
  whatever sits between them (L2.3 lost two functions that way); exact, unique snippets do not (from
  `list-picker-legacy`).
- `biome check --write .` formats every JSON file it reaches, keel's included: `biome.json` leaves
  out `.agents` (like `.claude`), so keel's updates stay clean diffs.
- Biome formats Markdown too: exclude `**/*.md` in `biome.json`, or it rewraps every doc.
- TypeScript 7 is the native (Go) compiler; the binary is still `tsc`. Source imports use the `.ts`
  extension (`rewriteRelativeImportExtensions` turns them into `.js` in `dist/`).
- Since TypeScript 6 a tsconfig loads no `@types/*` by itself: `process` or `node:fs` fails with
  TS2591 ("Cannot find name 'process'") even with `@types/node` installed. The root tsconfig lists
  `types: ["node"]` for the configs, tests and scripts; each package's resets `types: []`, so a
  browser package's build still fails on `process` or `Buffer` (and `setTimeout` returns a
  number, not Node's `Timeout`). list-picker, tilespace and curvesel never saw it: Vite's and
  Playwright's types reference Node's, and their configs and scripts import them.
- Vitest's default include also matches `*.spec.ts`: name Playwright files `e2e/*.e2e.ts`.
- A package that imports another by name resolves it to that package's `dist/`, which a clean clone
  (CI) lacks, though it passes locally over a stale one. list-picker and curvesel point the tests
  and the type check at the source (`vitest.config.ts` aliases, `paths` in the root
  `tsconfig.json`; each package's build keeps `paths: {}`), as CONVENTIONS §2 does; tilespace
  builds first. The site's `astro.config.mjs` aliases each package to its `src` too, for Vite;
  for tsc, `site/tsconfig.json`'s `paths` do (L12.3), or its type check reads `dist/`, absent in
  CI, where `typecheck` runs before `build`.
- A synchronous loop that never ends hangs Vitest: its timeout cannot interrupt the thread.
- The clipboard's promise (`navigator.clipboard.writeText`) doesn't settle under Playwright's fake
  clock (`page.clock`), so a browser test of a copy button passed against the bug; real time (about
  2.6 s) showed it (from `list-picker-legacy` #123). Test what awaits a browser promise in real time.
- `npm run verify` failed twice without a visible cause, then passed (from `list-picker-legacy`
  #116): when it fails and the cause isn't on screen, rerun it as `set -o pipefail; npm run verify
  2>&1 | tee verify.log` (without `pipefail` the pipe exits with `tee`'s 0), read the cause in
  full, and delete the log.
- Vitest's default timeout is 5 s per test, and CI's runner with coverage on is several times
  slower than an M4 Pro: the Board's property test, about 1.4 s here, timed out in CI (#162). A
  property test sets its own timeout (30 s).
- The site's demos are loaded by `import.meta.glob` (`site/src/demos.ts`), and Astro bundles the
  CSS they import into every page, the home's too, though each page runs only its own demo: a
  demo's CSS keeps every rule under its root class (`.player`, `.server`) (L12.9, R-40).
- In an `.astro` file, a line break right before a tag inside text is dropped, not read as a
  space: "press⏎<kbd>Space</kbd>" renders "pressSpace". Break the line before the word, not the
  tag (L12.10).
- `site/public/{core,vanilla,react}.html` redirect to `./<name>/`: the old site's page names, which
  each published package's `homepage` (npm's Homepage link) still gives, and a published version
  can't change. Keep them while any version on npm names them (L12.16). A new version names the
  page itself, `…/list-picker/<name>/` (vanilla 1.1.2, angular 0.1.0: L13.8).
- `tsc -p site` needs `.astro/types.d.ts` (`import.meta.glob`, `import.meta.env`), which `astro
  sync` writes (gitignored): the site's `typecheck` runs it first. tsc checks the site's `.ts`
  files, not an `.astro` file's frontmatter (`astro check` would, with one more dependency): keep
  the logic in `.ts` files.
- Biome reads only an `.astro` file's frontmatter, so what its markup uses looks unused: turn
  `noUnusedVariables` and `noUnusedImports` off for `site/**/*.astro` (CONVENTIONS §2).
- Astro's own parts float under it (`^` ranges): on 2026-12-10 a fresh install of Astro 7.4.13
  took `@astrojs/vite-plugin-astro` 0.1.5, made for 7.5.0, and every page with a `<script>` failed
  to build ("Cannot find the built path for …"). `site/package.json` pins 0.1.4 beside Astro;
  move both together, and the lock file keeps the rest.
- `astro preview` moves itself to the background when it detects an agent (Claude Code), and
  Playwright then sees its server "exit early": `site/playwright.config.ts` starts it with
  `--ignore-lock`, which keeps it in the foreground, on port 4322 (`astro dev` keeps 4321), and
  `astro dev` the same way on 4323 for the demos' tests (R-39). A server left on either (`astro
  preview status`, `astro preview stop`; `astro dev`'s alike) is never reused: it may be another
  site.
- A hook that blocks a Bash call (`.claude/hooks/guard-git.py`, `guard-edits.py`) blocks all of
  it: nothing in the call runs, edits included, so a chained `git checkout -b … && edit && commit`
  run on `main` leaves no trace. PLAN and STATE went missing that way (#133), and the M7 close hit
  it again. After a block, fix the cause and rerun the whole call.

## DOM and drag
From `list-picker-legacy` and its first try on keel, checked again by the engine's browser tests:
- Headless Chrome hides scrollbars by default (`--hide-scrollbars`), so a list with a scrollbar is
  as wide inside as one without; `playwright.config.ts` turns that off, so layout bugs that depend
  on scrollbars show up (the Placeholder's width did not, until then).
- Chrome on macOS draws overlay scrollbars, which take no room, when System Settings → Appearance →
  "Show scroll bars" is "Automatically" and no mouse is connected: the Placeholder's width test then
  fails locally (equal widths) while CI (Linux) passes. The demo page styles To do's scrollbar
  (`::-webkit-scrollbar`), which makes it take room whatever the setting.
- WebKit on macOS shows overlay scrollbars, which take no room, whatever Playwright's launch flags,
  unless the page styles them (`::-webkit-scrollbar`), as the demo page does for To do.
- Headless Firefox (Playwright's) draws scrollbars that take no room, whatever the page's CSS
  (Firefox ignores `::-webkit-scrollbar`; `scrollbar-gutter: stable` reserves nothing) and the
  `ui.useOverlayScrollbars: 0` pref; headed, on macOS, they take 15 px. The Placeholder's width test
  is skipped in Firefox; it passed there headed, once (L11.1).
- Firefox starts its own drag (`dragstart`) of a link, an image or a `draggable` element under a
  press that holds the pointer capture, and that drag takes the pointer from the engine's; Chrome
  fires no `dragstart` then, and WebKit doesn't take the press either. The engine prevents
  `dragstart` during its press (L14.4); only a Firefox browser test goes red without it, by hand,
  so a unit test guards it in CI.
- Firefox, after a drag out of a list that scrolls (`overflow: auto`), sends the next press outside
  that list, its release and its click to that list, when the renderer replaced the dropped card
  within the release (React does, before the release's `mouseup`; `mount` moves the same element).
  That `mouseup` then never fires, so the text selection the press started keeps the mouse on the
  scrolling list; only that one press is lost. `user-select: none` on the item avoids it, so the
  engine puts it inline from the press to its end (L11.2b); a `pointerdown` or `mousedown`
  `preventDefault` also would, but the press would no longer focus the card; a `selectstart`
  `preventDefault` or clearing the selection at the drop doesn't (L11.2). Restoring an inline style
  leaves `style=""` on an element that had none: remove it (happy-dom does it by itself, so only a
  browser test sees it).
- `setPointerCapture` keeps `pointermove` and `pointerup` coming when the pointer leaves `root` (or
  the window): without it, a release outside `root` never ends the drag and the Clone stays. Only
  the release gives the capture back: a drag ended by Esc releases it itself, or every
  `pointermove` keeps going to the hidden card until the button is released.
- On a drop the engine calls `board.moveCard` (which emits `move` and `change` synchronously)
  before it moves the card into the Placeholder's place: a listener that writes the DOM at once
  races the engine, so `mount` writes in a microtask (its Renderers run in the listener itself).
- During an active drag `mount` writes nothing: the DOM can show cards and lists the Board has
  moved or removed until the drag ends. Code that reads the mounted DOM after a `change` must check
  each id against the Board; the engine's drop skips such items (from `list-picker-legacy`).
- After a Renderer error the item stays on the Board (the operation is done; only its listener
  failed): every later change runs that Renderer again and rethrows (a drop's, from `pointerup`,
  reaches the page as an uncaught error; happy-dom rethrows it from `dispatchEvent`), and `mount`
  writes nothing until the item is removed or the Renderer succeeds (from `list-picker-legacy`).
- A `MutationObserver` with a callback hands its records to the callback in a microtask, so
  `takeRecords()` after an `await` returns nothing even when the DOM changed: a test counting
  `mount`'s writes spies on `after`, `before` and `append` instead (from `list-picker-legacy`).
- Writing `scrollTop` or `scrollLeft` needs an up-to-date layout, so the engine's scroll write after
  the Placeholder's move forces one layout per auto-scroll frame. Scrolling first avoids it but
  breaks upward auto-scroll: the Placeholder then moves above the scroll anchor after the write, and
  scroll anchoring (`overflow-anchor: auto`) pushes the list back by a card every few frames. The
  write after `place()` overrides that adjustment (legacy L3.4).
- Styling around the engine: a list's Clone has no `data-lp-list` (match it with
  `[data-lp-clone]:has(> [data-lp-cards])`, or key styles on what it keeps, such as
  `[data-lp-list-handle]`); during a drag the Placeholder and the hidden item are siblings of the
  items, so `:nth-child(…)` shifts (use `:nth-child(… of [data-lp-list])`).
- With the pointer captured on press, Chrome, WebKit and Firefox send the `click` to the capturing
  element: for a list pressed by its handle, the list, so a handle that is a button or a link gets
  no click.
- Chrome fires `focusout` on a focused element moved in the DOM (`before`, `append`) and it loses
  the focus; happy-dom loses the focus too but fires no `focusout`, so only the browser test catches
  a `focusout` handler's effect.
- Chrome fires no `click` after a dropped pointer drag (even one dropped where it started), but does
  after one abandoned with Esc and released inside `root`: the engine swallows the next click after
  a drag, and a browser test checks it. A page's own capture-phase click listeners on `window` or
  `document` still see that click.
- The click a browser makes from Enter has `detail` 0 in Chrome and WebKit, and on a `<button>` in
  Firefox, but 1 on an `<a href>` in Firefox, as a pointer's: `detail` alone doesn't tell it from
  the click ending a drag. A key pressed in `root` with no press under way clears that wait
  (L15.4's review).
- Chrome and Firefox move the focus to `body` when a drag hides the focused card, so the repeats of
  a key held down then go to `body`, outside `root`: the Esc that cancels a pointer drag gives the
  focus back (L14.7). In Playwright, `keyboard.down` of a key already down sends a repeat
  (`repeat: true`), as a held key does.
- A repeat of Enter or Space whose keydown isn't `preventDefault`ed does the browser's action again:
  a button is clicked at each repeat, and so is a link in WebKit and Firefox (not in Chrome), and
  Space scrolls the page in Chrome (L15.3).
- Space whose keydown isn't `preventDefault`ed on a focused card scrolls its own scrolling list
  (e2e's To do) in Chrome, WebKit and Firefox, smoothly and after the key: a read can come too
  early (WebKit's often does under parallel workers). A test collects each Space that reaches
  `window` without `defaultPrevented` (none may), then reads the scroll after 500 ms (L16.3).
- After a redraw blurs a focused element, the focus is on `body`, exactly as after a click on a
  blank part of the page: `body` alone does not tell a redraw from the user leaving. The keyboard
  takes the focus back from `body` only right after its own step, or once the element that held it
  is gone: a click away leaves it in the page, a redraw (React's after a Board change from outside,
  L10.5) doesn't. Chrome fires `focusout` when a focused element is moved or removed, so `focusout`
  must not drop the item before `follow` refocuses (its browser test, `?moveElements=false` on the
  demo page, fails every run if it does); WebKit fires none for either, so there only the observer's
  `follow` sees the redraw, and it ends a pick-up whose item left the Board (else the item added
  back later took the focus, L10.5's review). A blur and a Board change in the same task (a blur
  handler changing the Board) are seen as a redraw: the item keeps the pick-up and takes the focus
  back.
- `mount`'s write moves elements for any Board change, also one made outside the engine (an app
  putting back a failed save's order): it runs inside the keyboard's `keep`, so the moved focused
  card keeps the focus and a pick-up; a write that moves elements outside `keep` ends a pick-up in
  Chrome (its browser test, an outside `moveCard`, catches it).
- A capture-phase listener must be removed with the capture flag too. In L9.16, a removal without
  it passed every happy-dom test and failed in Chrome, so the browser test checks a removed
  listener's effect, not a call to `removeEventListener`.
- `elementFromPoint` returns the Clone itself unless the Clone has `pointer-events: none`.
- CSS applies `translate`, `rotate`, `scale`, then `transform`: a `rotate` on an element moved by
  `transform: translate(…)` turns the offset too. The engine writes the `translate` property.
- Playwright in WebKit fires a `mouse.move` with `steps` and the following `mouse.up` within one
  animation frame (Chrome paces each step to a frame): code that writes on `requestAnimationFrame`
  sees the release before its frame. The engine runs a pending frame at the release.

- happy-dom runs `requestAnimationFrame` as an immediate (`setImmediate`): between two
  `setTimeout(0)` that land in different milliseconds, so a test ordering a timer against a frame
  is a race (it failed once under load, L13.7). Hold the frames with a spy and run them in the test,
  or run each as a timer, after those already queued (`keyboard.test.ts`'s renderers, L13.13).
- happy-dom's `EventTarget` is not `globalThis.EventTarget`: a spy on the global's
  `addEventListener` sees none of the document's listeners. Spy on the prototype that holds
  `document`'s (`drag.test.ts`'s `listenersLeft`, L14.2).
- happy-dom builds a form's FormData with the controls in it, the Clone's copies too, but models
  neither radio groups nor `<details name>` groups: a checked or open copy unchecks or closes
  nothing there, so only the browser tests catch those (L14.1, L15.1). Nor has it
  `attachInternals`: a form-associated custom element sends nothing there, so only the browser
  tests read its value in a form (L16.2).
- A form-associated custom element whose value is a FormData (`setFormValue(entries)`) adds those
  entries to its form whatever its `name`: removing the `name` keeps them in; `form=""`, which names
  no form, takes it out. Its constructor may set the value, so even a new, empty element of its tag
  (the Placeholder) adds them (L16.2).

## React
- A behaviour moved from an imperative timer or listener into an effect runs again on every render
  unless its dependencies say when: list only what it must follow, and guard anything "only when X
  changes" inside it (R-14; legacy's React Player, #129, ran its end-of-track effect on every
  render).
- `useListPicker` and `[lpBoard]` pass `onActivate` as a getter, which the engine reads at each
  click and Enter (L14.5), never as a wrapper: one always passed would make Enter `preventDefault`
  with no `onActivate`. `canMove`'s wrapper is always passed: one allowing every move is the
  engine's default (L10.3, L14.6).
- esbuild follows the nearest `tsconfig.json`'s `paths`, so the React page's bundle would take the
  packages' `src`, not the built `dist` the demo page imports: `--tsconfig-raw={}` turns that off
  (L10.4). React's CommonJS also reads `process.env.NODE_ENV`, which the bundle `--define`s.
- A test collecting the page's console errors also catches the browser's 404 for `/favicon.ico`:
  the React page links an empty icon (`data:,`) (L10.4).
- The site's React demos are client scripts Vite compiles (`<script>` importing a `.tsx`), with no
  Astro integration: `site/tsconfig.json` sets `jsx: react-jsx`, or Astro's `preserve` leaves the
  JSX in the bundle. In the production build React prints no development warning and StrictMode
  runs no effect twice: the demos' tests also run on `astro dev` (the `dev` project of
  `site/playwright.config.ts`, R-39), where an effect without its cleanup fails them (L12.8). Astro
  7's `astro dev` keeps running after the command returns: `astro dev stop` ends it.
- React 18's types make a `RefObject`'s `current` nullable, React 19's don't: a helper typed with
  `RefObject<T>` type-checks on 19 and fails on 18. `{ readonly current: T }` fits both (L10.3).

## Angular
- Angular 21.2's compiler (`@angular/compiler-cli`) takes TypeScript 5.9 or 6.0, not the root's
  7: the package's own 6.0.3 is nested in `packages/angular/node_modules` with the compiler, so
  `ngc` runs from there (`node_modules/.bin/ngc` in the package). A tool hoisted to the root
  doesn't find that compiler (ERR_MODULE_NOT_FOUND). The root's `tsc` 7 still type-checks the
  decorated sources (L13.1).
- Analog's Vite plugin always loads `@angular/build`, whose 21.2 accepts only TypeScript 5.9 and
  Vitest 4; 22's accepts Vitest 5. Hence DEC-47's tests compiled by `ngc` (L13.2).
- `ngc` keeps a deleted file's output: the project's config empties `coverage/spec` before it
  compiles, or a deleted test still runs. It compiles only when Vitest loads that config, so
  `vitest` in watch mode runs stale code after an edit to angular: restart it. Run angular's tests
  from the root: Vitest in `packages/angular` with coverage cleans that folder's `coverage/`,
  compiled tests included (L13.2).
- Zoneless Angular redraws after the event that changed the Board (React within it), so a browser
  test sees the DOM lag the Board for a moment, and `expect.poll` fails at once when its callback
  throws (`dropped`'s check): `e2e/angular.e2e.ts` polls for the redraw first (L13.5). The engine
  must not read the DOM to place a key's step then: it may still show the step before. With
  `moveElements: false` it steps from the Board's order, among the items the page draws (L13.13).
- Angular's linker for a bundler is the Babel plugin `@angular/compiler-cli/linker/babel`'s
  default export: `createEs2015LinkerPlugin` alone lacks its file system and logger ("Cannot read
  properties of undefined (reading 'resolve')"). esbuild also needs `tsconfigRaw: {}` there, as for
  the React page (L13.5).
- A tsconfig extending the root's keeps the root's `include` with its own `files`: `"include": []`
  clears it (`e2e/tsconfig.angular.json`, L13.5).
- Zoneless Angular draws on a timer or an animation frame, whichever comes first: Chrome ran the
  frame before the engine's `setTimeout(0)`, WebKit the timer, so a drop's refocus found the element
  Angular was about to replace (a card) or move (a list, which WebKit blurs). The engine tries again
  a frame later (L13.6); `keyboard.test.ts` runs a renderer drawing in a timer of its own too.
- Vitest's `--project` resolves `coverage.include` from that project's folder, not the root:
  `vitest run --project angular --coverage.enabled` reports nothing. Read coverage from a whole
  run (L13.2).
- The site compiles Angular with Analog's Vite plugin in Astro (`site/astro.config.mjs`), and each
  of these broke it (L13.10):
  - Analog turns Vite's own TypeScript transform off unless the config sets it: the site's other
    `.ts` files then fail to parse (`oxc: {}`).
  - It defines `ngServerMode` from the top-level `build.ssr`, which Astro sets: on the build, the
    browser's chunk thinks it runs on a server (NG0401) unless the client environment says
    otherwise.
  - Its live reload fetches each component's update outside the base path: a 404 and a page error
    on `astro dev` (`liveReload: false`).
  - The site's Angular is 22 (21.2's `@angular/build` refuses TypeScript 6 and Vitest 5) while
    angular's source imports the root's 21.2: without `resolve.dedupe`, two `@angular/core`
    (NG0203). The type check needs the same in `tsconfig.angular.json`'s `paths`, or it sees two
    and fails ("__@ɵINPUT_SIGNAL_BRAND_WRITE_TYPE").
  - It checks no template unless `disableTypeChecking: false`: `strictTemplates` alone passes a
    typo.
  - Angular's TypeScript 6, nested in `site/node_modules`, shadows the root's 7 in the site's npm
    scripts: the site's `typecheck` calls `../node_modules/.bin/tsc`.
- A `[checked]` binding sets the box only when its value changes: a box a click ticked stays ticked
  if its binding stays `false` (the Player's second tick, which swaps and unticks both). The
  handler sets `box.checked` itself (`site/src/demos/player/angular/player.ts`, L13.12).

## Publishing
From list-picker's first releases:
- A version number is published once: npm never takes it again, even after an unpublish (and a
  fully unpublished name is blocked for 24 hours).
- npm's browser 2FA cannot complete from a `!` command in the Claude Code prompt (it does not
  wait): `npm publish --otp=<code>` with the authenticator's current code, a new code per package.
- A `!` command keeps its working directory for the next one: give each `npm publish` the full path.
- A newly published package answers 404 on the registry for about two minutes.
- Right after a publish, `npm view` (even `--prefer-online`) may answer from a copy that lacks the
  new version for minutes, and `latest` still the old one: `curl` of
  `https://registry.npmjs.org/@list-picker%2f<name>` had it (fresher here, not promised), and
  `npm publish` of that version again answers "cannot publish over", the proof (L13.9).
- `npm publish` may print "Your package is being processed and may take a few minutes to become
  available" (a 202): the version is staged, and reached the registry 3 minutes later. A second
  `npm publish` of it answers 409 "Cannot publish over previously staged version": the first one
  worked, so wait and poll with `curl` (L16.6).
- An expired npm login makes `npm publish` of a scoped package answer 404, not 401: run `npm
  whoami` before publishing, and `npm login` in your own terminal if it fails (L11.5).
- In zsh (the owner's shell), `rm -rf packages/*/dist` with no `dist` left fails ("no matches
  found") and stops an `&&` chain: name the folders, `packages/{core,vanilla,react,angular}/dist`
  (L13.8).
- A package published alone builds against its dependencies' `dist`, which `npm ci` doesn't make:
  vanilla's `prepublishOnly` fails on a fresh clone ("Cannot find module '@list-picker/core'")
  until `npm run build -w packages/core` (the 1.1.1 release).
- `dist` is never emptied before a build, so a stale file could ship: `rm -rf` it first (L11.4).
- The owner's interactive zsh has `interactivecomments` off, so a pasted `# …` is read as
  arguments: `git status --short # must print nothing` printed nothing on a dirty tree, and
  `npm whoami # …; if it fails, …` opened an `if>` prompt that swallowed the next lines. A dry
  run through `zsh -c` (even `zsh -i -c`) strips the comments and misses it; piping the lines into
  `zsh -i` shows it (L14.8).
