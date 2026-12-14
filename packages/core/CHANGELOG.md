# Changelog

All notable changes to `@list-picker/core`, in the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format; versions follow
[SemVer](https://semver.org/).

## Unreleased

### Added
- The package ships this changelog.

## 1.0.0 - 2026-11-24

### Added
- The first release: `Board`, ordered lists of ordered cards on doubly linked lists with an id
  index (O(1) find, insert, remove and move); `addList`, `addCard`, `moveCard`, `moveList`,
  `removeCard`, `removeList`, `updateList`, `updateCard`, `swapCards`, `getList`, `getCard`,
  `lists`, `cards`, `neighbours`, `listOf`; the `LinkedList` underneath;
  the `move` and `change` events, the move naming its neighbours; `snapshot()` for renderers.
