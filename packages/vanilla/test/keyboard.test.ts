// @vitest-environment happy-dom
import { Board, type MoveEvent } from "@list-picker/core";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDrag, type Drag } from "../src/index.ts";

type Entity = { id: string };

/** Three lists in the engine's markup (DEC-38), focusable cards, and the Board behind them. */
function setup() {
  document.body.innerHTML = `
    <div id="root">
      <ul data-lp-cards="todo">
        <li data-lp-card="a" tabindex="0">A <button type="button">×</button></li>
        <li data-lp-card="b" tabindex="0">B</li>
        <li data-lp-card="c" tabindex="0">C</li>
      </ul>
      <ul data-lp-cards="doing"><li data-lp-card="d" tabindex="0">D</li></ul>
      <ul data-lp-cards="done"></ul>
    </div>
    <input id="elsewhere">`;
  const board = new Board<Entity, Entity>();
  for (const id of ["todo", "doing", "done"]) board.addList({ id }, null);
  for (const id of ["a", "b", "c"]) board.addCard("todo", { id }, null);
  board.addCard("doing", { id: "d" }, null);
  const root = document.getElementById("root") as HTMLElement;
  const card = (id: string) => root.querySelector(`[data-lp-card="${id}"]`) as HTMLElement;
  const moves: MoveEvent[] = [];
  board.on("move", (event) => moves.push(event));
  return { root, board, card, moves };
}

function key(target: Element, name: string, repeat = false) {
  const event = new KeyboardEvent("keydown", {
    key: name,
    repeat,
    bubbles: true,
    cancelable: true,
  });
  target.dispatchEvent(event);
  return event;
}

