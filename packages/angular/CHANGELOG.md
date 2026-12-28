# Changelog

All notable changes to `@list-picker/angular` are documented here, in the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format; versions follow
[Semantic Versioning](https://semver.org/).

## Unreleased

## 1.0.0 - 2026-12-28
### Changed
- The API is 0.1.1's, unchanged: 1.0.0 marks it stable, so a breaking change now takes a major
  version. The site's Board and Player demos have used it as it is since 0.1.0.
- `@list-picker/vanilla` is `^1.1.5`: a form around the board reads a dragged card's controls
  once, a button card's Placeholder is no control, Enter or Space held on a card does one thing,
  and Enter on a card that is itself a link or a button does what a click does (vanilla's
  CHANGELOG).

## 0.1.1 - 2026-12-26
### Changed
- `@list-picker/vanilla` is `^1.1.4`.

### Fixed
- Giving or removing `onActivate` in `[lpOptions]` no longer restarts the engine: a drag in
  progress goes on, and its release's click activates nothing. Needs vanilla 1.1.4, which reads
  `onActivate` at each click and Enter.

## 0.1.0 - 2026-12-25
### Added
- Angular 21.2 or 22 as a peer dependency (`@angular/core` `^21.2.0 || ^22.0.0`).
- `injectBoard(board)`: the Board's Snapshot as an Angular signal, set again after each change of
  the Board, and unsubscribed when its injector is destroyed.
- `ListPickerList`, `ListPickerListHandle`, `ListPickerCards` and `ListPickerCard`: the directives
  `[lpList]`, `[lpListHandle]`, `[lpCards]` and `[lpCard]`, which mark a template's elements for
  the engine from an id, and make a handle and a card focusable unless the template sets or binds
  their `tabindex`.
- `ListPickerBoard`, the `[lpBoard]` directive: the engine on the element holding the lists, so a
  drop or a keyboard step changes only the Board and Angular draws it, in a zoneless or a zone.js
  app; `[lpOptions]` takes vanilla's `messages`, `onActivate` and `canMove`, the latest options'
  callbacks and messages called each time (giving or removing `onActivate` restarts the engine).
  The type `ListPickerOptions`, and vanilla's `Activation`, `Announcement`, `Messages` and
  `ProposedMove`.
- Checked in Chrome, WebKit and Firefox on an Angular test page compiled ahead of time: drops
  across lists and of a list, a refused drop, keyboard steps of a card and a list, Esc, a Board
  change from outside during a pick-up, Enter activating; no page error or Angular warning.
- The README: the install, a full example (compiled and dragged in the browser tests), the markup,
  styling and keyboard as vanilla's, the options (the latest called each time, and the restart on
  `onActivate`), saving the order with the Board made at module level, and the API; each `ts` block
  type-checked against the packed packages.
