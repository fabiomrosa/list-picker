# Changelog

All notable changes to `@list-picker/vanilla` are documented here, in the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format; versions follow
[Semantic Versioning](https://semver.org/).

## Unreleased

## 1.1.6 - 2026-12-28
### Fixed
- Enter on a card that is itself an `<input>` button (`submit`, `image`, `reset`, `button`) does
  what a click does: it activates once and submits or resets the form, or runs the input's own
  click (with `onActivate`, it only activated before), as 1.1.5 did for link and button cards.
- Enter on a list's handle that is itself a button clicks nothing, as its pointer click (the
  pointer capture sends that to the list), now without `onActivate` too: it no longer submits a
  form or runs the handle's own click listener. This narrows 1.1.4's "without it, Enter's default
  goes on" for such handles.
- A form around the board reads a form-associated custom element's value once during a drag, a
  FormData value too: the Clone's controls also get `form=""`, which names no form, so they leave
  the form's entries, `form.elements` and its validation (1.1.5 only removed their `name`, which
  a FormData value doesn't need); the Placeholder of a card that is itself one gets it too. The
  Clone's `<output>`, `<fieldset>` and `<object>` copies leave `form.elements` as well.

## 1.1.5 - 2026-12-28
### Fixed
- A form around the board reads a dragged card's named controls once during the drag: the Clone's
  controls lose their `name` (`input`, `button`, `select`, `textarea`, `details` and
  form-associated custom elements, the Clone itself too); an icon that draws by its `name` keeps
  it. A card that is itself a radio button keeps its check (1.1.4 covered only radio buttons inside
  a card), and an open `<details name>` shows open in the Clone.
- The Placeholder is `inert` and `aria-hidden`, and a `<button>` or `<input>` one is
  `type="button"`: a button card's Placeholder is no longer focusable, announced, or a form's
  default button (Enter in a text field submitted the form with it).
- Enter or Space held down on a card or a list's handle does one thing: the repeats no longer
  click a card or handle that is a button or a link again (activating, submitting or following it
  each time), nor scroll the page (Chrome). Enter on a picked-up card does nothing; it no longer
  clicks a button or link card. The controls inside a card keep their keys.
- Enter on a card that is itself a link or a button does what a click does: it activates once and
  follows the link or submits the form (with `onActivate`, it only activated before). A list's
  handle that is a button still only activates with `onActivate`, as its click does: a pressed
  handle's click goes to its list.

## 1.1.4 - 2026-12-26
### Changed
- `onActivate` is read at each click and Enter, not once at `createDrag`: given or removed on the
  options object later, it takes effect at the next one; without it, Enter's default goes on.

### Fixed
- A card holding a checked radio button keeps it checked after a drag: the Clone's radio buttons
  leave the card's group, where the copy took the check from the card's.
- A Board listener calling `destroy()` during a pointer drop no longer leaves the item where it was
  picked up: the DOM follows the Board's move.
- A card that is itself a `<button>` or an `<a href>` drags, and activates on a click; before, a
  press on it started nothing and its click activated nothing.
- A `root` that is itself a `[data-lp-list]` no longer drags itself by its handle, moves with the
  keyboard or activates as a list; its cards still do.
- In Firefox, a card that is itself a link, or a press on an image inside a card, drags the card:
  the engine prevents the browser's own drag while a press of its own is under way.
- Esc held down after it cancels a drag or a keyboard pick-up: its repeats reach no Esc handler of
  the page either. After Esc cancels a pointer drag, the focus goes back to the card, or the
  control in it, that held it at the press (Chrome and Firefox had left it on `body`).

## 1.1.3 - 2026-12-25
### Fixed
- With `moveElements: false`, keys pressed faster than the renderer draws each step all count
  (zoneless Angular draws a step after the key): a card's ↑ ↓ ← → and a list's ← → step from the
  Board's order, among the items the page draws; a pick-up's place, where Esc puts the item back,
  is the Board's; and a Space drop puts the focus back on the item once the renderer has drawn it.

## 1.1.2 - 2026-12-25
### Fixed
- With `moveElements: false`, Esc puts the focus back on the item when the renderer draws it in a
  timer or an animation frame of its own (zoneless Angular in WebKit), not only during the key's
  event: the engine tries again a frame after its timer.

## 1.1.1 - 2026-12-23
### Changed
- The README opens with what the package is in one short paragraph; its code fits 80 columns,
  and the keys table's second column is named.

### Fixed
- `mount` draws a change made during its own redraw (a focus or blur listener saving a value as
  the focus moves to a redrawn element): the page no longer keeps the element drawn before it
  beside the new one. Such a listener must save only a real change: a new object on every focus
  or blur now draws again without end (the README's `mount`).

## 1.1.0 - 2026-12-22
The code is rewritten from zero, test-first; the API is 1.0.1's, with one option added.

### Added
- `moveElements` (`DragOptions`, default `true`): `false` leaves a drop and a keyboard step to a
  renderer that draws from the Board's Snapshot (React, `@list-picker/react`). The element stays
  where it was; a keyboard pick-up and the focus follow the item's id to the element the renderer
  draws, and Esc gives the focus back to it. A Board change that removes the dragged item, or the
  list it would drop into, cancels the drag.

### Changed
- A press puts an inline `user-select: none` on the pressed item until it ends, then gives back
  the item's own, so a press selects no text.
- The focus moving from a picked-up card into one of its own controls keeps the pick-up; leaving
  the card drops it, as before.
- At a drop where the item never left its place, `canMove` gets the item's own id as `beforeId`
  (it got the next item's). Either way nothing moves.
- The package ships its CHANGELOG.

### Fixed
- The Esc that cancels a drag or a keyboard pick-up no longer reaches the page's own Esc handlers
  (a dialog around the board closed too); a pointer drag's is also `preventDefault`ed.
- A Board change made outside the engine (a failed save put back) no longer loses the focus of the
  card `mount` moves, nor ends a keyboard pick-up; the page scrolls to the card, as for any focus.
- A `canMove` that throws cancels the drag, then rethrows (the drag stayed stuck).
- Esc or `destroy()` during a pointer drag releases the pointer capture.
- `mount` writes the Board's id on a Renderer's element that already had a `data-lp-card`.
- Auto-scroll stops at the end of a container on a zoomed page.

## 1.0.1 - 2026-11-25
- The Clone is `inert` and hidden from assistive technology.
- A release runs the last move's pending frame before the drop (a quick flick in WebKit).

## 1.0.0 - 2026-11-24
- The first release, from the code before the rewrite (`list-picker-legacy`, tag `v1.0.0`):
  `mount` (the containers drawn from Renderers, kept in step with the Board by id) and
  `createDrag` (pointer and keyboard moves of cards and lists, the Clone and the Placeholder,
  auto-scroll, live announcements), with the `messages`, `onActivate` and `canMove` options.
