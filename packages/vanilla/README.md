# @list-picker/vanilla

Lets people reorder the cards of a
[`@list-picker/core`](https://github.com/fabiomrosa/list-picker/tree/main/packages/core) Board in
your own markup, by pointer (mouse, touch, pen). It is headless: you write each card and list, and
it ships no styles. No framework, no runtime dependencies besides the core. Being rewritten from
zero: what works so far is in the [CHANGELOG](CHANGELOG.md).

## Install

```sh
npm install @list-picker/core @list-picker/vanilla
```

## Example

```ts
import { Board } from "@list-picker/core";
import { mount } from "@list-picker/vanilla";

type List = { id: string; title: string };
type Card = { id: string; text: string };

const board = new Board<List, Card>();
board.addList({ id: "todo", title: "To do" }, null);
board.addCard("todo", { id: "a", text: "Write the README" }, null);
board.addCard("todo", { id: "b", text: "Publish" }, null);

const root = document.getElementById("board") as HTMLElement;
const view = mount(root, board, {
  renderList(list) {
    const header = document.createElement("h2");
    header.textContent = list.title;
    return header;
  },
  renderCard(card) {
    const element = document.createElement("div");
    element.textContent = card.text;
    return element;
  },
});
window.addEventListener("pagehide", () => view.destroy());
```

`mount` draws each list as a `[data-lp-list]` holding your header (marked `data-lp-list-handle`) and
a `[data-lp-cards]` container of your cards (each marked `data-lp-card`), and makes headers and
cards focusable. A Renderer returns a new element each time; your own markup can instead be dragged
with `createDrag(root, board, options?)`: cards are `[data-lp-card="<id>"]` elements in a list
container `[data-lp-cards="<listId>"]`, with the Board's ids. A card pressed and moved past 4 px is
dragged, and dropped where its Placeholder shows; a list drags by a `[data-lp-list-handle]` inside
its `[data-lp-list]`; a focused card, or handle, moves with Space, the arrows and Space (Esc puts it
back).

## Options

`mount` and `createDrag` take the same options. `createDrag(root, board, { moveElements: false })`
leaves the drop to a renderer that draws from the Board's Snapshot: a pointer drop or a keyboard
step then only changes the Board, and the element stays where it was for the renderer to move; a
keyboard pick-up and its focus follow the item's id to the element the renderer draws. A Board
change that removes the dragged card or list, or the list it would drop into, then cancels the drag.
The default, `true`, moves the element itself.

Each pick-up, keyboard step, drop and cancel, by keyboard or pointer, is announced to screen readers
in a live region (`aria-live`) appended to `body`, in English: "Picked up Write the README. To do,
position 1 of 2." The item's label is its `aria-label`, else its text, else its id (a list's from
its handle). `messages` replaces any of the four texts:

```ts
import { Board } from "@list-picker/core";
import { createDrag } from "@list-picker/vanilla";

const board = new Board<{ id: string }, { id: string }>();
const root = document.getElementById("board") as HTMLElement;
createDrag(root, board, {
  messages: {
    pickUp: ({ label, listLabel, position, count }) =>
      `${label} pris dans ${listLabel ?? "le tableau"}, ${position} sur ${count}.`,
  },
});
```

`onActivate({ kind, id })` is called on a click on a card or a list's handle that started no
drag, and on Enter on a focused one, to open your own view of it; never on the controls inside
them. Enter never picks up or drops: Space does.

`canMove({ kind, id, toListId, beforeId })` lets your app refuse a place, such as a full list: a
pointer drag never shows its Placeholder there, and is asked again at the drop (a refused drop
cancels); a keyboard step skips to the next place it allows, or does nothing. `toListId` is `null`
for a list; `beforeId` is `null` for the end. Where the item was picked up is always shown as
allowed; a drop there is asked like any other (a refused one moves nothing either way). It is asked
often, so keep it synchronous and cheap.
