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
board.addCard("todo", { id: "a", text: "Write the README" }, null);
board.addCard("todo", { id: "b", text: "Publish" }, null);

@Component({
  selector: "app-lists",
  imports: [ListPickerList, ListPickerListHandle, ListPickerCards, ListPickerCard],
  template: `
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
  `,
})
export class Lists {
  readonly snapshot = injectBoard(board);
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

## License

MIT
