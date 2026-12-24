# list-picker · the site

The library's documentation site: its pages, its rules, and the brief that gives it its look. The
structure is shared by every frontend library built on keel, so a reader who knows one finds their
way in all of them; the look is the library's own (§4). The site is pure Astro, in `site/`, from
keel's template (Starlight would fight the custom home and the demos). It is for frontend
libraries; a backend library may use it later, untested.

This file is keel's, as the structure is: it changes in keel, with the owner's ok, and reaches every
library with keel's updates. An accepted deviation becomes a variation written in keel's copy, so
the libraries don't drift apart.

## 1. Pages
1. **Header:** the logo · the docs (one link per package) │ the site (`demos`, `playground`,
   `about`: the hands-on pages, then the reading) · the theme toggle · GitHub. npm is in the footer.
   - One package: one docs link. No long text: no `about`. One framework: no framework chooser in
     Install, no framework row in the demos' switcher.
   - From 49rem: one sticky row (about 65px); anchors get `scroll-margin-top`, and a package
     page's sticky index sits below the header.
   - Below 49rem: static (two or three sticky rows would take a fifth of a phone); the logo and
     the buttons, then the links in one row; at 448px and under, the two groups a row each (docs,
     then site), no line between. Every page one tap away: no hamburger, no docs index page.
2. **Footer:** three columns, each as wide as its content, the links narrowest: the name, one line
   and the license ("MIT licensed", linked to the license file) │ Packages (each name, in the
   accent, links to its page, with a short description) │ Links (Demos, Playground, About, GitHub,
   npm: the header's order).
3. **Home:** the hero (badge line, title, the lede: the pitch in one sentence, the Install and Demos
   buttons, the library running) → Install (a framework chooser, the command with a copy button,
   npm, yarn or pnpm) → the idea in three cards (a small picture and a sentence each, no links),
   ending in "Read more about it" when there is an about page → the footer. No packages table: the
   footer and the install chooser say it.
4. **Package pages:** one per package, its README (one source with npm). Order: Install → a minimal
   example → guides → API reference → License. The version under the name comes from npm. Code is
   the minimal implementation, lines of about 80 characters at most, wrapped when narrow (no
   sideways scroll). The section index beside it marks the section being read (`aria-current`).
5. **Demos:** each demo per framework, in a demo × framework switcher; a framework a demo lacks
   shows as "soon". Under each demo, its code, read from the files that run it, one file at a time,
   with a copy button. When the library produces state the app must save, a demo shows the round
   trip with a pretend server and the README has a section on saving; when it only consumes data,
   the input is enough.
6. **Playground:** a developer page for trying the library freely (forms, an event log); it may also
   be the browser tests' page. One look: the skins are on the home and the demos.
7. **About:** the long text (the question behind the library, how it was measured), when there is
   one. The home's idea is the short version; the page keeps its own title.

**Choosers and code.** Choosers (framework, package manager, demo, file) are segmented controls;
code blocks are dark in both themes.

**Ledes.** Every page opens with a lede in one style (its size, colour and 47rem width): one or two
sentences, about 20 to 35 words, saying what the page is; the detail goes in the page. It never
repeats what the first section says.
A package page's lede is its README's first paragraph, so every README opens with one.

## 2. Rules
- **Part of the library's plan:** the site comes before `1.0.0`, and site and packages ship
  together: the site never documents what npm doesn't have. It is deployed from `main` on every
  merge (`.github/workflows/pages.yml`), so a pull request that documents what isn't on npm yet
  merges after the publish.
- **One source per content:** package pages from the READMEs, demo code from the files that run,
  versions from npm.
- **Tested:** the nav links, a 320–1400px sweep with no sideways scroll, the code equal to its
  file, axe on every page (WCAG A and AA, light and dark, 320 and 1280px, each skin). A new page
  joins those tests.
- **Accessible:** keyboard for everything, AA contrast, visible focus, reduced motion respected.
- **The owner tests it:** before a site change merges, the owner tests it locally from a short
  script (the pages at 320, 375 and 1280px, light and dark, the keyboard) and confirms; the
  pull request records it.
- **Content first:** a point of this spec that can't be met (missing content, say) is raised before
  building, not found in review.

## 3. Choices that stay the library's
The look (§4), the hero's live demo, the idea's three cards, the demos themselves and the about
text. Everything else is the structure above.

## 4. Identity: the design brief
`site/` comes with the project in the template's neutral look (system fonts, a few colour tokens),
the same for every library. The slices that build the library's site start only once the owner
approves its design, which replaces those tokens, fonts and logo; then the owner turns on GitHub
Pages (Settings → Pages → Source: GitHub Actions; a private repository needs a paid plan) and runs
the Pages workflow once, or merges. Fill the `<…>` from the library,
drop the lines marked "(if …)" that don't apply, send the brief to Claude Design, and bring the
result back in the pull request that applies it. If §1 changes, change the brief's structure lines
with it.

```
Design a logo and a site for list-picker, a <one-line description>.

What it is: <2–3 sentences: what problem it solves, for whom, what makes it different>.
Its character: <3 adjectives, e.g. precise, quiet, playful>; it should feel like <a reference>.
Its own visual idea: <what the library does, as a picture: e.g. "lists that reorder", "tiles that pack">.

Deliver:
- A logo (a mark plus the name) that works at 16px (favicon) and in the header, light and dark.
- Colour tokens for light and dark themes (background, text, muted, line, accent, code), AA contrast.
- Type: a monospace for headings, nav and code; a sans for text.
- Layouts for each page type, at 1280px and 375px: home, package page, demo page, playground, and
  about (if the library has a long text).

Keep this structure (it's fixed, shared by all our library sites):
- Header: logo · package links │ demos, playground, about (if any) · theme toggle · GitHub; sticky
  on desktop.
- Home: hero (badge line, title, a one-sentence lede, Install and Demos buttons, the library running)
  → Install (framework chooser, command with copy, npm/yarn/pnpm) → The idea (3 cards, each a small
  picture and a sentence) → footer.
- Package page: section index on the left, the README on the right.
- Demo page: demo × framework switcher, the demo, then its code in tabs.
- Footer: name and license │ packages │ links.
- Choosers are segmented controls; code blocks are dark in both themes.

(if the library is headless) The site shows that the look belongs to the user (e.g. the same demo
in several skins).
```
