# Changelog

All notable changes to `@list-picker/core` are documented here, in the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format; versions follow
[Semantic Versioning](https://semver.org/).

## Unreleased
### Changed
- The README opens with what the package is in one short paragraph; its example's last comment
  fits 80 columns, and the API table's second column is named.

## 1.0.1 - 2026-12-22
### Changed
- The code is rewritten from zero, test-first. The API, its errors and its events are 1.0.0's;
  only the doc comments in the type declarations differ. The README links to `@list-picker/vanilla`
  on npm.
- The package ships its CHANGELOG.

## 1.0.0 - 2026-11-24
- The first release, from the code before the rewrite (`list-picker-legacy`, tag `v1.0.0`):
  - `LinkedList` (`size`, `first`, `last`, `get`, `has`, `insertBefore`, `replace`, `remove`,
    iteration) and `Node`;
  - `Board`: `addList`, `addCard`, `updateList`, `updateCard`, `removeList`, `removeCard`,
    `moveCard`, `moveList`, `swapCards`, `getList`, `getCard`, `lists`, `listOf`, `cards`,
    `neighbours`;
  - `on` with `MoveEvent` and `BoardEvents`, and `snapshot()` with `Snapshot`.
