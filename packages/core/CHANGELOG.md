# Changelog

All notable changes to `@list-picker/core` are documented here, in the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format; versions follow
[Semantic Versioning](https://semver.org/).

## Unreleased
- `LinkedList` and `Node` rewritten from zero, test-first, with 1.0.0's API and errors, except
  `LinkedList.replace`, missing until it comes back before the next release.
- `Board` rewritten from zero with 1.0.0's `addList`, `addCard`, `removeList`, `removeCard`,
  `moveCard`, `moveList`, `getList`, `getCard`, `listOf`, `lists` and `cards`, and their errors;
  its other methods come back before the next release.

## 1.0.0 - 2026-11-24
- The first release, from the code before the rewrite (`list-picker-legacy`, tag `v1.0.0`):
  - `LinkedList` (`size`, `first`, `last`, `get`, `has`, `insertBefore`, `replace`, `remove`,
    iteration) and `Node`;
  - `Board`: `addList`, `addCard`, `updateList`, `updateCard`, `removeList`, `removeCard`,
    `moveCard`, `moveList`, `swapCards`, `getList`, `getCard`, `lists`, `listOf`, `cards`,
    `neighbours`;
  - `on` with `MoveEvent` and `BoardEvents`, and `snapshot()` with `Snapshot`.
