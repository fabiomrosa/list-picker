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

ES modules only; the types need TypeScript 5 or later.

## Example

```html
<div id="board">
  <ul data-lp-cards="todo">
    <li data-lp-card="a">Write the README</li>
    <li data-lp-card="b">Publish</li>
  </ul>
</div>
```

```ts
import { Board } from "@list-picker/core";
import { createDrag } from "@list-picker/vanilla";

type List = { id: string; title: string };
type Card = { id: string; text: string };

const board = new Board<List, Card>();
board.addList({ id: "todo", title: "To do" }, null);
board.addCard("todo", { id: "a", text: "Write the README" }, null);
board.addCard("todo", { id: "b", text: "Publish" }, null);

const root = document.getElementById("board") as HTMLElement;
const drag = createDrag(root, board);
window.addEventListener("pagehide", () => drag.destroy());
```

Cards are `[data-lp-card="<id>"]` elements inside a list container `[data-lp-cards="<listId>"]`,
the ids of the Board's cards and lists. A card pressed and moved past 4 px is picked up: hidden
and marked `data-lp-dragging` until the release.

## License

MIT
