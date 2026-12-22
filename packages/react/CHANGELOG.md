# Changelog

All notable changes to `@list-picker/react` are documented here, in the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format; versions follow
[Semantic Versioning](https://semver.org/).

## Unreleased
- `useBoard(board)` rewritten from zero, test-first: the Board's Snapshot as React state, a
  component rendering again after each change of the Board (and not for another Board's), the
  subscription ended on unmount; a server render draws the current Snapshot.
- `useListPicker(board, options?)`: the callback `ref` of the root and the getters `list`,
  `listHandle`, `cards` and `card`, the attributes the engine finds each part by (a handle and a
  card focusable); the engine runs on the root with `moveElements: false`, so a pointer drop or a
  keyboard step changes only the Board and React draws it, a keyboard pick-up and the focus
  following React's new element; an `onActivate` or `canMove` given at the engine's start is called
  as the latest render has it, the drag going on through a render; the engine stops on unmount.
  `Activation`, `Announcement`, `Messages` and `ProposedMove` are re-exported from vanilla.
- `useListPicker`'s options all come from the latest render: `messages` are read per announcement,
  a `canMove` given later is asked, and giving or removing `onActivate` restarts the engine, so
  Enter activates only with an `onActivate` (a drag in progress ends). One engine runs under
  StrictMode. Checked once with React 18.3, the peer range's floor.
- Checked in Chrome on a React test page: drops across lists and of a list, a refused drop,
  keyboard steps of a card and a list, Esc, a Board change from outside during a pick-up (the
  focus stays), Enter activating; no page error or React warning.
- The README: the install, a full example, the markup, styling and keyboard as vanilla's, the
  options from the latest render (and the restart on `onActivate`), saving the order with the Board
  made at module level, and the API; each `tsx` block type-checked against the packed packages.
- The README asks for `user-select: none` on cards and handles (vanilla's styling rule 1): without
  it, Firefox loses the press after a drop out of a list that scrolls.
