# Changelog

All notable changes to `@list-picker/vanilla`, in the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format; versions follow
[SemVer](https://semver.org/).

## Unreleased

## 1.1.0 - 2026-12-14

### Added
- `createDrag(root, board, { moveElements: false })`, for a renderer that draws the board from
  its Snapshot (React, `@list-picker/react`): a drop or a keyboard step changes only the Board,
  and the engine moves no element; a keyboard pick-up follows the item through the redraw, and
  Esc puts the focus back on it; a Board change that removes the dragged item, or the list its
  Placeholder is in, cancels the drag.
- The README's "Saving the order": persisting each move, and putting the server's order back after
  a failed save.
- The package ships this changelog.

## 1.0.1 - 2026-11-25

### Fixed
- A release right after the last pointer move drops where that move pointed (the pending frame
  runs first).
- The Clone is inert and hidden from assistive technology.

## 1.0.0 - 2026-11-24

### Added
- The first release: `createDrag(root, board, options?)`, pointer and keyboard moving of cards
  and lists over the user's markup, with a Clone and a Placeholder, auto-scroll, live
  announcements (`messages`), `onActivate` and `canMove`; `mount(root, board, renderers,
  options?)`, which builds the containers from the user's Renderers and follows the Board by id.