describe("createDrag: a card picked up with the keyboard", () => {
  let ctx: ReturnType<typeof setup>;
  let drag: Drag;
  beforeEach(() => {
    ctx = setup();
    drag = createDrag(ctx.root, ctx.board);
  });
  afterEach(() => drag.destroy());

  const boardOrder = () =>
    [...ctx.board.lists()].map((list) => [...ctx.board.cards(list.id)].map((card) => card.id));
  const domOrder = () =>
    [...ctx.root.querySelectorAll("[data-lp-cards]")].map((list) =>
      [...list.querySelectorAll("[data-lp-card]")].map((card) => card.getAttribute("data-lp-card")),
    );

  /** Focuses card `id` and presses `keys` on whatever holds the focus. */
  function press(id: string, ...keys: string[]) {
    ctx.card(id).focus();
    for (const name of keys) key(document.activeElement as Element, name);
  }

  it("picks a card up, moves it down and up, one move event each, and drops it", () => {
    press("a", " ");
    expect(ctx.card("a").hasAttribute("data-lp-grabbed")).toBe(true);
    key(ctx.card("a"), " ", true); // a held key's repeat does not drop it
    expect(ctx.card("a").hasAttribute("data-lp-grabbed")).toBe(true);
    press("a", "ArrowDown", "ArrowDown", " ");
    expect(boardOrder()).toEqual([["b", "c", "a"], ["d"], []]);
    expect(domOrder()).toEqual(boardOrder());
    expect(ctx.moves).toHaveLength(2);
    expect(document.activeElement).toBe(ctx.card("a"));
    expect(ctx.card("a").hasAttribute("data-lp-grabbed")).toBe(false);
    // Not picked up: the arrows move nothing.
    press("a", "ArrowUp");
    expect(ctx.moves).toHaveLength(2);
    press("a", " ", "ArrowUp", "ArrowUp", "ArrowUp", " ");
    expect(boardOrder()).toEqual([["a", "b", "c"], ["d"], []]);
    expect(domOrder()).toEqual(boardOrder());
    // Nothing moves past the top.
    expect(ctx.moves).toHaveLength(4);
    expect(document.activeElement).toBe(ctx.card("a"));
  });

  it("moves across lists to the same position or the end, and stops at the first and last", () => {
    press("a", " ", "ArrowLeft", " ");
    expect(ctx.moves).toHaveLength(0);
    press("b", " ", "ArrowRight");
    expect(boardOrder()).toEqual([["a", "c"], ["d", "b"], []]);
    press("b", "ArrowRight", "ArrowRight");
    expect(boardOrder()).toEqual([["a", "c"], ["d"], ["b"]]);
    expect(ctx.moves).toHaveLength(2);
    press("b", "ArrowLeft");
    expect(boardOrder()).toEqual([["a", "c"], ["b", "d"], []]);
    press("b", "ArrowLeft", " ");
    expect(boardOrder()).toEqual([["b", "a", "c"], ["d"], []]);
    expect(domOrder()).toEqual(boardOrder());
    expect(document.activeElement).toBe(ctx.card("b"));
  });

  it("puts the card back where it was picked up on Esc", () => {
    press("b", " ", "ArrowDown", "ArrowRight", "Escape");
    expect(boardOrder()).toEqual([["a", "b", "c"], ["d"], []]);
    expect(domOrder()).toEqual(boardOrder());
    expect(ctx.card("b").hasAttribute("data-lp-grabbed")).toBe(false);
    expect(document.activeElement).toBe(ctx.card("b"));
  });

  it("puts it back at the end on Esc when the card after it has left the list", () => {
    press("b", " ", "ArrowRight");
    ctx.board.moveCard("c", "done", null);
    ctx.root.querySelector('[data-lp-cards="done"]')?.append(ctx.card("c"));
    press("b", "Escape");
    expect(boardOrder()).toEqual([["a", "b"], ["d"], ["c"]]);
    expect(domOrder()).toEqual(boardOrder());
  });

  it("drops the card when the focus leaves it from one of its controls", () => {
    press("a", " ");
    (ctx.card("a").querySelector("button") as HTMLElement).focus();
    expect(ctx.card("a").hasAttribute("data-lp-grabbed")).toBe(true);
    ctx.card("b").focus();
    expect(ctx.card("a").hasAttribute("data-lp-grabbed")).toBe(false);
    press("b", " ", "ArrowDown");
    expect(boardOrder()).toEqual([["a", "c", "b"], ["d"], []]);
  });

  it("lets go on Esc, where the card is, when its list has left the page", () => {
    press("a", " ", "ArrowRight");
    ctx.root.querySelector('[data-lp-cards="todo"]')?.remove();
    press("a", "Escape");
    expect(ctx.card("a").hasAttribute("data-lp-grabbed")).toBe(false);
    expect([...ctx.board.cards("doing")].map((card) => card.id)).toEqual(["a", "d"]);
    expect(ctx.card("a").parentElement?.getAttribute("data-lp-cards")).toBe("doing");
  });

  it("drops the card where it is when the focus leaves it", () => {
    press("a", " ", "ArrowDown");
    (document.getElementById("elsewhere") as HTMLElement).focus();
    expect(ctx.card("a").hasAttribute("data-lp-grabbed")).toBe(false);
    press("a", "ArrowDown");
    expect(boardOrder()).toEqual([["b", "a", "c"], ["d"], []]);
  });

  it("moves nothing past the list's end", () => {
    press("c", " ", "ArrowDown", " ");
    expect(ctx.moves).toHaveLength(0);
    expect(boardOrder()).toEqual([["a", "b", "c"], ["d"], []]);
  });

  it("prevents the page's default (scrolling) only for the keys it handles", () => {
    ctx.card("a").focus();
    expect(key(ctx.card("a"), "ArrowDown").defaultPrevented).toBe(false);
    expect(key(ctx.card("a"), " ").defaultPrevented).toBe(true);
    expect(key(ctx.card("a"), "ArrowDown").defaultPrevented).toBe(true);
    expect(key(ctx.card("a"), "x").defaultPrevented).toBe(false);
  });

  it("ignores keys on the card's controls", () => {
    const button = ctx.card("a").querySelector("button") as HTMLButtonElement;
    button.focus();
    key(button, " ");
    key(button, "ArrowDown");
    expect(ctx.card("a").hasAttribute("data-lp-grabbed")).toBe(false);
    expect(ctx.moves).toHaveLength(0);
    // …also while the card is picked up.
    press("a", " ");
    button.focus();
    key(button, "ArrowDown");
    key(button, " ");
    expect(ctx.moves).toHaveLength(0);
    expect(ctx.card("a").hasAttribute("data-lp-grabbed")).toBe(true);
  });

  it("lets go of a picked-up card that other code removed", () => {
    press("a", " ");
    ctx.card("a").remove();
    press("b", " ");
    expect(ctx.card("b").hasAttribute("data-lp-grabbed")).toBe(true);
  });

  it("keeps the DOM in step when a listener throws after a step, and rethrows", () => {
    ctx.board.on("move", () => {
      throw new Error("listener failed");
    });
    press("a", " ");
    expect(() => key(ctx.card("a"), "ArrowDown")).toThrow("listener failed");
    expect(boardOrder()).toEqual([["b", "a", "c"], ["d"], []]);
    expect(domOrder()).toEqual(boardOrder());
  });

  it("never runs with a pointer drag: no pick up during a press; a press drops a picked-up card", () => {
    const pointer = (target: Element, type: string, x: number, y: number) =>
      target.dispatchEvent(
        new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, button: 0 }),
      );
    ctx.card("a").getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    press("a", " ");
    expect(ctx.card("a").hasAttribute("data-lp-grabbed")).toBe(false);
    pointer(ctx.card("a"), "pointerup", 50, 30);
    press("a", " ");
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    expect(ctx.card("a").hasAttribute("data-lp-grabbed")).toBe(false);
    pointer(ctx.card("a"), "pointermove", 80, 90);
    expect(ctx.root.querySelector("[data-lp-clone]")).not.toBeNull();
    pointer(ctx.card("a"), "pointerup", 80, 90);
  });

  it("listens to no key after destroy, and drops a picked-up card", () => {
    press("a", " ");
    drag.destroy();
    expect(ctx.card("a").hasAttribute("data-lp-grabbed")).toBe(false);
    press("a", " ", "ArrowDown");
    expect(ctx.moves).toHaveLength(0);
  });
});

