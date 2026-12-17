// @vitest-environment happy-dom
import { Board } from "@list-picker/core";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDrag, type Drag } from "../src/index.ts";

type Entity = { id: string };

/** Two lists in the markup the engine reads (DEC-38), and the Board behind them. */
function setup() {
  document.body.innerHTML = `
    <div id="root">
      <section><ul data-lp-cards="todo">
        <li data-lp-card="a">A <button type="button">×</button></li>
        <li data-lp-card="b">B</li>
      </ul></section>
      <section><ul data-lp-cards="done"></ul></section>
    </div>`;
  const board = new Board<Entity, Entity>();
  board.addList({ id: "todo" }, null);
  board.addList({ id: "done" }, null);
  board.addCard("todo", { id: "a" }, null);
  board.addCard("todo", { id: "b" }, null);
  const root = document.getElementById("root") as HTMLElement;
  const card = (id: string) => root.querySelector(`[data-lp-card="${id}"]`) as HTMLElement;
  // The author's own inline display, which a drag must restore (set by script, so the style
  // attribute serializes the same before and after).
  card("a").style.display = "flex";
  return { root, board, card };
}

function pointer(target: Element, type: string, x: number, y: number) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, button: 0 }),
  );
}

describe("createDrag: a card picked up", () => {
  let ctx: ReturnType<typeof setup>;
  let drag: Drag;
  beforeEach(() => {
    ctx = setup();
    drag = createDrag(ctx.root, ctx.board);
  });
  afterEach(() => drag.destroy());

  it("hides nothing when the press moves 4 px or less", () => {
    const before = ctx.root.innerHTML;
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 54, 30);
    expect(ctx.root.innerHTML).toBe(before);
    pointer(ctx.card("a"), "pointerup", 54, 30);
    expect(ctx.root.innerHTML).toBe(before);
  });

  it("hides and marks the card when the press moves past 4 px", () => {
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 53, 34); // 5 px away
    expect(ctx.card("a").style.display).toBe("none");
    expect(ctx.card("a").hasAttribute("data-lp-dragging")).toBe(true);
    expect(ctx.card("b").hasAttribute("data-lp-dragging")).toBe(false);
  });

  it("shows the card again, with its own inline display, at the release", () => {
    const before = ctx.root.innerHTML;
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 70, 30);
    pointer(ctx.card("a"), "pointerup", 70, 30);
    expect(ctx.card("a").style.display).toBe("flex");
    expect(ctx.root.innerHTML).toBe(before);
  });

  it("listens no more after the release", () => {
    const before = ctx.root.innerHTML;
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointerup", 50, 30);
    pointer(ctx.card("a"), "pointermove", 80, 30);
    expect(ctx.root.innerHTML).toBe(before);
  });

  it("starts nothing after destroy", () => {
    const before = ctx.root.innerHTML;
    drag.destroy();
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 80, 30);
    expect(ctx.root.innerHTML).toBe(before);
  });

  it("shows the card again when destroyed during a drag", () => {
    const before = ctx.root.innerHTML;
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 80, 30);
    drag.destroy();
    expect(ctx.root.innerHTML).toBe(before);
    pointer(ctx.card("a"), "pointermove", 90, 30);
    expect(ctx.root.innerHTML).toBe(before);
  });

  it("starts nothing from a press outside a card", () => {
    const before = ctx.root.innerHTML;
    const list = ctx.root.querySelector("[data-lp-cards='done']") as HTMLElement;
    pointer(list, "pointerdown", 50, 30);
    pointer(list, "pointermove", 80, 30);
    expect(ctx.root.innerHTML).toBe(before);
  });
});
