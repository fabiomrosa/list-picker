// The Angular test page's board (e2e/angular.html): the demo page's Board, drawn by Angular from
// `injectBoard`, with `[lpBoard]` and the marks. Compiled ahead of time by the package's `ngc`, then
// bundled by esbuild with Angular's linker, from the packages' `dist` (e2e/build-angular.ts).
import { Component, provideZonelessChangeDetection } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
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

type Item = { id: string };

declare global {
  interface Window {
    board: Board<Item, Item>;
    activated: string[];
  }
}

const board = new Board<Item, Item>();
const lists = { todo: ["a", "b", "c", "e", "f", "g"], doing: ["d"], done: [] };
for (const [listId, cards] of Object.entries(lists)) {
  board.addList({ id: listId }, null);
  for (const id of cards) board.addCard(listId, { id }, null);
}
window.board = board; // for the tests
window.activated = [];
// `?refuse=<list>`: a rule refusing every card into that list (`canMove`), for its tests only.
const refused = new URLSearchParams(location.search).get("refuse");

@Component({
  selector: "app-board",
  imports: [ListPickerBoard, ListPickerList, ListPickerListHandle, ListPickerCards, ListPickerCard],
  template: `
    <div id="root" [lpBoard]="board" [lpOptions]="options">
      @for (column of snapshot().lists; track column.list.id) {
        <div [lpList]="column.list.id">
          <h2 [lpListHandle]="column.list.id">{{ column.list.id }}</h2>
          <div [lpCards]="column.list.id">
            @for (card of column.cards; track card.id) {
              <div class="card" [lpCard]="card.id">
                {{ card.id.toUpperCase() }}
                <button type="button" (click)="board.removeCard(card.id)">remove {{ card.id }}</button>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
})
class App {
  readonly board = board;
  readonly snapshot = injectBoard(board);
  readonly options: ListPickerOptions = {
    onActivate: ({ kind, id }) => window.activated.push(`${kind}:${id}`),
    canMove: ({ toListId }) => refused === null || toListId !== refused,
  };
}

bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] }).catch((error) =>
  console.error(error),
);
