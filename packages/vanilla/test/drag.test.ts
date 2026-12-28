// @vitest-environment happy-dom
import { Board } from "@list-picker/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDrag, type Drag, mount } from "../src/index.ts";

type Entity = { id: string };

/** Two lists in the markup the engine reads (DEC-38), and the Board behind them. */
function setup() {
  document.body.innerHTML = `
    <div id="root">
      <section><ul data-lp-cards="todo">
        <li data-lp-card="a" id="card-a">A <button type="button" id="remove-a">×</button></li>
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
  // The author's own inline display, which a drag restores.
  card("a").style.display = "flex";
  card("a").style.margin = "3px 2px";
  // happy-dom has no layout: give card a a box.
  card("a").getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
  return { root, board, card };
}

function pointer(target: Element, type: string, x: number, y: number, pointerId = 1, button = 0) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId, button }),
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
    expect(ctx.card("a").style.display).toBe("flex");
    expect(ctx.root.querySelector("[data-lp-dragging], [data-lp-clone]")).toBeNull();
    expect(raf).not.toHaveBeenCalled();
    pointer(ctx.card("a"), "pointerup", 54, 30);
    expect(ctx.root.innerHTML).toBe(before);
  });

  it("keeps the press from selecting text (Firefox, GOTCHAS), then gives back the item's own", () => {
    ctx.card("a").style.userSelect = "text";
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    expect(ctx.card("a").style.userSelect).toBe("none");
    pointer(ctx.card("a"), "pointermove", 80, 30);
    expect(ctx.card("a").style.userSelect).toBe("none");
    pointer(ctx.card("a"), "pointerup", 80, 30);
    expect(ctx.card("a").style.userSelect).toBe("text");
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    drag.destroy();
    expect(ctx.card("a").style.userSelect).toBe("text");
  });

  it("keeps the browser's own drag from a press (Firefox drags a link or an image), not outside one", () => {
    const dragStart = () => {
      const event = new Event("dragstart", { bubbles: true, cancelable: true });
      ctx.card("a").dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(dragStart()).toBe(false);
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    expect(dragStart()).toBe(true);
    pointer(ctx.card("a"), "pointermove", 80, 30);
    expect(dragStart()).toBe(true);
    pointer(ctx.card("a"), "pointerup", 80, 30);
    expect(dragStart()).toBe(false);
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
    expect(types).toEqual([
      "click",
      "click",
      "dragstart",
      "keydown",
      "keydown",
      "keyup",
      "pointercancel",
      "pointerdown",
      "pointerdown",
      "pointermove",
      "pointerup",
    ]);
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

  it.each(["button", "input"])(
    "makes the Placeholder of a card that is a <%s> an inert, hidden, plain button",
    (tag) => {
      const card = document.createElement(tag);
      card.setAttribute("data-lp-card", "a");
      ctx.card("a").replaceWith(card);
      card.getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
      pointer(card, "pointerdown", 50, 30);
      pointer(card, "pointermove", 60, 30);
      const placeholder = card.previousElementSibling as HTMLButtonElement;
      expect(placeholder.hasAttribute("data-lp-placeholder")).toBe(true);
      expect([
        placeholder.inert,
        placeholder.getAttribute("aria-hidden"),
        placeholder.type,
      ]).toEqual([true, "true", "button"]);
    },
  );

  it.each(["release", "destroy"])("removes both at the %s", (how) => {
    const before = ctx.root.innerHTML;
    pickUp();
    if (how === "release") pointer(ctx.card("a"), "pointerup", 60, 30);
    else drag.destroy();
    expect(document.querySelector("[data-lp-clone], [data-lp-placeholder]")).toBeNull();
    expect(ctx.root.innerHTML).toBe(before);
  });

  /** Puts root in a form, and returns that form. */
  function inForm() {
    const form = document.createElement("form");
    ctx.root.before(form);
    form.append(ctx.root);
    return form;
  }

  it("keeps the Clone's named controls out of the form around root", () => {
    const form = inForm();
    ctx.card("a").insertAdjacentHTML(
      "beforeend",
      `<input name="title" value="x"><textarea name="notes">y</textarea>
       <select name="tag"><option value="t" selected>t</option></select>
       <input type="checkbox" name="done" checked><input type="file" name="file">`,
    );
    const data = () => [...new FormData(form).entries()].map(([key, value]) => [key, `${value}`]);
    const before = data();
    pickUp();
    expect(document.querySelector("[data-lp-clone]")).not.toBeNull();
    expect(data()).toEqual(before);
  });

  it("keeps the Clone of a card that is itself a named control out of the form", () => {
    const form = inForm();
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "pick";
    radio.value = "a";
    radio.checked = true;
    radio.setAttribute("data-lp-card", "a");
    ctx.card("a").replaceWith(radio);
    radio.getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
    const before = [...new FormData(form).entries()];
    pointer(radio, "pointerdown", 50, 30);
    pointer(radio, "pointermove", 60, 30);
    const clone = document.querySelector("[data-lp-clone]") as HTMLInputElement;
    expect(clone.hasAttribute("name")).toBe(false);
    expect([...new FormData(form).entries()]).toEqual(before);
  });

  /** A form-associated element; happy-dom has no `attachInternals`, so it sends no value here. */
  function defineEntries() {
    if (!customElements.get("x-entries")) {
      customElements.define(
        "x-entries",
        class extends HTMLElement {
          static formAssociated = true;
        },
      );
    }
  }

  it("gives the Clone's controls no form owner: a FormData value is sent whatever the name", () => {
    inForm();
    defineEntries();
    ctx.card("a").insertAdjacentHTML("beforeend", `<x-entries></x-entries><input form="f">`);
    pickUp();
    const copies = document.querySelectorAll("[data-lp-clone] :is(x-entries, input)");
    expect([...copies].map((copy) => copy.getAttribute("form"))).toEqual(["", ""]);
    expect(ctx.card("a").querySelector("input")?.getAttribute("form")).toBe("f");
    expect(ctx.card("a").querySelector("x-entries")?.hasAttribute("form")).toBe(false);
  });

  it("gives no form owner to the Placeholder of a card that is itself form-associated", () => {
    inForm();
    defineEntries();
    const entries = document.createElement("x-entries");
    entries.setAttribute("data-lp-card", "a");
    ctx.card("a").replaceWith(entries);
    entries.getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
    pointer(entries, "pointerdown", 50, 30);
    pointer(entries, "pointermove", 60, 30);
    const placeholder = document.querySelector("[data-lp-placeholder]") as HTMLElement;
    expect(placeholder.localName).toBe("x-entries");
    expect(placeholder.getAttribute("form")).toBe("");
  });

  it("keeps the name of the Clone's elements that draw by it, an icon's", () => {
    ctx.card("a").insertAdjacentHTML("beforeend", `<x-icon name="heart"></x-icon>`);
    pickUp();
    expect(document.querySelector("[data-lp-clone] x-icon")?.getAttribute("name")).toBe("heart");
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

describe("createDrag: the Placeholder follows the drop target", () => {
  let ctx: ReturnType<typeof setup>;
  let drag: Drag;
  let under: Element | null;
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const placeholder = () => document.querySelector("[data-lp-placeholder]") as HTMLElement;
  const list = (id: string) => ctx.root.querySelector(`[data-lp-cards="${id}"]`) as HTMLElement;
  /** A list's children by card id, "_" for the Placeholder, the hidden card skipped. */
  const order = (id: string) =>
    [...list(id).children]
      .filter((element) => (element as HTMLElement).style.display !== "none")
      .map((element) =>
        element.hasAttribute("data-lp-placeholder") ? "_" : element.getAttribute("data-lp-card"),
      );

  beforeEach(() => {
    ctx = setup();
    // Card b spans y 100–140; the engine asks what is under the pointer.
    ctx.card("b").getBoundingClientRect = () => new DOMRect(10, 100, 200, 40);
    under = null;
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => under);
    drag = createDrag(ctx.root, ctx.board);
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 70, 30);
  });
  afterEach(() => {
    drag.destroy();
    vi.restoreAllMocks();
  });

  async function moveTo(target: Element | null, y: number, from: Element = ctx.card("a")) {
    under = target;
    pointer(from, "pointermove", 60, y);
    await frame();
  }

  it("goes before a card above its middle and after it below", async () => {
    await moveTo(ctx.card("b"), 130);
    expect(order("todo")).toEqual(["b", "_"]);
    await moveTo(ctx.card("b"), 110);
    expect(order("todo")).toEqual(["_", "b"]);
  });

  it("goes to the end of an empty list, or below the last card", async () => {
    await moveTo(list("done"), 300);
    expect(order("done")).toEqual(["_"]);
    expect(order("todo")).toEqual(["b"]);
    await moveTo(list("todo"), 300);
    expect(order("todo")).toEqual(["b", "_"]);
  });

  it("goes to the end of the list whose column holds the pointer, below a short list", async () => {
    // Lists side by side: todo at x 0–220, done at x 240–460, both ending at y 100.
    list("todo").getBoundingClientRect = () => new DOMRect(0, 0, 220, 100);
    list("done").getBoundingClientRect = () => new DOMRect(240, 0, 220, 100);
    under = ctx.root; // the board's own background, below the lists
    pointer(ctx.card("a"), "pointermove", 300, 400);
    await frame();
    expect(order("done")).toEqual(["_"]);
    // Between the columns, or outside them: the Placeholder stays where it was.
    pointer(ctx.card("a"), "pointermove", 230, 400);
    await frame();
    expect(order("done")).toEqual(["_"]);
    pointer(ctx.card("a"), "pointermove", 600, 400);
    await frame();
    expect(order("done")).toEqual(["_"]);
  });

  it("picks the list above the pointer when lists are stacked, and the hovered list's own", async () => {
    // Stacked: todo at y 0–100, done at y 200–300, same x.
    list("todo").getBoundingClientRect = () => new DOMRect(0, 0, 220, 100);
    list("done").getBoundingClientRect = () => new DOMRect(0, 200, 220, 100);
    under = ctx.root;
    pointer(ctx.card("a"), "pointermove", 100, 400);
    await frame();
    expect(order("done")).toEqual(["_"]);
    // Between them: todo, above the pointer, not done below it.
    pointer(ctx.card("a"), "pointermove", 100, 150);
    await frame();
    expect(order("todo")).toEqual(["b", "_"]);
    // Over done's list element (outside its cards container): done, whatever the x ranges.
    list("done").parentElement?.setAttribute("data-lp-list", "done");
    under = list("done").parentElement;
    list("todo").getBoundingClientRect = () => new DOMRect(0, 0, 900, 100);
    pointer(ctx.card("a"), "pointermove", 100, 150);
    await frame();
    expect(order("done")).toEqual(["_"]);
  });

  it("goes to the end when the pointer is below a list that scrolls, not before a cut-off card", async () => {
    // todo ends at y 100, but card b (scrolled, cut off) reaches past it.
    list("todo").getBoundingClientRect = () => new DOMRect(0, 0, 220, 100);
    list("done").getBoundingClientRect = () => new DOMRect(240, 0, 220, 100);
    ctx.card("b").getBoundingClientRect = () => new DOMRect(10, 80, 200, 200);
    under = ctx.root;
    pointer(ctx.card("a"), "pointermove", 100, 150);
    await frame();
    expect(order("todo")).toEqual(["b", "_"]);
  });

  it("follows the nearest card's middle across the gaps between cards", async () => {
    // The pointer is over the list itself (a gap), above card b's middle (120).
    await moveTo(list("todo"), 95);
    expect(order("todo")).toEqual(["_", "b"]);
    await moveTo(list("todo"), 145);
    expect(order("todo")).toEqual(["b", "_"]);
  });

  it("writes no DOM while the place is unchanged, nor outside every list", async () => {
    const writes: MutationRecord[] = [];
    const observer = new MutationObserver((records) => writes.push(...records));
    observer.observe(ctx.root, { childList: true, subtree: true });
    const settle = () => new Promise((resolve) => setTimeout(resolve));
    // Already before b, with the hidden dragged card in between: no write.
    await moveTo(ctx.card("b"), 105);
    await moveTo(placeholder(), 60);
    await settle();
    expect(writes).toEqual([]);
    // A real change is seen (the observer works)...
    await moveTo(ctx.card("b"), 130);
    await settle();
    expect(writes.length).toBeGreaterThan(0);
    writes.length = 0;
    // ...then nothing outside the lists or outside root, or for a pointer still past b's middle.
    await moveTo(ctx.root, 500);
    await moveTo(null, 500);
    // Outside root, though in done's column.
    list("done").getBoundingClientRect = () => new DOMRect(0, 0, 220, 100);
    await moveTo(document.body, 110);
    await moveTo(ctx.card("b"), 131);
    await settle();
    observer.disconnect();
    expect(writes).toEqual([]);
    expect(order("todo")).toEqual(["b", "_"]);
  });

  it("does not rewrite the end of a list that is also the root holding the Clone", async () => {
    drag.destroy();
    const solo = list("done");
    solo.innerHTML = '<li data-lp-card="x">X</li><li data-lp-card="y">Y</li>';
    const x = solo.querySelector("[data-lp-card=x]") as HTMLElement;
    x.getBoundingClientRect = () => new DOMRect(0, 0, 100, 20);
    (solo.querySelector("[data-lp-card=y]") as HTMLElement).getBoundingClientRect = () =>
      new DOMRect(0, 30, 100, 20);
    const y = solo.querySelector("[data-lp-card=y]") as HTMLElement;
    drag = createDrag(solo, ctx.board);
    // The last card: its Placeholder is already at the end, the Clone after it.
    pointer(y, "pointerdown", 5, 35);
    pointer(y, "pointermove", 5, 45);
    const writes: MutationRecord[] = [];
    const observer = new MutationObserver((records) => writes.push(...records));
    observer.observe(solo, { childList: true });
    await moveTo(solo, 210, y);
    await new Promise((resolve) => setTimeout(resolve));
    observer.disconnect();
    expect(writes).toEqual([]);
  });
});

describe("createDrag: the drop", () => {
  let ctx: ReturnType<typeof setup>;
  let drag: Drag;
  let under: Element | null;
  let moves: unknown[];
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const list = (id: string) => ctx.root.querySelector(`[data-lp-cards="${id}"]`) as HTMLElement;
  const domOrder = (id: string) =>
    [...list(id).children].map((element) => element.getAttribute("data-lp-card") ?? "?");
  const boardOrder = (id: string) => [...ctx.board.cards(id)].map((card) => card.id);
  /** Runs `act`, catching what it throws or what reaches the window's `error` event. */
  async function errorsOf(act: () => Promise<void>) {
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => {
      errors.push(event.error);
      event.preventDefault();
    };
    window.addEventListener("error", onError);
    try {
      await act();
    } catch (error) {
      errors.push(error);
    }
    window.removeEventListener("error", onError);
    return errors;
  }

  beforeEach(() => {
    ctx = setup();
    // A third card c, and boxes: b 100–140, c 160–200.
    const c = document.createElement("li");
    c.setAttribute("data-lp-card", "c");
    ctx.card("b").after(c);
    ctx.board.addCard("todo", { id: "c" }, null);
    ctx.card("b").getBoundingClientRect = () => new DOMRect(10, 100, 200, 40);
    ctx.card("c").getBoundingClientRect = () => new DOMRect(10, 160, 200, 40);
    under = null;
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => under);
    moves = [];
    ctx.board.on("move", (event) => moves.push(event));
    drag = createDrag(ctx.root, ctx.board);
  });
  afterEach(() => {
    drag.destroy();
    vi.restoreAllMocks();
  });

  async function dragCard(id: string, target: Element | null, y: number) {
    pointer(ctx.card(id), "pointerdown", 50, 30);
    pointer(ctx.card(id), "pointermove", 70, 30);
    under = target;
    pointer(ctx.card(id), "pointermove", 60, y);
    await frame();
    pointer(ctx.card(id), "pointerup", 60, y);
  }

  it("moves the card before another card, in the Board and the DOM, with one move event", async () => {
    await dragCard("a", ctx.card("c"), 170);
    expect(boardOrder("todo")).toEqual(["b", "a", "c"]);
    expect(domOrder("todo")).toEqual(["b", "a", "c"]);
    expect(moves).toEqual([
      { kind: "card", id: "a", fromListId: "todo", toListId: "todo", prevId: "b", nextId: "c" },
    ]);
  });

  it("moves a card to the top of its list, and to the end of another", async () => {
    // Above a's middle (a spans 20–60).
    await dragCard("c", ctx.card("a"), 25);
    expect(boardOrder("todo")).toEqual(["c", "a", "b"]);
    expect(domOrder("todo")).toEqual(["c", "a", "b"]);
    await dragCard("a", list("done"), 300);
    expect(boardOrder("done")).toEqual(["a"]);
    expect(domOrder("done")).toEqual(["a"]);
    expect(domOrder("todo")).toEqual(boardOrder("todo"));
  });

  it("changes nothing when dropped where it was", async () => {
    const before = ctx.root.innerHTML;
    await dragCard("a", ctx.card("b"), 105);
    expect(moves).toEqual([]);
    expect(ctx.root.innerHTML).toBe(before);
  });

  it("cleans up after a drop: no Clone, no Placeholder, no drag state, no drag listener", async () => {
    await dragCard("a", list("done"), 300);
    expect(
      document.querySelector("[data-lp-clone], [data-lp-placeholder], [data-lp-dragging]"),
    ).toBeNull();
    expect(ctx.card("a").style.display).toBe("flex");
    pointer(ctx.card("a"), "pointermove", 200, 200);
    await frame();
    expect(document.querySelector("[data-lp-clone]")).toBeNull();
  });

  it("puts the card back where it was when the Board refuses the move, and rethrows", async () => {
    ctx.board.removeCard("a");
    const before = ctx.root.innerHTML;
    const errors = await errorsOf(() => dragCard("a", list("done"), 300));
    expect(ctx.root.innerHTML).toBe(before);
    expect(String(errors[0])).toContain('unknown id "a"');
  });

  it("keeps the DOM in step with the Board when a listener throws after the move", async () => {
    ctx.board.on("move", () => {
      throw new Error("listener failed");
    });
    const errors = await errorsOf(() => dragCard("a", ctx.card("c"), 170));
    expect(boardOrder("todo")).toEqual(["b", "a", "c"]);
    expect(domOrder("todo")).toEqual(["b", "a", "c"]);
    expect(String(errors[0])).toContain("listener failed");
    expect(document.querySelector("[data-lp-placeholder], [data-lp-clone]")).toBeNull();
  });

  it("drops past a card the Board no longer holds there", async () => {
    // c left the Board during the drag, still shown: a goes to the end, not before c.
    ctx.board.removeCard("c");
    await dragCard("a", ctx.card("c"), 170);
    expect(boardOrder("todo")).toEqual(["b", "a"]);
  });
});

describe("createDrag: cancel, and what starts nothing", () => {
  let ctx: ReturnType<typeof setup>;
  let drag: Drag;
  let under: Element | null;
  let moves: unknown[];
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const list = (id: string) => ctx.root.querySelector(`[data-lp-cards="${id}"]`) as HTMLElement;
  const keydowns = (spy: { mock: { calls: unknown[][] } }) =>
    spy.mock.calls.filter(([type]) => type === "keydown");

  beforeEach(() => {
    ctx = setup();
    under = null;
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => under);
    moves = [];
    ctx.board.on("move", (event) => moves.push(event));
    drag = createDrag(ctx.root, ctx.board);
  });
  afterEach(() => {
    drag.destroy();
    vi.restoreAllMocks();
  });

  async function dragToDone() {
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 70, 30);
    under = list("done");
    pointer(ctx.card("a"), "pointermove", 60, 300);
    await frame();
  }
  const press = (key: string) =>
    document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));

  it.each(["Escape", "pointercancel", "destroy"])(
    "restores the DOM and moves nothing on %s",
    async (how) => {
      const before = ctx.root.innerHTML;
      const remove = vi.spyOn(document, "removeEventListener");
      await dragToDone();
      expect(list("done").querySelector("[data-lp-placeholder]")).not.toBeNull();
      if (how === "Escape") press("Escape");
      else if (how === "destroy") drag.destroy();
      else pointer(ctx.card("a"), "pointercancel", 60, 300);
      expect(ctx.root.innerHTML).toBe(before);
      expect(keydowns(remove)).toHaveLength(1);
      // No ghost drag afterwards: moving and releasing the still-pressed pointer does nothing.
      pointer(ctx.card("a"), "pointermove", 90, 320);
      await frame();
      expect(document.querySelector("[data-lp-clone]")).toBeNull();
      pointer(ctx.card("a"), "pointerup", 60, 300);
      expect(moves).toEqual([]);
      expect([...ctx.board.cards("todo")].map((card) => card.id)).toEqual(["a", "b"]);
    },
  );

  it("ignores other keys", async () => {
    await dragToDone();
    press("a");
    expect(document.querySelector("[data-lp-clone]")).not.toBeNull();
  });

  it("keeps its Esc from the page's own Esc handlers, and lets any other key through", async () => {
    const seen: string[] = [];
    const onDocument = (event: KeyboardEvent) => seen.push(`document ${event.key}`);
    const onWindow = (event: KeyboardEvent) => seen.push(`window ${event.key}`);
    document.addEventListener("keydown", onDocument);
    window.addEventListener("keydown", onWindow);
    const esc = (key: string) =>
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    try {
      await dragToDone();
      esc("a");
      esc("Escape"); // the drag's: cancels it
      expect(document.querySelector("[data-lp-clone]")).toBeNull();
      esc("Escape"); // no drag any more
      expect(seen).toEqual(["document a", "window a", "document Escape", "window Escape"]);
    } finally {
      document.removeEventListener("keydown", onDocument);
      window.removeEventListener("keydown", onWindow);
    }
  });

  it("gives the card back the focus on Esc, and keeps the repeats of Esc held down from the page", async () => {
    const seen: string[] = [];
    const onDocument = (event: KeyboardEvent) => seen.push(`${event.key} ${event.repeat}`);
    document.addEventListener("keydown", onDocument);
    // To the focused element, as a key goes: the body during the drag, the card being hidden.
    const esc = (repeat: boolean) =>
      (document.activeElement ?? document.body).dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", repeat, bubbles: true }),
      );
    try {
      ctx.card("a").tabIndex = 0;
      ctx.card("a").focus(); // as a press focuses it
      await dragToDone();
      ctx.card("a").blur(); // as hiding it does (Chrome, Firefox)
      const focus = vi.spyOn(ctx.card("a"), "focus");
      esc(false); // the drag's: cancels it
      expect(document.activeElement).toBe(ctx.card("a"));
      expect(focus).toHaveBeenCalledWith({ preventScroll: true });
      esc(true); // its repeats, Esc still held
      esc(true);
      expect(seen).toEqual([]);
      esc(false); // pressed again: the page's
      esc(true);
      expect(seen).toEqual(["Escape false", "Escape true"]);
    } finally {
      document.removeEventListener("keydown", onDocument);
    }
  });

  it("leaves the focus where the page put it during the drag on Esc", async () => {
    const field = document.createElement("input");
    document.body.append(field);
    ctx.card("a").tabIndex = 0;
    ctx.card("a").focus();
    await dragToDone();
    field.focus(); // the page's own, mid-drag
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(document.activeElement).toBe(field);
  });

  it("gives the card back the focus on Esc even when the cancel's message throws", async () => {
    drag.destroy();
    drag = createDrag(ctx.root, ctx.board, {
      messages: {
        cancel: () => {
          throw new Error("message failed");
        },
      },
    });
    ctx.card("a").tabIndex = 0;
    ctx.card("a").focus();
    await dragToDone();
    ctx.card("a").blur();
    expect(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))).toThrow(
      "message failed",
    );
    expect(document.activeElement).toBe(ctx.card("a"));
  });

  it("listens to keydown on the document only during a drag", () => {
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    expect(keydowns(add)).toEqual([]);
    pointer(ctx.card("a"), "pointermove", 70, 30);
    expect(keydowns(add)).toHaveLength(1);
    pointer(ctx.card("a"), "pointerup", 70, 30);
    expect(keydowns(remove)).toHaveLength(1);
  });

  it("starts nothing from a press on a control inside the card", () => {
    const before = ctx.root.innerHTML;
    const remove = ctx.card("a").querySelector("button") as HTMLElement;
    pointer(remove, "pointerdown", 50, 30);
    pointer(remove, "pointermove", 80, 30);
    expect(ctx.root.innerHTML).toBe(before);
  });

  it("starts nothing from another button than the main one", () => {
    const before = ctx.root.innerHTML;
    pointer(ctx.card("a"), "pointerdown", 50, 30, 1, 2);
    pointer(ctx.card("a"), "pointermove", 80, 30);
    expect(ctx.root.innerHTML).toBe(before);
  });

  it("follows only the pointer that pressed: a second one starts nothing, moves nothing", () => {
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("b"), "pointerdown", 50, 120, 2);
    pointer(ctx.card("b"), "pointermove", 80, 120, 2);
    expect(document.querySelector("[data-lp-clone]")).toBeNull();
    pointer(ctx.card("a"), "pointermove", 70, 30);
    expect(ctx.card("a").hasAttribute("data-lp-dragging")).toBe(true);
    expect(ctx.card("b").hasAttribute("data-lp-dragging")).toBe(false);
    pointer(ctx.card("b"), "pointerup", 80, 120, 2);
    expect(ctx.card("a").hasAttribute("data-lp-dragging")).toBe(true);
  });
});

describe("createDrag: a board inside a control", () => {
  it("still drags its cards: only a control inside the card stops a press", () => {
    const ctx = setup();
    const host = document.createElement("div");
    host.setAttribute("contenteditable", "");
    document.body.append(host);
    host.append(ctx.root);
    const drag = createDrag(ctx.root, ctx.board);
    pointer(ctx.card("b"), "pointerdown", 50, 120);
    pointer(ctx.card("b"), "pointermove", 70, 120);
    expect(ctx.card("b").hasAttribute("data-lp-dragging")).toBe(true);
    drag.destroy();
  });
});

describe("createDrag: a card that is itself a control", () => {
  it.each([
    '<button type="button" data-lp-card="a">A</button>',
    '<a href="#a" data-lp-card="a">A</a>',
  ])("drags it, as a handle that is itself a control: %s", (markup) => {
    document.body.innerHTML = `<div id="root"><div data-lp-cards="todo">${markup}</div></div>`;
    const board = new Board<Entity, Entity>();
    board.addList({ id: "todo" }, null);
    board.addCard("todo", { id: "a" }, null);
    const root = document.getElementById("root") as HTMLElement;
    const drag = createDrag(root, board);
    const card = root.querySelector("[data-lp-card]") as HTMLElement;
    pointer(card, "pointerdown", 50, 30);
    pointer(card, "pointermove", 80, 30);
    expect(card.hasAttribute("data-lp-dragging")).toBe(true);
    drag.destroy();
  });
});

describe("createDrag: auto-scroll", () => {
  let ctx: ReturnType<typeof setup>;
  let drag: Drag;
  let scroller: HTMLElement;
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

  beforeEach(() => {
    ctx = setup();
    // The "todo" list scrolls vertically: a 200 px tall box, 1000 px of content.
    scroller = ctx.root.querySelector('[data-lp-cards="todo"]') as HTMLElement;
    scroller.style.overflowY = "auto";
    Object.defineProperty(scroller, "clientHeight", { value: 200 });
    Object.defineProperty(scroller, "scrollHeight", { value: 1000 });
    scroller.getBoundingClientRect = () => new DOMRect(0, 0, 220, 200);
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => scroller);
    drag = createDrag(ctx.root, ctx.board);
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 70, 30);
  });
  afterEach(() => {
    drag.destroy();
    vi.restoreAllMocks();
  });

  it("scrolls a list while the pointer is near its bottom edge, faster closer to it", async () => {
    pointer(ctx.card("a"), "pointermove", 60, 180);
    await frame();
    const slow = scroller.scrollTop;
    expect(slow).toBeGreaterThan(0);
    // It keeps scrolling with the pointer still.
    await frame();
    expect(scroller.scrollTop).toBeGreaterThan(slow);
    const at = scroller.scrollTop;
    pointer(ctx.card("a"), "pointermove", 60, 198);
    await frame();
    expect(scroller.scrollTop - at).toBeGreaterThan(slow);
  });

  it("scrolls up near the top edge, and not at all away from the edges", async () => {
    scroller.scrollTop = 300;
    pointer(ctx.card("a"), "pointermove", 60, 5);
    await frame();
    expect(scroller.scrollTop).toBeLessThan(300);
    const at = scroller.scrollTop;
    pointer(ctx.card("a"), "pointermove", 60, 100);
    await frame();
    await frame();
    expect(scroller.scrollTop).toBe(at);
  });

  it("treats the window's edge as the edge of a list cut off by it", async () => {
    scroller.getBoundingClientRect = () => new DOMRect(0, 0, 220, window.innerHeight + 300);
    pointer(ctx.card("a"), "pointermove", 60, window.innerHeight - 5);
    await frame();
    expect(scroller.scrollTop).toBeGreaterThan(0);
  });

  it("stops asking for frames once the list cannot scroll further that way", async () => {
    // At the top already, the pointer resting near the top edge: nothing left to scroll.
    pointer(ctx.card("a"), "pointermove", 60, 5);
    await frame();
    const raf = vi.spyOn(window, "requestAnimationFrame");
    await frame();
    expect(raf.mock.calls.length).toBeLessThanOrEqual(1);
    expect(scroller.scrollTop).toBe(0);
  });

  it("stops at the far end, even half a pixel short of it (a zoomed page)", async () => {
    scroller.scrollTop = 799.5;
    pointer(ctx.card("a"), "pointermove", 60, 195);
    await frame();
    const raf = vi.spyOn(window, "requestAnimationFrame");
    await frame();
    expect(raf.mock.calls.length).toBeLessThanOrEqual(1);
    expect(scroller.scrollTop).toBe(799.5);
  });

  it("scrolls the board sideways near its edges, and stops at its far end", async () => {
    const board = ctx.root;
    board.style.overflowX = "auto";
    Object.defineProperty(board, "clientWidth", { value: 300 });
    Object.defineProperty(board, "scrollWidth", { value: 900 });
    board.getBoundingClientRect = () => new DOMRect(0, 0, 300, 400);
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => board);
    pointer(ctx.card("a"), "pointermove", 295, 100);
    await frame();
    expect(board.scrollLeft).toBeGreaterThan(0);
    board.scrollLeft = 300;
    pointer(ctx.card("a"), "pointermove", 5, 100);
    await frame();
    expect(board.scrollLeft).toBeLessThan(300);
    board.scrollLeft = 599.5;
    pointer(ctx.card("a"), "pointermove", 295, 100);
    await frame();
    await frame();
    expect(board.scrollLeft).toBe(599.5);
  });

  it("stops scrolling when the drag ends", async () => {
    pointer(ctx.card("a"), "pointermove", 60, 190);
    await frame();
    pointer(ctx.card("a"), "pointercancel", 60, 190);
    const at = scroller.scrollTop;
    await frame();
    await frame();
    expect(scroller.scrollTop).toBe(at);
  });
});

describe("createDrag: lists, by a handle", () => {
  let board: Board<Entity, Entity>;
  let root: HTMLElement;
  let drag: Drag;
  let under: Element | null;
  let moves: unknown[];
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const list = (id: string) => root.querySelector(`[data-lp-list="${id}"]`) as HTMLElement;
  const handle = (id: string) => list(id).querySelector("[data-lp-list-handle]") as HTMLElement;
  const domLists = () =>
    [...root.querySelectorAll(":scope > [data-lp-list]")].map((element) =>
      element.getAttribute("data-lp-list"),
    );
  const boardLists = () => [...board.lists()].map((value) => value.id);

  beforeEach(() => {
    // Three lists side by side: x 0–100, 120–220, 240–340; each with a handle and one card.
    document.body.innerHTML = `<div id="root">${["one", "two", "three"]
      .map(
        (id) => `<section data-lp-list="${id}">
          <h2 data-lp-list-handle>${id}</h2>
          <ul data-lp-cards="${id}"><li data-lp-card="${id}-card">card</li></ul>
        </section>`,
      )
      .join("")}</div>`;
    root = document.getElementById("root") as HTMLElement;
    board = new Board<Entity, Entity>();
    ["one", "two", "three"].forEach((id, i) => {
      board.addList({ id }, null);
      board.addCard(id, { id: `${id}-card` }, null);
      list(id).getBoundingClientRect = () => new DOMRect(i * 120, 0, 100, 300);
    });
    under = null;
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => under);
    moves = [];
    board.on("move", (event) => moves.push(event));
    drag = createDrag(root, board);
  });
  afterEach(() => {
    drag.destroy();
    vi.restoreAllMocks();
  });

  async function dragList(id: string, x: number, release = true) {
    pointer(handle(id), "pointerdown", 50, 10);
    pointer(handle(id), "pointermove", 60, 10);
    under = root;
    pointer(handle(id), "pointermove", x, 10);
    await frame();
    if (release) pointer(handle(id), "pointerup", x, 10);
  }

  it("holds a list's place with a Placeholder of its width and height", async () => {
    await dragList("one", 60, false);
    const placeholder = root.querySelector("[data-lp-placeholder]") as HTMLElement;
    expect(placeholder.tagName).toBe("SECTION");
    expect([placeholder.style.width, placeholder.style.height]).toEqual(["100px", "300px"]);
    const clone = root.querySelector("[data-lp-clone]") as HTMLElement;
    expect(clone.hasAttribute("data-lp-list")).toBe(false);
  });

  it("moves a list past another's middle, in the Board and the DOM, with one move event", async () => {
    await dragList("one", 300);
    expect(boardLists()).toEqual(["two", "three", "one"]);
    expect(domLists()).toEqual(["two", "three", "one"]);
    expect(moves).toEqual([
      { kind: "list", id: "one", fromListId: null, toListId: null, prevId: "three", nextId: null },
    ]);
  });

  it("moves a list before another when left of its middle", async () => {
    await dragList("three", 140);
    expect(domLists()).toEqual(["one", "three", "two"]);
    expect(boardLists()).toEqual(["one", "three", "two"]);
  });

  it("still drags the card, not the list, when the card is pressed", () => {
    const card = root.querySelector('[data-lp-card="one-card"]') as HTMLElement;
    pointer(card, "pointerdown", 50, 100);
    pointer(card, "pointermove", 80, 100);
    expect(card.hasAttribute("data-lp-dragging")).toBe(true);
    expect(list("one").hasAttribute("data-lp-dragging")).toBe(false);
    pointer(card, "pointerup", 80, 100);
    // Only the handle drags a list: a press elsewhere in it starts nothing.
    const cards = root.querySelector('[data-lp-cards="two"]') as HTMLElement;
    pointer(cards, "pointerdown", 170, 200);
    pointer(cards, "pointermove", 200, 200);
    expect(list("two").hasAttribute("data-lp-dragging")).toBe(false);
  });

  it("drags from a handle that is itself a button, but not from a button inside a handle", () => {
    handle("one").innerHTML = '<button type="button">⋯</button>';
    const inner = handle("one").querySelector("button") as HTMLButtonElement;
    pointer(inner, "pointerdown", 50, 10);
    pointer(inner, "pointermove", 80, 10);
    expect(list("one").hasAttribute("data-lp-dragging")).toBe(false);
    pointer(inner, "pointerup", 80, 10);
    const button = document.createElement("button");
    button.setAttribute("data-lp-list-handle", "");
    list("two").prepend(button);
    pointer(button, "pointerdown", 150, 10);
    pointer(button, "pointermove", 180, 10);
    expect(list("two").hasAttribute("data-lp-dragging")).toBe(true);
  });

  it("puts a list back when the Board refuses the move, and rethrows", async () => {
    board.removeList("two");
    const before = root.innerHTML;
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => {
      errors.push(event.error);
      event.preventDefault();
    };
    window.addEventListener("error", onError);
    try {
      await dragList("two", 10);
    } catch (error) {
      errors.push(error);
    }
    window.removeEventListener("error", onError);
    expect(root.innerHTML).toBe(before);
    expect(String(errors[0])).toContain('unknown id "two"');
  });

  it("drops past a list the Board no longer holds", async () => {
    board.removeList("one");
    await dragList("three", 10);
    expect(boardLists()).toEqual(["three", "two"]);
  });

  it("with moveElements: false, a list's drop moves only the Board, and its removal cancels", async () => {
    drag.destroy();
    drag = createDrag(root, board, { moveElements: false });
    const markup = root.innerHTML;
    await dragList("one", 300);
    expect(boardLists()).toEqual(["two", "three", "one"]);
    expect(root.innerHTML).toBe(markup);
    await dragList("two", 300, false);
    board.removeList("two");
    expect(root.querySelector("[data-lp-clone], [data-lp-placeholder]")).toBeNull();
  });

  it("keeps the DOM in step when a listener throws after a list's move", async () => {
    board.on("move", () => {
      throw new Error("listener failed");
    });
    try {
      await dragList("one", 300);
    } catch {
      // rethrown after the DOM follows the Board
    }
    expect(domLists()).toEqual(boardLists());
  });
});

describe("createDrag: a root that is itself a list", () => {
  it("never drags the root by its handle; its cards still drag", () => {
    document.body.innerHTML = `
      <section data-lp-list="todo" id="root"><h2 data-lp-list-handle>To do</h2>
        <ul data-lp-cards="todo"><li data-lp-card="a">A</li></ul></section>`;
    const board = new Board<Entity, Entity>();
    board.addList({ id: "todo" }, null);
    board.addCard("todo", { id: "a" }, null);
    const root = document.getElementById("root") as HTMLElement;
    const drag = createDrag(root, board);
    const handle = root.querySelector("[data-lp-list-handle]") as HTMLElement;
    pointer(handle, "pointerdown", 50, 10);
    pointer(handle, "pointermove", 80, 10);
    expect(root.hasAttribute("data-lp-dragging")).toBe(false);
    expect(document.querySelector("[data-lp-placeholder]")).toBeNull();
    pointer(handle, "pointerup", 80, 10);
    const card = root.querySelector("[data-lp-card]") as HTMLElement;
    pointer(card, "pointerdown", 50, 60);
    pointer(card, "pointermove", 80, 60);
    expect(card.hasAttribute("data-lp-dragging")).toBe(true);
    drag.destroy();
  });
});

describe("createDrag with moveElements: false (a renderer draws the move)", () => {
  let ctx: ReturnType<typeof setup>;
  let drag: Drag;
  let under: Element | null;
  let markup: string;
  const list = (id: string) => ctx.root.querySelector(`[data-lp-cards="${id}"]`) as HTMLElement;
  const ids = (id: string) => [...ctx.board.cards(id)].map((card) => card.id);
  const leftovers = () => document.querySelectorAll("[data-lp-placeholder], [data-lp-clone]");

  function start(): void {
    drag = createDrag(ctx.root, ctx.board, { moveElements: false });
    markup = ctx.root.innerHTML;
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 70, 30);
  }
  /** Points at the empty "done" list and lets the frame place the Placeholder there. */
  async function overDone(): Promise<void> {
    under = list("done");
    pointer(ctx.card("a"), "pointermove", 60, 300);
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }

  beforeEach(() => {
    ctx = setup();
    under = null;
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => under);
  });
  afterEach(() => {
    drag.destroy();
    vi.restoreAllMocks();
  });

  it("a drop changes the Board, with one move event, and moves no element", async () => {
    const moves: unknown[] = [];
    ctx.board.on("move", (event) => moves.push(event));
    start();
    await overDone();
    expect(list("done").querySelector("[data-lp-placeholder]")).not.toBeNull();
    pointer(ctx.card("a"), "pointerup", 60, 300);
    expect([ids("todo"), ids("done")]).toEqual([["b"], ["a"]]);
    expect(moves).toHaveLength(1);
    // The card is shown again where it was, as it was: the renderer draws the move.
    expect(leftovers()).toHaveLength(0);
    expect(ctx.root.innerHTML).toBe(markup);
  });

  it("Esc changes nothing", async () => {
    start();
    await overDone();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect([ids("todo"), ids("done")]).toEqual([["a", "b"], []]);
    expect(ctx.root.innerHTML).toBe(markup);
  });

  it("removing the dragged card cancels the drag; the release does nothing", async () => {
    start();
    await overDone();
    ctx.board.removeCard("a");
    expect(leftovers()).toHaveLength(0);
    pointer(ctx.card("a"), "pointerup", 60, 300);
    expect([ids("todo"), ids("done")]).toEqual([["b"], []]);
  });

  it("removing the list the Placeholder is in cancels the drag; the release does nothing", async () => {
    start();
    await overDone();
    ctx.board.removeList("done");
    expect(leftovers()).toHaveLength(0);
    pointer(ctx.card("a"), "pointerup", 60, 300);
    expect(ids("todo")).toEqual(["a", "b"]);
  });

  it("another Board change goes on with the drag", async () => {
    start();
    await overDone();
    ctx.board.addCard("todo", { id: "x" }, null);
    expect(leftovers()).toHaveLength(2);
  });

  it("a listener that throws after the move: the Board moved, no element did", async () => {
    ctx.board.on("move", () => {
      throw new Error("listener failed");
    });
    start();
    await overDone();
    expect(() => pointer(ctx.card("a"), "pointerup", 60, 300)).toThrow("listener failed");
    expect([ids("todo"), ids("done")]).toEqual([["b"], ["a"]]);
    expect(leftovers()).toHaveLength(0);
    expect(ctx.root.innerHTML).toBe(markup);
  });

  it.each(["drop", "Esc", "destroy"])("its Board listener is removed on %s", async (how) => {
    // Every unsubscribe the engine gets from the Board is recorded, then still unsubscribes.
    const removed: string[] = [];
    const on = ctx.board.on.bind(ctx.board);
    vi.spyOn(ctx.board, "on").mockImplementation((event, listener) => {
      const off = on(event, listener);
      return () => {
        removed.push(String(event));
        off();
      };
    });
    start();
    await overDone();
    if (how === "drop") pointer(ctx.card("a"), "pointerup", 60, 300);
    else if (how === "Esc") document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    else drag.destroy();
    expect(removed).toEqual(["change"]);
  });
});

/**
 * Every listener added from now on to the document's nodes or the window, less those removed
 * since. happy-dom's `EventTarget` is not `globalThis.EventTarget` (GOTCHAS): the spies go on the
 * prototype holding `document`'s `addEventListener`.
 */
function listenersLeft(): unknown[][] {
  const left: unknown[][] = [];
  const capture = (options: unknown) =>
    typeof options === "boolean"
      ? options
      : !!(options as { capture?: boolean } | undefined)?.capture;
  let proto: EventTarget = document;
  while (!Object.hasOwn(proto, "addEventListener")) proto = Object.getPrototypeOf(proto);
  const { addEventListener: add, removeEventListener: remove } = proto;
  vi.spyOn(proto, "addEventListener").mockImplementation(function (this: EventTarget, ...args) {
    // happy-dom adds its own to an AbortSignal: only the document's nodes and the window count.
    if (this instanceof Node || this === window)
      left.push([this, args[0], args[1], capture(args[2])]);
    add.apply(this, args);
  });
  vi.spyOn(proto, "removeEventListener").mockImplementation(function (this: EventTarget, ...args) {
    const at = left.findIndex(
      ([target, type, listener, captured]) =>
        target === this &&
        type === args[0] &&
        listener === args[1] &&
        captured === capture(args[2]),
    );
    if (at !== -1) left.splice(at, 1);
    remove.apply(this, args);
  });
  return left;
}

describe("createDrag: destroy() from a Board listener during the drop", () => {
  let ctx: ReturnType<typeof setup>;
  let drag: Drag;
  let under: Element | null;
  let left: unknown[][];
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const list = (id: string) => ctx.root.querySelector(`[data-lp-cards="${id}"]`) as HTMLElement;
  const domOrder = () =>
    [...ctx.root.querySelectorAll("[data-lp-cards]")].map((cards) =>
      [...cards.querySelectorAll("[data-lp-card]")].map((card) =>
        card.getAttribute("data-lp-card"),
      ),
    );
  const boardOrder = () =>
    [...ctx.board.lists()].map((value) => [...ctx.board.cards(value.id)].map((card) => card.id));
  /** No Clone, Placeholder, mark, inline style or listener of the engine's is left. */
  function expectNothingLeft() {
    const marks =
      "[data-lp-clone], [data-lp-placeholder], [data-lp-dragging], [data-lp-grabbed], [data-lp-live]";
    expect(document.querySelector(marks)).toBeNull();
    expect(ctx.card("a").getAttribute("style")).toBe("display: flex; margin: 3px 2px;");
    expect(left.map(([target, type]) => `${(target as Node).nodeName} ${type}`)).toEqual([]);
  }

  beforeEach(() => {
    ctx = setup();
    // A third card c, and boxes: b 100–140, c 160–200.
    const c = document.createElement("li");
    c.setAttribute("data-lp-card", "c");
    ctx.card("b").after(c);
    ctx.board.addCard("todo", { id: "c" }, null);
    ctx.card("b").getBoundingClientRect = () => new DOMRect(10, 100, 200, 40);
    ctx.card("c").getBoundingClientRect = () => new DOMRect(10, 160, 200, 40);
    under = null;
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => under);
    left = listenersLeft();
  });
  afterEach(() => vi.restoreAllMocks());

  async function dragCard(target: Element, y: number) {
    pointer(ctx.card("a"), "pointerdown", 50, 30);
    pointer(ctx.card("a"), "pointermove", 70, 30);
    under = target;
    pointer(ctx.card("a"), "pointermove", 60, y);
    await frame();
    pointer(ctx.card("a"), "pointerup", 60, y);
  }

  it.each(["move", "change"] as const)(
    "finishes a card's drop within its list (%s)",
    async (event) => {
      drag = createDrag(ctx.root, ctx.board);
      ctx.board.on(event, () => drag.destroy());
      await dragCard(ctx.card("c"), 170);
      expect(boardOrder()).toEqual([["b", "a", "c"], []]);
      expect(domOrder()).toEqual(boardOrder());
      expectNothingLeft();
    },
  );

  it.each(["move", "change"] as const)(
    "finishes a card's drop into another list (%s)",
    async (event) => {
      drag = createDrag(ctx.root, ctx.board);
      ctx.board.on(event, () => drag.destroy());
      await dragCard(list("done"), 300);
      expect(boardOrder()).toEqual([["b", "c"], ["a"]]);
      expect(domOrder()).toEqual(boardOrder());
      expectNothingLeft();
    },
  );

  it.each(["move", "change"] as const)("finishes a list's drop (%s)", async (event) => {
    // The two lists side by side, by their handles: todo x 0–100, done x 120–220.
    for (const [i, id] of ["todo", "done"].entries()) {
      const section = list(id).parentElement as HTMLElement;
      section.setAttribute("data-lp-list", id);
      section.insertAdjacentHTML("afterbegin", `<h2 data-lp-list-handle>${id}</h2>`);
      section.getBoundingClientRect = () => new DOMRect(i * 120, 0, 100, 300);
    }
    const handle = ctx.root.querySelector("[data-lp-list-handle]") as HTMLElement;
    const domLists = () =>
      [...ctx.root.querySelectorAll("[data-lp-list]")].map((e) => e.getAttribute("data-lp-list"));
    drag = createDrag(ctx.root, ctx.board);
    ctx.board.on(event, () => drag.destroy());
    pointer(handle, "pointerdown", 50, 10);
    pointer(handle, "pointermove", 60, 10);
    under = ctx.root;
    pointer(handle, "pointermove", 200, 10);
    await frame();
    pointer(handle, "pointerup", 200, 10);
    expect([...ctx.board.lists()].map((value) => value.id)).toEqual(["done", "todo"]);
    expect(domLists()).toEqual(["done", "todo"]);
    expect(list("todo").parentElement?.getAttribute("style")).toBeNull();
    expectNothingLeft();
  });

  it("a drop's place is forgotten: Esc on the next drag puts the item back", async () => {
    drag = createDrag(ctx.root, ctx.board);
    await dragCard(ctx.card("c"), 170);
    pointer(ctx.card("a"), "pointerdown", 50, 130);
    pointer(ctx.card("a"), "pointermove", 70, 130);
    under = list("done");
    pointer(ctx.card("a"), "pointermove", 60, 300);
    await frame();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(boardOrder()).toEqual([["b", "a", "c"], []]);
    expect(domOrder()).toEqual(boardOrder());
    drag.destroy();
    expectNothingLeft();
  });

  it("moveElements: false: only the Board moves", async () => {
    drag = createDrag(ctx.root, ctx.board, { moveElements: false });
    ctx.board.on("move", () => drag.destroy());
    await dragCard(ctx.card("c"), 170);
    expect(boardOrder()).toEqual([["b", "a", "c"], []]);
    expect(domOrder()).toEqual([["a", "b", "c"], []]);
    expectNothingLeft();
  });

  it("a keyboard step, and Esc after it", () => {
    const key = (name: string) =>
      ctx.card("a").dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true }));
    drag = createDrag(ctx.root, ctx.board);
    const off = ctx.board.on("move", () => drag.destroy());
    ctx.card("a").focus();
    key(" ");
    key("ArrowDown");
    expect(domOrder()).toEqual([["b", "a", "c"], []]);
    expect(domOrder()).toEqual(boardOrder());
    expectNothingLeft();
    // Picked up again by a new engine, stepped, then Esc puts it back.
    off();
    drag = createDrag(ctx.root, ctx.board);
    key(" ");
    key("ArrowDown");
    ctx.board.on("move", () => drag.destroy());
    key("Escape");
    expect(domOrder()).toEqual([["b", "a", "c"], []]);
    expect(domOrder()).toEqual(boardOrder());
    expectNothingLeft();
  });

  it("mount's destroy() leaves the root as it was", async () => {
    document.body.innerHTML = `<main id="root"><p>kept</p></main>`;
    const root = document.getElementById("root") as HTMLElement;
    const before = root.innerHTML;
    const drawn = new Map<string, HTMLElement>();
    const render = (item: Entity) => {
      const element = document.createElement("article");
      element.textContent = item.id;
      drawn.set(item.id, element);
      return element;
    };
    const mounted = mount(root, ctx.board, { renderList: render, renderCard: render });
    const a = drawn.get("a") as HTMLElement;
    a.getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
    (drawn.get("c") as HTMLElement).getBoundingClientRect = () => new DOMRect(10, 160, 200, 40);
    ctx.board.on("move", () => mounted.destroy());
    pointer(a, "pointerdown", 50, 30);
    pointer(a, "pointermove", 70, 30);
    under = drawn.get("c") as HTMLElement;
    pointer(a, "pointermove", 60, 170);
    await frame();
    pointer(a, "pointerup", 60, 170);
    expect(boardOrder()).toEqual([["b", "a", "c"], []]);
    expect(root.innerHTML).toBe(before);
    expect(left.map(([target, type]) => `${(target as Node).nodeName} ${type}`)).toEqual([]);
  });
});
