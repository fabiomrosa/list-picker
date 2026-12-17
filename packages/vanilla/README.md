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

const board = new Board<{ id: string }, { id: string }>();
board.addList({ id: "todo" }, null);
board.addCard("todo", { id: "a" }, null);
board.addCard("todo", { id: "b" }, null);

const root = document.getElementById("board") as HTMLElement;
const drag = createDrag(root, board);
window.addEventListener("pagehide", () => drag.destroy());
```

Cards are `[data-lp-card="<id>"]` elements in a list container `[data-lp-cards="<listId>"]`, with
the Board's ids. A card pressed and moved past 4 px is picked up until the release.

## License

MIT
