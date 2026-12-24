# Changelog

All notable changes to `@list-picker/angular` are documented here, in the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format; versions follow
[Semantic Versioning](https://semver.org/).

## Unreleased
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
