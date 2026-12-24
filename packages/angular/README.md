# @list-picker/angular

Angular signals for a
[`@list-picker/core`](https://github.com/fabiomrosa/list-picker/tree/main/packages/core) Board:
your templates draw its lists and cards, and the signal keeps them current. It is headless: you
write each card and list, and it ships no styles.

What changed in each version is in the [CHANGELOG](CHANGELOG.md).

## Install

```sh
npm install @list-picker/core @list-picker/angular
```

Angular 21.2 or 22 is a peer dependency. ES modules only.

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
  type ListPickerOptions,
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
    <div [lpBoard]="board" [lpOptions]="options">
      @for (column of snapshot().lists; track column.list.id) {
        <section [lpList]="column.list.id">
          <h2 [lpListHandle]="column.list.id">{{ column.list.title }}</h2>
          <ul [lpCards]="column.list.id">
            @for (card of column.cards; track card.id) {
              <li [lpCard]="card.id">{{ card.text }}</li>
            }
          </ul>
        </section>
      }
    </div>
  `,
})
export class Lists {
  readonly board = board;
  readonly snapshot = injectBoard(board);
  readonly options: ListPickerOptions = {
    // "Done" takes at most three cards, its own moves aside.
    canMove: ({ kind, id, toListId }) =>
      kind === "list" ||
      toListId !== "done" ||
      board.listOf(id)?.id === "done" ||
      [...board.cards("done")].length < 3,
  };
}
```

## API

`injectBoard(board)` returns the Board's Snapshot (`{ lists: [{ list, cards }] }`, frozen) as a
`Signal`: it is set again after each change of the Board, and the Snapshot is the same object until
then. Call it in an injection context, as `inject` (a field initializer, as above, or a
constructor); it unsubscribes when that injector is destroyed, the component's when it is.

Four standalone directives mark your template for the engine, each from an id: `[lpList]` on a
list's element, `[lpListHandle]` on the element a list is dragged by, `[lpCards]` on the element
holding its cards, and `[lpCard]` on a card's. They set the engine's attributes (`data-lp-list`,
`data-lp-list-handle`, `data-lp-cards`, `data-lp-card`), and give a handle and a card
`tabindex="0"`, so the keyboard reaches them, unless your template sets or binds their `tabindex`.
Import them in your component's `imports`.

`[lpBoard]="board"` on the element holding the lists runs the engine there once it is rendered,
outside Angular's zone: a card dragged by pointer or moved with the keyboard changes only the
Board, `injectBoard`'s signal makes Angular draw the move, and the focus and a keyboard pick-up
follow the item to its new element. `[lpOptions]` takes vanilla's options but `moveElements`:
`messages` replaces the announcements' texts, `onActivate({ kind, id })` opens your view of a card
or list on a click or Enter, and `canMove({ kind, id, toListId, beforeId })` refuses a place (see
"Options" in [vanilla's README][vanilla]). The engine calls the latest options' callbacks and
messages, so they may close over the component's state. It stops with the view, and restarts on
another Board, or when `onActivate` is given or removed, since it decides at its start whether a
click and Enter activate: a drag in progress then ends. Changing `onActivate`, `canMove` or
`messages` doesn't. It works the same in a zoneless app and a zone.js one: the drag's pointer moves
run no change detection.

The package also exports the type `ListPickerOptions`, and re-exports vanilla's `Activation`,
`Announcement`, `Messages` and `ProposedMove`.

## License

MIT

[vanilla]: https://github.com/fabiomrosa/list-picker/tree/main/packages/vanilla
