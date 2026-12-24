import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import {
  injectBoard,
  ListPickerCard,
  ListPickerCards,
  ListPickerList,
  ListPickerListHandle,
} from "@list-picker/angular";
import { Board } from "@list-picker/core";
import { describe, expect, it } from "vitest";

type Entity = { id: string; title: string };

/** The Board the next `Lists` draws. */
let board: Board<Entity, Entity>;

@Component({
  imports: [ListPickerList, ListPickerListHandle, ListPickerCards, ListPickerCard],
  template: `
    @for (column of snapshot().lists; track column.list.id) {
      <section [lpList]="column.list.id">
        <h2 [lpListHandle]="column.list.id">{{ column.list.title }}</h2>
        <ul [lpCards]="column.list.id">
          @for (card of column.cards; track card.id) {
            @if (card.id === "b") {
              <li [lpCard]="card.id" tabindex="-1">{{ card.title }}</li>
            } @else if (card.id === "c") {
              <li [lpCard]="card.id" [tabIndex]="-1">{{ card.title }}</li>
            } @else {
              <li [lpCard]="card.id">{{ card.title }}</li>
            }
          }
        </ul>
      </section>
    }
  `,
})
class Lists {
  readonly snapshot = injectBoard(board);
}

/** `Lists` drawing a new Board: To do, with the cards a, b and c (b's tabindex set, c's bound). */
async function draw() {
  board = new Board<Entity, Entity>();
  board.addList({ id: "todo", title: "To do" }, null);
  board.addCard("todo", { id: "a", title: "A" }, null);
  board.addCard("todo", { id: "b", title: "B" }, null);
  board.addCard("todo", { id: "c", title: "C" }, null);
  const fixture = TestBed.createComponent(Lists);
  await fixture.whenStable();
  return { fixture, root: fixture.nativeElement as HTMLElement };
}

const attribute = (root: HTMLElement, name: string) =>
  [...root.querySelectorAll(`[${name}]`)].map((element) => element.getAttribute(name));

describe("the marks", () => {
  it("give each element of the template the engine's attribute, and again after a change", async () => {
    const { fixture, root } = await draw();
    expect(attribute(root, "data-lp-list")).toEqual(["todo"]);
    expect(attribute(root, "data-lp-list-handle")).toEqual(["todo"]);
    expect(attribute(root, "data-lp-cards")).toEqual(["todo"]);
    expect(attribute(root, "data-lp-card")).toEqual(["a", "b", "c"]);
    board.moveCard("a", "todo", null);
    await fixture.whenStable();
    expect(attribute(root, "data-lp-card")).toEqual(["b", "c", "a"]);
  });

  it("make a handle and a card focusable, unless the template sets or binds their tabindex", async () => {
    const { root } = await draw();
    expect(root.querySelector("[data-lp-list-handle]")?.getAttribute("tabindex")).toBe("0");
    expect(root.querySelector("[data-lp-card='a']")?.getAttribute("tabindex")).toBe("0");
    expect(root.querySelector("[data-lp-card='b']")?.getAttribute("tabindex")).toBe("-1");
    expect(root.querySelector("[data-lp-card='c']")?.getAttribute("tabindex")).toBe("-1");
  });
});
