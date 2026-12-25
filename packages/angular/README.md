# @list-picker/angular

Lets people reorder the lists and cards of a
[`@list-picker/core`](https://github.com/fabiomrosa/list-picker/tree/main/packages/core) Board that
your Angular template draws, by pointer and keyboard. It is headless: you write each card and
list, and it ships no styles.

What changed in each version is in the [CHANGELOG](CHANGELOG.md).

## Install

```sh
npm install @list-picker/core @list-picker/angular
```

Angular 21.2 or 22 is a peer dependency, zoneless or with zone.js. ES modules only.

## Example

```ts
import { Component } from "@angular/core";
import {
  injectBoard,
  ListPickerBoard,
  ListPickerCard,
  ListPickerCards,
  ListPickerList,
  ListPickerListHandle,
} from "@list-picker/angular";
import { Board } from "@list-picker/core";

type List = { id: string; title: string };
type Card = { id: string; text: string };

// Made once, outside the component: the Board is the state, not Angular.
const board = new Board<List, Card>();
board.addList({ id: "todo", title: "To do" }, null);
board.addList({ id: "done", title: "Done" }, null);
board.addCard("todo", { id: "a", text: "Write the README" }, null);
board.addCard("todo", { id: "b", text: "Publish" }, null);

@Component({
  selector: "app-lists",
  imports: [ListPickerBoard, ListPickerList, ListPickerListHandle, ListPickerCards, ListPickerCard],
  template: `
    <div class="board" [lpBoard]="board">
      @for (column of snapshot().lists; track column.list.id) {
        <section [lpList]="column.list.id">
          <h2 [lpListHandle]="column.list.id">{{ column.list.title }}</h2>
          <div [lpCards]="column.list.id">
            @for (card of column.cards; track card.id) {
              <p [lpCard]="card.id">{{ card.text }}</p>
            }
          </div>
        </section>
      }
    </div>
  `,
})
export class Lists {
  readonly board = board;
  readonly snapshot = injectBoard(board);
}
```

## Markup, styling and keyboard

The directives give your elements the attributes of vanilla's markup, and cards and list handles
move with the same keys and are announced the same way: see "Markup and styling hooks", "Styling a
board" and "Keyboard" in [vanilla's README][vanilla]. Track each list and card by its id
(`track card.id`): a card moved to another list is a new view there, so its component state (an
open menu, a draft) doesn't travel with it; keep what must travel in the card's value or your own
store.

## Options

`[lpOptions]` takes vanilla's options but `moveElements`: `messages` replaces the announcements'
texts, `onActivate({ kind, id })` opens your view of a card or list on a click or Enter, and
`canMove({ kind, id, toListId, beforeId })` refuses a place (see "Options" in
[vanilla's README][vanilla]). The engine calls the latest options' callbacks and messages, so they
may read the component's state:

```ts
import { Component, input } from "@angular/core";
import { ListPickerBoard, type ListPickerOptions } from "@list-picker/angular";
import { Board } from "@list-picker/core";

const board = new Board<{ id: string }, { id: string }>();

@Component({
  selector: "app-planner",
  imports: [ListPickerBoard],
  template: `<div [lpBoard]="board" [lpOptions]="options">…</div>`,
})
export class Planner {
  readonly board = board;
  readonly limit = input(3);
  readonly options: ListPickerOptions = {
    onActivate: ({ kind, id }) => console.log(`open ${kind} ${id}`),
    // A list holds at most `limit` cards, its own moves aside.
    canMove: ({ kind, id, toListId }) =>
      kind === "list" ||
      board.listOf(id)?.id === toListId ||
      [...board.cards(toListId ?? "")].length < this.limit(),
  };
}
```

Giving or removing `onActivate` restarts the engine, since it decides at its start whether a click
and Enter activate: a drag in progress then ends. Changing it, or `canMove` and `messages`,
doesn't.

## Saving the order

Make the Board once, at module level, and fill it from your backend: here before the app starts,
so its first view is the whole board (`injectBoard` would draw a later fill too). Then save each
`move` event, and put the backend's order back on the Board if a save fails, as "Saving the order"
in [vanilla's README][vanilla] does: `injectBoard` draws it, and a focused card keeps its focus and
a keyboard pick-up.

```ts
import { Component } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { injectBoard } from "@list-picker/angular";
import { Board } from "@list-picker/core";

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

@Component({ selector: "app-root", template: `<p>{{ snapshot().lists.length }} lists</p>` })
class App {
  readonly snapshot = injectBoard(board);
}

load().then(({ lists }) => {
  for (const { list, cards } of lists) {
    board.addList(list, null);
    for (const card of cards) board.addCard(list.id, card, null);
  }
  bootstrapApplication(App).catch(console.error);
});
```

## API

`injectBoard(board)` returns the Board's Snapshot (`{ lists: [{ list, cards }] }`, frozen) as a
`Signal`: it is set again after each change of the Board, and the Snapshot is the same object until
then. Call it in an injection context, as `inject` (a field initializer, as above, or a
constructor); it unsubscribes when that injector is destroyed, the component's when it is.

Five standalone directives, which your component lists in its `imports`, run the engine and mark
your template for it:

| Directive | Class | On | Gives |
|---|---|---|---|
| `[lpBoard]="board"` | `ListPickerBoard` | the element holding the lists | runs the engine on it; `[lpOptions]` |
| `[lpList]="id"` | `ListPickerList` | a list's element | `data-lp-list` |
| `[lpListHandle]="id"` | `ListPickerListHandle` | the element a list is dragged by | `data-lp-list-handle`, `tabindex="0"` |
| `[lpCards]="listId"` | `ListPickerCards` | the element holding a list's cards | `data-lp-cards` |
| `[lpCard]="id"` | `ListPickerCard` | a card's element | `data-lp-card`, `tabindex="0"` |

A handle and a card keep a `tabindex` your template sets or binds. `[lpBoard]` runs the engine once
the view is rendered, outside Angular's zone, so the drag's pointer moves run no change detection.
A drop or a keyboard step changes only the Board: `injectBoard`'s signal draws the move, and the
focus and a keyboard pick-up follow the item to its new element. Its options are above. The engine
stops with the view, and restarts on another Board.

The package also exports the type `ListPickerOptions`, and re-exports vanilla's `Activation`,
`Announcement`, `Messages` and `ProposedMove`.

## License

MIT

[vanilla]: https://github.com/fabiomrosa/list-picker/tree/main/packages/vanilla
