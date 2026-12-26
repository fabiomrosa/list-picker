import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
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
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Entity = { id: string };

function makeBoard() {
  const board = new Board<Entity, Entity>();
  board.addList({ id: "todo" }, null);
  board.addList({ id: "done" }, null);
  board.addCard("todo", { id: "a" }, null);
  board.addCard("todo", { id: "b" }, null);
  return board;
}

/** The Board the next `Lists` draws. */
let drawnBoard: Board<Entity, Entity>;

/** A board Angular draws from `drawnBoard`'s Snapshot; the engine runs on `engineBoard`. */
@Component({
  imports: [ListPickerBoard, ListPickerList, ListPickerListHandle, ListPickerCards, ListPickerCard],
  template: `
    <div [lpBoard]="engineBoard()" [lpOptions]="options()">
      @for (column of snapshot().lists; track column.list.id) {
        <section [lpList]="column.list.id">
          <h2 [lpListHandle]="column.list.id">{{ column.list.id }}</h2>
          <ul [lpCards]="column.list.id">
            @for (card of column.cards; track card.id) {
              <li [lpCard]="card.id">{{ card.id }}</li>
            }
          </ul>
        </section>
      }
    </div>
  `,
})
class Lists {
  readonly snapshot = injectBoard(drawnBoard);
  readonly engineBoard = signal(drawnBoard);
  readonly options = signal<ListPickerOptions>({});
}

function pointer(target: Element, type: string, x: number, y: number) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, button: 0 }),
  );
}

/** A keydown on the focused element; the event, to read `defaultPrevented`. */
function key(name: string) {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
  (document.activeElement ?? document.body).dispatchEvent(event);
  return event;
}

const element = (selector: string) => document.querySelector(selector) as HTMLElement;
const card = (id: string) => element(`[data-lp-card="${id}"]`);
/** The DOM's order: each list's cards. */
const drawn = () =>
  [...document.querySelectorAll("[data-lp-cards]")].map((list) =>
    [...list.querySelectorAll("[data-lp-card]")].map((item) => item.textContent),
  );
const leftovers = () => document.querySelectorAll("[data-lp-placeholder], [data-lp-clone]");
const cardsOf = (board: Board<Entity, Entity>) => [
  [...board.cards("todo")].map(({ id }) => id),
  [...board.cards("done")].map(({ id }) => id),
];

