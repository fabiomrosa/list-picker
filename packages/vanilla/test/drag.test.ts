// @vitest-environment happy-dom
import { Board } from "@list-picker/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDrag, type Drag } from "../src/index.ts";

type Entity = { id: string };

/** A list in the markup the engine reads (DEC-38), and the Board behind them. */
function setup() {
  document.body.innerHTML = `
    <div id="root">
      <section><ul data-lp-cards="todo">
        <li data-lp-card="a" id="card-a">A <button type="button" id="remove-a">×</button></li>
        <li data-lp-card="b">B</li>
      </ul></section>
    </div>`;
  const board = new Board<Entity, Entity>();
  board.addList({ id: "todo" }, null);
  board.addCard("todo", { id: "a" }, null);
  board.addCard("todo", { id: "b" }, null);
  const root = document.getElementById("root") as HTMLElement;
  const card = (id: string) => root.querySelector(`[data-lp-card="${id}"]`) as HTMLElement;
  // The author's own inline display, which a drag restores.
  card("a").style.display = "flex";
  card("a").style.margin = "3px 2px";
  // happy-dom has no layout: give card a a box.
  card("a").getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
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
  afterEach(() => {
    drag.destroy();
    vi.restoreAllMocks();
  });

  it("hides nothing when the press moves 4 px or less", () => {
    const before = ctx.root.innerHTML;
    const raf = vi.spyOn(window, "requestAnimationFrame");
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 54, 30);
    expect(ctx.root.innerHTML).toBe(before);
    expect(raf).not.toHaveBeenCalled();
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

  it("shows the card again, with its own inline display, at the release, then listens no more", () => {
    const before = ctx.root.innerHTML;
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 70, 30);
    pointer(ctx.card("a"), "pointermove", 75, 30);
    pointer(ctx.card("a"), "pointerup", 75, 30);
    expect(ctx.card("a").style.display).toBe("flex");
    expect(ctx.root.innerHTML).toBe(before);
    pointer(ctx.card("a"), "pointermove", 90, 30);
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
    const removed = vi.spyOn(ctx.root, "removeEventListener");
    drag.destroy();
    expect(ctx.root.innerHTML).toBe(before);
    const types = removed.mock.calls.map(([type]) => type).sort();
    expect(types).toEqual(["pointerdown", "pointermove", "pointerup"]);
  });

  it("starts nothing from a press outside a card", () => {
    const before = ctx.root.innerHTML;
    const list = ctx.root.querySelector("[data-lp-cards]") as HTMLElement;
    pointer(list, "pointerdown", 50, 30);
    pointer(list, "pointermove", 80, 30);
    expect(ctx.root.innerHTML).toBe(before);
  });
});

describe("createDrag: the Clone and the Placeholder", () => {
  let ctx: ReturnType<typeof setup>;
  let drag: Drag;
  beforeEach(() => {
    ctx = setup();
    drag = createDrag(ctx.root, ctx.board);
  });
  afterEach(() => drag.destroy());

  /** Picks card a up. */
  function pickUp() {
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 60, 30);
  }

  it("shows one Clone in root, fixed over the card, a picture of it with no ids", () => {
    pickUp();
    const clones = document.querySelectorAll<HTMLElement>("[data-lp-clone]");
    expect(clones).toHaveLength(1);
    const clone = clones[0] as HTMLElement;
    expect(clone.parentElement).toBe(ctx.root);
    const { position, left, top, width, height, margin, pointerEvents } = clone.style;
    expect([position, left, top, width, height]).toEqual([
      "fixed",
      "10px",
      "20px",
      "200px",
      "40px",
    ]);
    expect([margin, pointerEvents]).toEqual(["0px", "none"]);
    expect(clone.textContent).toContain("A");
    expect(clone.hasAttribute("data-lp-card")).toBe(false);
    expect(clone.querySelectorAll("[id]")).toHaveLength(0);
    expect(clone.id).toBe("");
    // A picture of the card, which is hidden meanwhile: its controls neither reachable nor read.
    expect([clone.inert, clone.getAttribute("aria-hidden")]).toEqual([true, "true"]);
  });

  it("holds the card's place with a Placeholder of its tag and height, in its list's width", () => {
    pickUp();
    const placeholder = ctx.card("a").previousElementSibling as HTMLElement;
    expect(placeholder.tagName).toBe("LI");
    expect(placeholder.hasAttribute("data-lp-placeholder")).toBe(true);
    expect(document.querySelectorAll("[data-lp-placeholder]")).toHaveLength(1);
    // Only the height is the card's: the width is the list's, like any card in it.
    expect([placeholder.style.width, placeholder.style.height]).toEqual(["", "40px"]);
    expect(placeholder.style.margin).toBe("3px 2px");
    // …even in a flex column that does not stretch its children.
    expect(placeholder.style.alignSelf).toBe("stretch");
  });

  it.each(["release", "destroy"])("removes both at the %s", (how) => {
    const before = ctx.root.innerHTML;
    pickUp();
    if (how === "release") pointer(ctx.card("a"), "pointerup", 60, 30);
    else drag.destroy();
    expect(document.querySelector("[data-lp-clone], [data-lp-placeholder]")).toBeNull();
    expect(ctx.root.innerHTML).toBe(before);
  });
});

describe("createDrag: the Clone follows the pointer", () => {
  let ctx: ReturnType<typeof setup>;
  let drag: Drag;
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const clone = () => document.querySelector("[data-lp-clone]") as HTMLElement;
  beforeEach(() => {
    ctx = setup();
    drag = createDrag(ctx.root, ctx.board);
  });
  afterEach(() => {
    drag.destroy();
    vi.restoreAllMocks();
  });

  it("moves the Clone by the pointer's offset from the press, on the next frame", async () => {
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 70, 30);
    pointer(ctx.card("a"), "pointermove", 95, 12);
    expect(clone().style.translate).toBe("");
    await frame();
    // The `translate` property, applied before an author's `rotate` or `scale` (no drift).
    expect(clone().style.translate).toBe("45px -18px");
    expect(clone().style.transform).toBe("");
  });

  it("writes once per frame however many moves arrive", async () => {
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 70, 30);
    await frame();
    const raf = vi.spyOn(window, "requestAnimationFrame");
    for (const x of [71, 72, 73, 74]) pointer(ctx.card("a"), "pointermove", x, 30);
    expect(raf).toHaveBeenCalledTimes(1);
    await frame();
    expect(clone().style.translate).toBe("24px 0px");
  });

  it("runs a pending frame at the release, before the end", async () => {
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 70, 30);
    await frame();
    const picture = clone();
    // A quick flick: the last move and the release in one frame (WebKit fires them so).
    pointer(ctx.card("a"), "pointermove", 95, 12);
    pointer(ctx.card("a"), "pointerup", 95, 12);
    expect(picture.style.translate).toBe("45px -18px");
    expect(picture.isConnected).toBe(false);
  });

  it.each(["release", "destroy"])("leaves no frame to run after the %s", async (how) => {
    const cancel = vi.spyOn(window, "cancelAnimationFrame");
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 70, 30);
    if (how === "destroy") drag.destroy();
    else pointer(ctx.card("a"), "pointerup", 70, 30);
    expect(cancel).toHaveBeenCalledTimes(1);
  });
});
