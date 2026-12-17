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
import { createDrag } from "@list-picker/vanilla";

const board = new Board<{ id: string }, { id: string }>();
board.addList({ id: "todo" }, null);
board.addCard("todo", { id: "a" }, null);
board.addCard("todo", { id: "b" }, null);

const root = document.getElementById("board") as HTMLElement;
const drag = createDrag(root, board);
window.addEventListener("pagehide", () => drag.destroy());
```

Cards are `[data-lp-card="<id>"]` elements in a list container `[data-lp-cards="<listId>"]`, with
the Board's ids. A card pressed and moved past 4 px is dragged, and dropped where its Placeholder
shows; a list drags by a `[data-lp-list-handle]` inside its `[data-lp-list]`; a focused card, or
handle, moves with Space, the arrows and Space (Esc puts it back).

## Options

`createDrag(root, board, { moveElements: false })` leaves the drop to a renderer that draws from
the Board's Snapshot: a pointer drop then only changes the Board, and the element stays where it
was for the renderer to move. A Board change that removes the dragged card or list, or the list it
would drop into, then cancels the drag. The default, `true`, moves the element itself.
