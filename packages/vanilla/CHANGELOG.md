# Changelog

All notable changes to `@list-picker/vanilla` are documented here, in the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format; versions follow
[Semantic Versioning](https://semver.org/).

## Unreleased
- `createDrag(root, board)` rewritten from zero, test-first: a press on a `[data-lp-card]` moved
  past 4 px picks the card up, hidden and marked `data-lp-dragging` until the release, which shows
  it again with its own inline `display`; `destroy()` removes every listener.

## 1.0.1 - 2026-11-25
- The Clone is `inert` and hidden from assistive technology, so its copied controls are neither
  reachable nor announced.
- A release runs the last move's pending frame before the drop: a quick flick (WebKit fires the
  moves and the release in one frame) drops where it points.

## 1.0.0 - 2026-11-24
- The first release, from the code before the rewrite (`list-picker-legacy`, tag `v1.0.0`):
  `mount` (the containers drawn from Renderers, kept in step with the Board by id) and
  `createDrag` (pointer and keyboard moves of cards and lists, the Clone and the Placeholder,
  auto-scroll, live announcements), with the `messages`, `onActivate` and `canMove` options.
