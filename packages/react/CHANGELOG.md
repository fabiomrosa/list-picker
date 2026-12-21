# Changelog

All notable changes to `@list-picker/react` are documented here, in the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format; versions follow
[Semantic Versioning](https://semver.org/).

## Unreleased
- `useBoard(board)` rewritten from zero, test-first: the Board's Snapshot as React state, a
  component rendering again after each change of the Board (and not for another Board's), the
  subscription ended on unmount; a server render draws the current Snapshot.
