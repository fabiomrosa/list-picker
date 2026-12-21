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
import { useBoard } from "@list-picker/react";

type List = { id: string; title: string };
type Card = { id: string; text: string };

// Made once, outside the component: the Board is the state, not React.
const board = new Board<List, Card>();
board.addList({ id: "todo", title: "To do" }, null);
board.addCard("todo", { id: "a", text: "Write the README" }, null);

export function Lists() {
  const { lists } = useBoard(board);
  return lists.map(({ list, cards }) => (
    <section key={list.id}>
      <h2>{list.title}</h2>
      {cards.map((card) => (
        <p key={card.id}>{card.text}</p>
      ))}
    </section>
  ));
}
```

## API

`useBoard(board)` returns the Board's Snapshot (`{ lists: [{ list, cards }] }`, frozen) as React
state: the component renders again after each change of the Board, and the Snapshot is the same
object until then. A server render draws the current Snapshot.