describe("[lpBoard]", () => {
  let board: Board<Entity, Entity>;
  let fixture: ComponentFixture<Lists>;
  let under: Element | null;
  beforeEach(async () => {
    board = makeBoard();
    drawnBoard = board;
    under = null;
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => under);
    fixture = TestBed.createComponent(Lists);
    await fixture.whenStable();
  });
  afterEach(() => vi.restoreAllMocks());

  /** Presses card a and drags it past the threshold. */
  function pickUpA() {
    card("a").getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
    pointer(card("a"), "pointerdown", 50, 30);
    pointer(card("a"), "pointermove", 70, 30);
  }
  /** Picks card a up and drags it over the empty "done" list, its Placeholder there. */
  async function dragAToDone(picked = false) {
    if (!picked) pickUpA();
    under = element('[data-lp-cards="done"]');
    pointer(card("a"), "pointermove", 60, 300);
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }

  it("a pointer drop changes only the Board, and Angular draws the card in its new list", async () => {
    await dragAToDone();
    pointer(card("a"), "pointerup", 60, 300);
    expect(cardsOf(board)).toEqual([["b"], ["a"]]);
    expect(drawn()).toEqual([["a", "b"], []]);
    await fixture.whenStable();
    expect(drawn()).toEqual([["b"], ["a"]]);
    expect(leftovers()).toHaveLength(0);
  });

  it.each(["given", "removed"])(
    "a drag goes on through options where onActivate is %s, and its release's click activates nothing",
    async (how) => {
      const activated: string[] = [];
      const withIt = { onActivate: ({ id }: { id: string }) => activated.push(id) };
      fixture.componentInstance.options.set(how === "given" ? {} : withIt);
      await fixture.whenStable();
      pickUpA();
      fixture.componentInstance.options.set(how === "given" ? withIt : {});
      await fixture.whenStable();
      // Removed, only the Clone can tell: no `onActivate` is left for the click to call.
      expect(element("[data-lp-clone]")).not.toBeNull();
      pointer(card("a"), "pointerup", 70, 30);
      card("a").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
      expect(activated).toEqual([]);
    },
  );

  it("a keyboard step changes the Board, and the pick-up and the focus follow Angular's new element", async () => {
    card("a").focus();
    key(" ");
    key("ArrowRight");
    await fixture.whenStable();
    expect(drawn()).toEqual([["b"], ["a"]]);
    expect(document.activeElement).toBe(card("a"));
    expect(card("a").hasAttribute("data-lp-grabbed")).toBe(true);
    key("ArrowLeft");
    await fixture.whenStable();
    expect(drawn()).toEqual([["a", "b"], []]);
    expect(document.activeElement).toBe(card("a"));
    key(" ");
    expect(card("a").hasAttribute("data-lp-grabbed")).toBe(false);
  });

  it("asks a canMove given in later options, the drag going on through the change", async () => {
    pickUpA();
    fixture.componentInstance.options.set({ canMove: ({ toListId }) => toListId !== "done" });
    await fixture.whenStable();
    await dragAToDone(true);
    expect(element("[data-lp-clone]")).not.toBeNull();
    expect(element('[data-lp-cards="done"] [data-lp-placeholder]')).toBeNull();
    pointer(card("a"), "pointerup", 60, 300);
    await fixture.whenStable();
    expect(cardsOf(board)).toEqual([["a", "b"], []]);
  });

  it("calls the onActivate given at the start on Enter", async () => {
    const activated: string[] = [];
    fixture.destroy();
    fixture = TestBed.createComponent(Lists);
    fixture.componentInstance.options.set({ onActivate: ({ id }) => activated.push(id) });
    await fixture.whenStable();
    card("a").focus();
    expect(key("Enter").defaultPrevented).toBe(true);
    expect(activated).toEqual(["a"]);
  });

  it("restarts the engine on another Board given to it", async () => {
    const other = makeBoard();
    fixture.componentInstance.engineBoard.set(other);
    await fixture.whenStable();
    // Each engine adds one live region, and removes it when destroyed.
    expect(document.querySelectorAll("[data-lp-live]")).toHaveLength(1);
    card("a").focus();
    key(" ");
    key("ArrowRight");
    key(" ");
    expect(cardsOf(other)).toEqual([["b"], ["a"]]);
    expect(cardsOf(board)).toEqual([["a", "b"], []]);
  });

  it("a view destroyed during a drag leaves no engine, Clone, Placeholder or listener", async () => {
    await dragAToDone();
    expect(leftovers()).not.toHaveLength(0);
    const removed = vi.spyOn(document, "removeEventListener");
    fixture.destroy();
    expect(leftovers()).toHaveLength(0);
    expect(document.querySelectorAll("[data-lp-live]")).toHaveLength(0);
    // The drag's only listener on `document`.
    expect(removed).toHaveBeenCalledWith("keydown", expect.any(Function), true);
    // The root stays in the document after the view's destruction: no engine is left on it.
    pointer(card("a"), "pointerup", 60, 300);
    expect(cardsOf(board)).toEqual([["a", "b"], []]);
  });
});

describe("[lpBoard]: later options", () => {
  let fixture: ComponentFixture<Lists>;
  beforeEach(async () => {
    drawnBoard = makeBoard();
    fixture = TestBed.createComponent(Lists);
    await fixture.whenStable();
  });
  const setOptions = async (options: ListPickerOptions) => {
    fixture.componentInstance.options.set(options);
    await fixture.whenStable();
  };

  it("activates on a click and Enter once onActivate is given, and leaves them alone without it", async () => {
    const activated: string[] = [];
    card("a").focus();
    expect(key("Enter").defaultPrevented).toBe(false);
    await setOptions({ onActivate: ({ id }) => activated.push(id) });
    card("a").focus();
    expect(key("Enter").defaultPrevented).toBe(true);
    card("b").click();
    expect(activated).toEqual(["a", "b"]);
    await setOptions({});
    card("a").focus();
    expect(key("Enter").defaultPrevented).toBe(false);
    card("b").click();
    expect(activated).toEqual(["a", "b"]);
  });

  it("keeps the engine, and a pick-up, when onActivate is changed for another", async () => {
    const activated: string[] = [];
    await setOptions({ onActivate: () => activated.push("first") });
    card("a").focus();
    key(" ");
    await setOptions({ onActivate: () => activated.push("second") });
    expect(card("a").hasAttribute("data-lp-grabbed")).toBe(true);
    key(" ");
    card("b").click();
    expect(activated).toEqual(["second"]);
  });

  it("speaks the latest options' messages", async () => {
    card("a").focus();
    key(" ");
    expect(element("[data-lp-live]").textContent).toBe("Picked up a. todo, position 1 of 2.");
    key("Escape");
    await setOptions({ messages: { pickUp: ({ label }) => `Got ${label}` } });
    card("a").focus();
    key(" ");
    expect(element("[data-lp-live]").textContent).toBe("Got a");
    key("Escape");
  });
});
