# list-picker gotchas

Non-obvious facts about this exact stack and machine. Read the section for what you are touching
before you start; it saves hours. Add new ones as you learn them (SESSION §3.7). Facts, not rules.

## Toolchain
Node 26 and npm 11 locally (pnpm is installed too, but the workspace uses npm).
- Biome 2.6 formats Markdown too: `biome check --write .` rewrapped every doc until `**/*.md` was
  excluded in `biome.json`.
- TypeScript 7 is the native (Go) compiler; the binary is still `tsc`. Source imports use the `.ts`
  extension (`rewriteRelativeImportExtensions` turns them into `.js` in `dist/`).
- A scripted edit that replaces everything between a start and an end marker silently deletes
  whatever sits between them (L2.3 lost two functions that way); exact, unique snippets do not.
- Since TypeScript 6 a tsconfig loads no `@types/*` by itself: `process` or `node:fs` fails with
  TS2591 even with `@types/node` installed. Here the root program never shows it: Vite's and
  Playwright's types, which the configs import, bring Node's to every file in it. A package's own
  build (`src` alone) has no Node types, so `process` in a package's source fails there (from
  keel).
- A package that imports another by name resolves it to that package's `dist/`, which a clean clone
  (CI) lacks, though it passes locally over a stale one: the tests and the type check point at the
  source (`vitest.config.ts` aliases, the root tsconfig's `paths`; the build of a package that
  imports another, vanilla's and react's, resets `paths: {}`) (from keel; L5.3).
- A synchronous loop that never ends hangs Vitest: its timeout cannot interrupt the thread (from
  keel).

## DOM and drag
- Browser tests are `e2e/*.e2e.ts`: Vitest's default include also matches `*.spec.ts`, so a
  Playwright `*.spec.ts` would be run by Vitest too.
- Headless Chrome hides scrollbars by default (`--hide-scrollbars`), so a list with a scrollbar is
  as wide inside as one without; `playwright.config.ts` turns that off so layout bugs that depend on
  scrollbars show up (the Placeholder width bug did not, until then).
- In the playground, a broken engine DOM swap is invisible end-to-end: the playground redraws from
  the Snapshot after every change. Browser tests catch a broken drop, not a broken swap; the swap is
  covered by the `happy-dom` tests.
- Reading layout (`getBoundingClientRect`, `offsetTop`, `offsetHeight`) right after a DOM write
  forces a synchronous layout. In a `pointermove` loop that is the main cost of a board, far more
  than any list operation.
- Writing `scrollTop` or `scrollLeft` needs an up-to-date layout, so the engine's scroll write after
  the Placeholder's move forces one layout per auto-scroll frame. Scrolling first avoids it but
  breaks upward auto-scroll: the Placeholder then moves above the scroll anchor after the write, and
  scroll anchoring (`overflow-anchor: auto`) pushes the list back by a card every few frames. The
  write after `place()` overrides that adjustment (L3.4).
- Without `touch-action: none` on the draggable element, a touch drag scrolls the page and fires
  `pointercancel`.
- `setPointerCapture` keeps `pointermove` coming when the pointer leaves the card; without it, a
  fast move loses the drag.
- On a drop the engine calls `board.moveCard` (which emits `change` synchronously) before it moves
  the card into the Placeholder's place; a `change` listener that writes the DOM at once races the
  engine, so `mount` writes in a microtask (its Renderers run in the listener itself).
