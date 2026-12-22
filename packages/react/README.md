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

## Markup, styling and keyboard

The getters give your elements the attributes of vanilla's markup, and cards and list handles move
with the same keys and are announced the same way: see "Markup and styling hooks", "Styling a board"
and "Keyboard" in [vanilla's README][vanilla]. Its styling rule 1 matters most here: cards and
handles need `user-select: none`, or Firefox loses the press after a drop out of a list that
scrolls, since React replaces the dropped card. Give each list and card its id as React's `key`: a
card moved to another list is a new component there, so its local state (an open menu, a draft)
doesn't travel with it; keep what must travel in the card's value or your own store.

## Options

`useListPicker` takes vanilla's options but `moveElements`: `messages` replaces the announcements'
texts, `onActivate({ kind, id })` opens your view of a card or list on a click or Enter, and
`canMove({ kind, id, toListId, beforeId })` refuses a place (see "Options" in
[vanilla's README][vanilla]).
The engine calls the latest render's, so they may close over state:

```tsx
function Planner({ limit }: { limit: number }) {
  const { lists } = useBoard(board);
  const picker = useListPicker(board, {
    onActivate: ({ kind, id }) => console.log(`open ${kind} ${id}`),
    // A list holds at most `limit` cards, its own moves aside.
    canMove: ({ kind, id, toListId }) =>
      kind === "list" ||
      board.listOf(id)?.id === toListId ||
      [...board.cards(toListId ?? "")].length < limit,
  });
  return <div ref={picker.ref}>{lists.length} lists</div>;
}
```

Giving or removing `onActivate` restarts the engine, since it decides at its start whether Enter
activates: a drag in progress then ends. Changing it, or `canMove` and `messages`, doesn't.

## Saving the order

Make the Board once, at module level, and fill it before the first render: not in an effect, which
React's StrictMode runs twice (adding it all twice throws on the first duplicate id). Then save each
`move` event, and put the backend's order back on the Board if a save fails, as "Saving the order"
in [vanilla's README][vanilla] does: `useBoard` draws it, and a focused card keeps its focus and a
keyboard pick-up.

```tsx
import { Board } from "@list-picker/core";
import { useBoard } from "@list-picker/react";
import { createRoot } from "react-dom/client";

type List = { id: string; title: string };
type Card = { id: string; text: string };
type Saved = { lists: { list: List; cards: Card[] }[] };

async function load(): Promise<Saved> {
  const response = await fetch("/api/board");
  if (!response.ok) throw new Error(`GET /api/board: ${response.status}`);
  return response.json();
}

const board = new Board<List, Card>();
board.on("move", async ({ kind, id, toListId, prevId, nextId }) => {
  const response = await fetch(`/api/${kind}s/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ toListId, prevId, nextId }),
  }).catch(() => undefined);
  if (!response?.ok) {
    // Not saved: put the backend's order back, as vanilla's README does.
  }
});

function App() {
  const { lists } = useBoard(board);
  return <p>{lists.length} lists</p>;
}

load().then(({ lists }) => {
  for (const { list, cards } of lists) {
    board.addList(list, null);
    for (const card of cards) board.addCard(list.id, card, null);
  }
  createRoot(document.getElementById("app") as HTMLElement).render(<App />);
});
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
keyboard pick-up follow the item to its new element. Its options are above. The engine stops when
the component unmounts, restarts on another root or Board, and runs once under StrictMode.

The package also exports the types `ListPicker` and `ListPickerOptions`, and re-exports vanilla's
`Activation`, `Announcement`, `Messages` and `ProposedMove`.

[vanilla]: https://github.com/fabiomrosa/list-picker/tree/main/packages/vanilla
