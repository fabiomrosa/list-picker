// The test page's board: a Board drawn by Angular through @list-picker/angular, which the site
// compiles from the package's source with the page's component.
import { Component } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import {
  injectBoard,
  ListPickerBoard,
  ListPickerCard,
  ListPickerCards,
} from "@list-picker/angular";
import { Board } from "@list-picker/core";

const board = new Board<{ id: string }, { id: string }>();
board.addList({ id: "list" }, null);
for (const id of ["a", "b"]) board.addCard("list", { id }, null);

@Component({
  selector: "app-check",
  imports: [ListPickerBoard, ListPickerCards, ListPickerCard],
  template: `
    <div [lpBoard]="board">
      @for (column of snapshot().lists; track column.list.id) {
        <div [lpCards]="column.list.id">
          @for (card of column.cards; track card.id) {
            <p [lpCard]="card.id">{{ card.id }}</p>
          }
        </div>
      }
    </div>
  `,
})
class Check {
  readonly board = board;
  readonly snapshot = injectBoard(board);
}

bootstrapApplication(Check).catch(console.error);