- After a redraw blurs a focused element, the focus is on `body`, exactly as after a click on a blank
  part of the page: `body` alone does not tell a redraw from the user leaving. The keyboard takes the
  focus back from `body` only right after its own step (L5.2's review found the click-away case).
- Chrome fires `focusout` on a focused element moved or replaced in the DOM (`before`, `append`,
  `replaceWith`), and it loses
  the focus; happy-dom does neither, so only the browser test catches a missing guard or refocus.
- A Board change made outside the engine (a demo putting a failed save's order back, L5.13) makes
  `mount` move the focused card: Chrome blurs it and a keyboard pick-up ends, focus on `body`. Not
  fixed yet (PLAN Later); a keyboard test right after such a change sees it.
- During an active drag `mount` writes nothing: the DOM can show cards and lists the Board has
  moved or removed until the drag ends. Code that reads the mounted DOM after a `change` (the
  demo's `refresh`) must check each id against the Board; the engine's drop skips such items.
- After a Renderer error the item stays on the Board (the operation is done; only its listener
  failed): every later change runs that Renderer again and rethrows, a drop's from `pointerup`, and
  `mount` writes nothing until the item is removed or the Renderer succeeds.
- A `MutationObserver` with a callback hands its records to the callback in a microtask, so
  `takeRecords()` after an `await` returns nothing even when the DOM changed (it misled L3.2).
- `mount` keys elements by id: a card removed and added again with the same id before `mount`
  writes (the same tick, or during a drag) keeps its old element if the value is the same object;
  another object is drawn again, like an update.
- An outline outside a card (`outline-offset` > 0), or a shadow, is clipped by a list container
  that scrolls (`overflow-y: auto` clips sideways too): draw focus outlines inside the card, and
  give shadows room with the container's padding.
- GitHub Pages: `deploy-pages` in the same job as `upload-pages-artifact` failed again and again
  with "No artifacts named github-pages": the artifact listing lags the upload (~0.3 s later it
  was still empty). A separate `deploy` job (`needs: build`) starts seconds later.
- CSS applies `translate`, `rotate`, `scale`, then `transform`: a `rotate` on an element moved by
  `transform: translate(…)` turns the offset too. The engine writes the `translate` property.
- Styling a skin around the engine: a list's Clone has no `data-lp-list` (match it with
  `[data-lp-clone]:has(> [data-lp-cards])`); during a drag the Placeholder and the hidden item are
  siblings of the items, so `:nth-child(…)` shifts (use `:nth-child(… of [data-lp-list])`); and a
  keyboard pick up of a list puts `data-lp-grabbed` on the whole list, not on its handle.
- With the pointer captured (`setPointerCapture` on press), Chrome sends the `click` to the
  capturing element: for a list pressed by its handle, the list container, not the handle.
- Chrome fires no `click` after a pointer drag (the pressed card is hidden while dragged), even
  one released where it started; the engine still swallows the next click after a drag, for
  browsers that do fire it, so only the happy-dom test sees that path.
- `elementFromPoint` returns the Clone itself unless the Clone has `pointer-events: none`.

## Site and browser tests
- Playwright in WebKit fires a `mouse.move` with `steps` and the following `mouse.up` within one
  animation frame (Chrome paces each step to a frame): code that writes on `requestAnimationFrame`
  sees the release before its frame. The engine runs a pending frame at the release.
- Safari does not focus a radio (or a button) when it, or its label, is clicked: a test that presses
  an arrow key after a click presses it on the control (`locator.press`), not on `page.keyboard`.
- The real Safari can be driven through WebDriver (`safaridriver -p <port>`) once Safari's
  Settings → Developer → "Allow remote automation" is checked (or `sudo safaridriver --enable` has
  run in a real terminal: a `!` command cannot ask for the password). WebDriver's mouse reaches the
  page only while the automated window is in front (`document.hasFocus()`): otherwise clicks and
  drags silently do nothing, while keys sent to a focused element still work. `osascript -e 'tell
  application "Safari" to activate'` after creating the session brings it in front.
- Playwright's own Firefox build (Nightly 159) does not start on macOS 27: "Could not find profile
  folder", even run by hand outside Playwright. The real Firefox (from mozilla.org) is driven
  through `geckodriver` (WebDriver, no setting to turn on; it uses a temporary profile).
- WebKit on macOS shows overlay scrollbars, which take no room, whatever Playwright's launch flags:
  a test about a scrollbar's width has nothing to measure there.
- Chrome on macOS does the same when System Settings → Appearance → "Show scroll bars" is
  "Automatically" and no mouse is connected: `drag.e2e.ts`'s "the Placeholder takes the width of the
  list it is in" then fails locally (201 against 201), on `main` too, while CI (Linux) passes.
  "Always" restores the local run (L6.2).
- Playwright's `toHaveText` reads `textContent`, hidden (`display: none`) text included; what a
  copy takes, and what a person sees, is `innerText`.
- Chrome reads a `<wbr>` as a space in the accessible name ("@list-picker/ vanilla"), and
  Playwright's `ariaSnapshot` computes its own name and hides it; check Chrome's tree over CDP
  (`Accessibility.getFullAXTree`). A zero-width space in CSS with empty alt text
  (`content: "\200b" / ""`) gives a line-break opportunity without changing the accessible name.
- A browser that does not know `:has()` drops the whole rule that names it, selector list and all:
  keep the fallback in its own rule. The minifier may split such a rule in the build and hide the
  bug there; the e2e tests run on the dev servers.
- A file in `site/public/` is linked by its root path (`/favicon.svg`): Vite adds the site's base
  (`/list-picker/`) in dev and in the build. Written with the base (`/list-picker/favicon.svg`), the
  build keeps it but the dev server doubles it (`/list-picker/list-picker/…`) and answers with its
  HTML page, not the file (status 200, `text/html`): check a content type, not a status. The demo, built
  under `/list-picker/demo/`, links them relatively (`../favicon.svg`).
- Vite's dev server injects CSS imported from a script (the demo's) after the first paint, so CSS
  transitions run at load: a trace or a test that starts at once measures them too.

## Publishing
- A `!` command in the Claude Code prompt keeps its working directory for the next one: a second
  `cd packages/<name>` fails after the first; give the full path.
- npm's browser 2FA cannot complete from a `!` command (it does not wait): `npm publish
  --otp=<code>` with the authenticator's current code, a new code for each package.
- A newly published package answers 404 on the registry for about two minutes.
- A version number is published once: npm never reuses it, even after an unpublish (and a fully
  unpublished name is blocked for 24 hours).
