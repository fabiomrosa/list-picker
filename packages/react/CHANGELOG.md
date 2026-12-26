# Changelog

All notable changes to `@list-picker/react` are documented here, in the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format; versions follow
[Semantic Versioning](https://semver.org/).

## Unreleased

## 1.0.1 - 2026-12-26
### Changed
- The README opens with what the package is in one short paragraph.
- `@list-picker/vanilla` is `^1.1.4`.

### Fixed
- Giving or removing `onActivate` in a later render no longer restarts the engine: a drag in
  progress goes on, and its release's click activates nothing. Needs vanilla 1.1.4, which reads
  `onActivate` at each click and Enter.

## 1.0.0 - 2026-12-22
The first release.

### Added
- `useBoard(board)`: the Board's Snapshot as React state. A component renders again after each
  change of the Board, and a server render draws the current Snapshot.
- `useListPicker(board, options?)`: the lists and cards your component draws, dragged by pointer
  and moved with the keyboard. It returns the root's callback `ref` and the getters `list`,
  `listHandle`, `cards` and `card`, whose attributes you spread on your elements. A drop or a
  keyboard step changes only the Board; React draws it, and the focus and a keyboard pick-up follow
  the item to its new element.
- Its options are vanilla's `messages`, `onActivate` and `canMove`, read from the latest render.
  Giving or removing `onActivate` restarts the engine, which ends a drag in progress. One engine
  runs under StrictMode.
- The types `ListPicker` and `ListPickerOptions`, and vanilla's `Activation`, `Announcement`,
  `Messages` and `ProposedMove`.
- React 18.3 or 19 as a peer dependency; it runs on `@list-picker/vanilla` 1.1.0 or later.
