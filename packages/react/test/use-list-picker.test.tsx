// @vitest-environment happy-dom
import { Board } from "@list-picker/core";
import { type ListPickerOptions, useBoard, useListPicker } from "@list-picker/react";
import { act, cleanup, render } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Entity = { id: string };

/** A board drawn by React from the Snapshot, in the markup the hook's getters give. */
function Lists(props: { board: Board<Entity, Entity>; options?: ListPickerOptions }) {
  const { lists } = useBoard(props.board);
  const picker = useListPicker(props.board, props.options);
  return (
    <div ref={picker.ref}>
      {lists.map(({ list, cards }) => (
        <section key={list.id} {...picker.list(list.id)}>
          <h2 {...picker.listHandle(list.id)}>{list.id}</h2>
          <ul {...picker.cards(list.id)}>
            {cards.map((card) => (
              <li key={card.id} {...picker.card(card.id)}>
                {card.id}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function makeBoard() {
  const board = new Board<Entity, Entity>();
  board.addList({ id: "todo" }, null);
  board.addList({ id: "done" }, null);
  board.addCard("todo", { id: "a" }, null);
  board.addCard("todo", { id: "b" }, null);
  return board;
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

describe("useListPicker", () => {
  let board: Board<Entity, Entity>;
  let under: Element | null;
  beforeEach(() => {
    board = makeBoard();
    under = null;
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => under);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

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
    await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));
  }

  it("gives each list, handle, cards container and card the engine's attributes", () => {
    render(<Lists board={board} />);
    expect(element('[data-lp-list="todo"]').tagName).toBe("SECTION");
    expect(element('[data-lp-list="todo"] [data-lp-list-handle]').tabIndex).toBe(0);
    expect(element('[data-lp-cards="todo"]').tagName).toBe("UL");
    expect(card("a").tabIndex).toBe(0);
  });

  it("a pointer drop changes only the Board, and React draws the card in its new list", async () => {
    render(<Lists board={board} />);
    await dragAToDone();
    act(() => pointer(card("a"), "pointerup", 60, 300));
    expect([[...board.cards("todo")], [...board.cards("done")]]).toEqual([
      [{ id: "b" }],
      [{ id: "a" }],
    ]);
    expect(drawn()).toEqual([["b"], ["a"]]);
    expect(leftovers()).toHaveLength(0);
  });

  it("a keyboard step changes the Board, and the pick-up and the focus follow React's new element", async () => {
    render(<Lists board={board} />);
    act(() => card("a").focus());
    act(() => key(" "));
    // Async: the engine finds React's new element in a MutationObserver's callback.
    await act(async () => key("ArrowRight"));
    expect(drawn()).toEqual([["b"], ["a"]]);
    expect(document.activeElement).toBe(card("a"));
    expect(card("a").hasAttribute("data-lp-grabbed")).toBe(true);
    await act(async () => key("ArrowLeft"));
    expect(drawn()).toEqual([["a", "b"], []]);
    expect(document.activeElement).toBe(card("a"));
    act(() => key(" "));
    expect(card("a").hasAttribute("data-lp-grabbed")).toBe(false);
  });

  it("asks a canMove given in a later render, the drag going on through the render", async () => {
    const { rerender } = render(<Lists board={board} />);
    pickUpA();
    rerender(<Lists board={board} options={{ canMove: ({ toListId }) => toListId !== "done" }} />);
    await dragAToDone(true);
    expect(element("[data-lp-clone]")).not.toBeNull();
    expect(element('[data-lp-cards="done"] [data-lp-placeholder]')).toBeNull();
    act(() => pointer(card("a"), "pointerup", 60, 300));
    expect(drawn()).toEqual([["a", "b"], []]);
  });

  it.each(["given", "removed"])(
    "a drag goes on through a render where onActivate is %s, and its release's click activates nothing",
    (how) => {
      const activated: string[] = [];
      const withIt = { onActivate: ({ id }: { id: string }) => activated.push(id) };
      const { rerender } = render(<Lists board={board} options={how === "given" ? {} : withIt} />);
      pickUpA();
      rerender(<Lists board={board} options={how === "given" ? withIt : {}} />);
      // Removed, only the Clone can tell: no `onActivate` is left for the click to call.
      expect(element("[data-lp-clone]")).not.toBeNull();
      act(() => pointer(card("a"), "pointerup", 70, 30));
      card("a").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
      expect(activated).toEqual([]);
    },
  );

  it("an unmount during a drag leaves no Clone, Placeholder or listener", async () => {
    const { unmount } = render(<Lists board={board} />);
    await dragAToDone();
    expect(leftovers()).not.toHaveLength(0);
    const removed = vi.spyOn(document, "removeEventListener");
    unmount();
    expect(leftovers()).toHaveLength(0);
    expect(removed).toHaveBeenCalled();
    pointer(document.body, "pointerup", 60, 300);
    expect([...board.cards("done")]).toEqual([]);
  });
});

describe("useListPicker: options of a later render", () => {
  let board: Board<Entity, Entity>;
  beforeEach(() => {
    board = makeBoard();
  });
  afterEach(cleanup);

  it("activates on Enter once a render gives onActivate, and leaves Enter alone again without it", () => {
    const activated: string[] = [];
    const onActivate = ({ id }: { id: string }) => activated.push(id);
    const { rerender } = render(<Lists board={board} />);
    act(() => card("a").focus());
    expect(key("Enter").defaultPrevented).toBe(false);
    rerender(<Lists board={board} options={{ onActivate }} />);
    act(() => card("a").focus());
    expect(key("Enter").defaultPrevented).toBe(true);
    expect(activated).toEqual(["a"]);
    rerender(<Lists board={board} />);
    act(() => card("a").focus());
    expect(key("Enter").defaultPrevented).toBe(false);
    expect(activated).toEqual(["a"]);
  });

  it("speaks the messages of the latest render", () => {
    const { rerender } = render(<Lists board={board} />);
    act(() => card("a").focus());
    act(() => key(" "));
    expect(element("[data-lp-live]").textContent).toBe("Picked up a. todo, position 1 of 2.");
    act(() => key("Escape"));
    rerender(
      <Lists board={board} options={{ messages: { pickUp: ({ label }) => `Got ${label}` } }} />,
    );
    act(() => card("a").focus());
    act(() => key(" "));
    expect(element("[data-lp-live]").textContent).toBe("Got a");
    act(() => key("Escape"));
  });

  it("runs one engine under StrictMode, and none after the unmount", () => {
    const { unmount } = render(
      <StrictMode>
        <Lists board={board} />
      </StrictMode>,
    );
    // Each engine adds one live region, and removes it when destroyed.
    expect(document.querySelectorAll("[data-lp-live]")).toHaveLength(1);
    unmount();
    expect(document.querySelectorAll("[data-lp-live]")).toHaveLength(0);
  });
});