describe("createDrag: a list moved with the keyboard", () => {
  let root: HTMLElement;
  let board: Board<Entity, Entity>;
  let moves: MoveEvent[];
  let drag: Drag;
  beforeEach(() => {
    document.body.innerHTML = `<div id="root">${["one", "two", "three"]
      .map(
        (id) => `<section data-lp-list="${id}"><h2 data-lp-list-handle tabindex="0">${id}</h2>
          <ul data-lp-cards="${id}"><li data-lp-card="${id}-card" tabindex="0"></li></ul></section>`,
      )
      .join("")}</div>`;
    board = new Board<Entity, Entity>();
    for (const id of ["one", "two", "three"]) {
      board.addList({ id }, null);
      board.addCard(id, { id: `${id}-card` }, null);
    }
    moves = [];
    board.on("move", (event) => moves.push(event));
    root = document.getElementById("root") as HTMLElement;
    drag = createDrag(root, board);
  });
  afterEach(() => drag.destroy());

  const list = (id: string) => root.querySelector(`[data-lp-list="${id}"]`) as HTMLElement;
  const handle = (id: string) => list(id).querySelector("[data-lp-list-handle]") as HTMLElement;
  const boardOrder = () => [...board.lists()].map((value) => value.id);
  const domOrder = () =>
    [...root.querySelectorAll("[data-lp-list]")].map((element) =>
      element.getAttribute("data-lp-list"),
    );
  function press(id: string, ...keys: string[]) {
    handle(id).focus();
    for (const name of keys) key(document.activeElement as Element, name);
  }

  it("picks a list up by its handle, moves it one place right with its cards, and drops it", () => {
    press("one", " ");
    expect(list("one").hasAttribute("data-lp-grabbed")).toBe(true);
    press("one", "ArrowRight", " ");
    expect(boardOrder()).toEqual(["two", "one", "three"]);
    expect(domOrder()).toEqual(boardOrder());
    expect(moves).toEqual([
      { kind: "list", id: "one", fromListId: null, toListId: null, prevId: "two", nextId: "three" },
    ]);
    expect(list("one").querySelector('[data-lp-card="one-card"]')).not.toBeNull();
    expect(document.activeElement).toBe(handle("one"));
    expect(list("one").hasAttribute("data-lp-grabbed")).toBe(false);
  });

  it("puts a list back on Esc; ↑ ↓ and moves past either end do nothing", () => {
    press("two", " ", "ArrowUp", "ArrowDown");
    expect(moves).toHaveLength(0);
    press("two", "ArrowLeft", "ArrowLeft");
    expect(boardOrder()).toEqual(["two", "one", "three"]);
    press("two", "ArrowRight", "ArrowRight", "ArrowRight", "Escape");
    expect(moves).toHaveLength(4);
    expect(boardOrder()).toEqual(["one", "two", "three"]);
    expect(domOrder()).toEqual(boardOrder());
    expect(document.activeElement).toBe(handle("two"));
  });

  it("drops the list when the focus leaves its handle, even for one of its cards", () => {
    press("one", " ", "ArrowRight");
    (list("one").querySelector("[data-lp-card]") as HTMLElement).focus();
    expect(list("one").hasAttribute("data-lp-grabbed")).toBe(false);
    expect(boardOrder()).toEqual(["two", "one", "three"]);
  });
});
