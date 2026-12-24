// A zone.js app, in a file of its own: zone.js patches the whole worker's globals.
import "zone.js";
import { Component, NgZone, provideZoneChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import {
  injectBoard,
  ListPickerBoard,
  ListPickerCard,
  ListPickerCards,
  ListPickerList,
} from "@list-picker/angular";
import { Board } from "@list-picker/core";
import { afterEach, expect, it, vi } from "vitest";

type Entity = { id: string };

const board = new Board<Entity, Entity>();
board.addList({ id: "todo" }, null);
board.addList({ id: "done" }, null);
board.addCard("todo", { id: "a" }, null);
board.addCard("todo", { id: "b" }, null);

@Component({
  imports: [ListPickerBoard, ListPickerList, ListPickerCards, ListPickerCard],
  template: `
    <div [lpBoard]="board">
      @for (column of snapshot().lists; track column.list.id) {
        <ul [lpList]="column.list.id" [lpCards]="column.list.id">
          @for (card of column.cards; track card.id) {
            <li [lpCard]="card.id">{{ card.id }}</li>
          }
        </ul>
      }
    </div>
  `,
})
class Lists {
  readonly board = board;
  readonly snapshot = injectBoard(board);
}

function pointer(target: Element, type: string, x: number, y: number) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, button: 0 }),
  );
}

const element = (selector: string) => document.querySelector(selector) as HTMLElement;
const drawn = () =>
  [...document.querySelectorAll("[data-lp-cards]")].map((list) =>
    [...list.querySelectorAll("[data-lp-card]")].map((item) => item.textContent),
  );

afterEach(() => vi.restoreAllMocks());

it("in a zone.js app, a drag's pointer moves run no change detection, and a drop redraws", async () => {
  TestBed.configureTestingModule({ providers: [provideZoneChangeDetection()] });
  const fixture = TestBed.createComponent(Lists);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  // Change detection runs when the zone turns unstable: an event handled inside it does.
  let turns = 0;
  const zone = TestBed.inject(NgZone);
  // A zoneless app's NgZone is a no-op one, whose turns would always be 0.
  expect(zone).toBeInstanceOf(NgZone);
  zone.onUnstable.subscribe(() => turns++);
  const card = element('[data-lp-card="a"]');
  card.getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
  vi.spyOn(document, "elementFromPoint").mockImplementation(() =>
    element('[data-lp-cards="done"]'),
  );
  pointer(card, "pointerdown", 50, 30);
  pointer(card, "pointermove", 70, 30);
  pointer(card, "pointermove", 60, 300);
  await new Promise((resolve) => requestAnimationFrame(resolve));
  expect(turns).toBe(0);
  pointer(card, "pointerup", 60, 300);
  await fixture.whenStable();
  expect(drawn()).toEqual([["b"], ["a"]]);
});
