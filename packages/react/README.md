# @list-picker/react

React hooks for a
[`@list-picker/core`](https://github.com/fabiomrosa/list-picker/tree/main/packages/core) Board:
your components render its lists and cards, and the hooks keep them current. It is headless: you
write each card and list, and it ships no styles. Being rewritten from zero: what works so far is
in the [CHANGELOG](CHANGELOG.md).

## Install

```sh
npm install @list-picker/core @list-picker/react
```

React 18.3 or 19 is a peer dependency.

## Example

```tsx
import { Board } from "@list-picker/core";
import { useBoard, useListPicker } from "@list-picker/react";

type List = { id: string; title: string };
type Card = { id: string; text: string };

// Made once, outside the component: the Board is the state, not React.
const board = new Board<List, Card>();
board.addList({ id: "todo", title: "To do" }, null);
board.addCard("todo", { id: "a", text: "Write the README" }, null);
board.addCard("todo", { id: "b", text: "Publish" }, null);

export function Lists() {
  const { lists } = useBoard(board);
  const picker = useListPicker(board);
  return (
    <div ref={picker.ref} className="board">
      {lists.map(({ list, cards }) => (
        <section key={list.id} {...picker.list(list.id)}>
          <h2 {...picker.listHandle(list.id)}>{list.title}</h2>
          <div {...picker.cards(list.id)}>
            {cards.map((card) => (
              <p key={card.id} {...picker.card(card.id)}>
                {card.text}
              </p>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
```

## API

`useBoard(board)` returns the Board's Snapshot (`{ lists: [{ list, cards }] }`, frozen) as React
state: the component renders again after each change of the Board, and the Snapshot is the same
object until then. A server render draws the current Snapshot.

`useListPicker(board, options?)` drags the lists and cards your component draws, and moves them
with the keyboard. It returns the root's callback `ref` and the attributes of each part, to spread
on your elements:

| Getter | On | Gives |
|---|---|---|
| `ref` | the element holding the lists | starts the engine on it |
| `list(id)` | a list's element | `data-lp-list` |
| `listHandle(id)` | the element a list is dragged by | `data-lp-list-handle`, `tabIndex: 0` |
| `cards(listId)` | the element holding a list's cards | `data-lp-cards` |
| `card(id)` | a card's element | `data-lp-card`, `tabIndex: 0` |

A drop or a keyboard step changes only the Board: `useBoard` renders the move, and the focus and a
keyboard pick-up follow the item to its new element. The options are vanilla's (`messages`,
`onActivate`, `canMove`), without `moveElements`; the engine calls the latest render's. Giving or
removing `onActivate` or `canMove` restarts it, since it decides at its start whether Enter
activates and whether moves are asked: a drag in progress then ends. It stops when the component
unmounts, and runs once under StrictMode.
