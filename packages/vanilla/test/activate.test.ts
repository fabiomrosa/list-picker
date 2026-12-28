// @vitest-environment happy-dom
import { Board } from "@list-picker/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDrag, type Drag } from "../src/index.ts";

type Entity = { id: string };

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

function pointer(target: Element, type: string, x: number, y: number) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, button: 0 }),
  );
}

/** A click as a pointer makes it (`detail` 1); a keyboard's click has `detail` 0. */
const click = (target: Element) =>
  target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));

describe("createDrag: activating a card or a list", () => {
  let root: HTMLElement;
  let board: Board<Entity, Entity>;
  let drag: Drag | undefined;
  let activated: { kind: string; id: string }[];
  beforeEach(() => {
    document.body.innerHTML = `
      <div id="root">
        <section data-lp-list="todo"><h2 data-lp-list-handle tabindex="0">To do</h2>
          <ul data-lp-cards="todo">
            <li data-lp-card="a" tabindex="0">A <button type="button">×</button></li>
            <li data-lp-card="b" tabindex="0">B</li>
          </ul></section>
      </div>`;
    board = new Board<Entity, Entity>();
    board.addList({ id: "todo" }, null);
    board.addCard("todo", { id: "a" }, null);
    board.addCard("todo", { id: "b" }, null);
    root = document.getElementById("root") as HTMLElement;
    activated = [];
    drag = createDrag(root, board, { onActivate: (item) => activated.push({ ...item }) });
  });
  afterEach(() => {
    drag?.destroy();
    vi.restoreAllMocks();
  });

  const card = (id: string) => root.querySelector(`[data-lp-card="${id}"]`) as HTMLElement;
  const handle = () => root.querySelector("[data-lp-list-handle]") as HTMLElement;

  it("activates on a click on a card or a list's handle, not on a control or elsewhere", () => {
    click(card("a"));
    click(handle());
    click(card("a").querySelector("button") as HTMLElement);
    click(root.querySelector("[data-lp-cards]") as HTMLElement);
    expect(activated).toEqual([
      { kind: "card", id: "a" },
      { kind: "list", id: "todo" },
    ]);
  });

  it.each(["button", "a"])("activates a card that is itself a <%s> on a click", (tag) => {
    const control = document.createElement(tag);
    control.setAttribute("data-lp-card", "b");
    if (tag === "a") control.setAttribute("href", "#b");
    card("b").replaceWith(control);
    pointer(control, "pointerdown", 50, 30);
    pointer(control, "pointerup", 50, 30);
    click(control);
    expect(activated).toEqual([{ kind: "card", id: "b" }]);
  });

  it.each(["a", "button"])(
    "leaves Enter on a card that is itself a <%s> to the browser's click, which activates once",
    (tag) => {
      const control = document.createElement(tag);
      if (tag === "a") control.setAttribute("href", "#b");
      control.setAttribute("data-lp-card", "b");
      card("b").replaceWith(control);
      control.focus();
      expect(key(control, "Enter").defaultPrevented).toBe(false);
      expect(activated).toEqual([]);
      // The browser's click from that Enter (`detail` 0).
      control.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 }),
      );
      expect(activated).toEqual([{ kind: "card", id: "b" }]);
    },
  );

  it.each(["submit", "reset", "image", "button"])(
    "leaves Enter on a card that is itself an <input type=%s> to the browser's click, which activates once",
    (type) => {
      const control = document.createElement("input");
      control.type = type;
      control.setAttribute("data-lp-card", "b");
      card("b").replaceWith(control);
      control.focus();
      expect(key(control, "Enter").defaultPrevented).toBe(false);
      expect(activated).toEqual([]);
      control.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 }),
      );
      expect(activated).toEqual([{ kind: "card", id: "b" }]);
    },
  );

  it.each(["<button>", "<input type=submit>"])(
    "without onActivate, Enter on a handle that is itself a %s clicks nothing, as its pointer click",
    (tag) => {
      drag?.destroy();
      drag = createDrag(root, board);
      // A list pressed by its handle holds the pointer capture: the click goes to the list.
      const control = document.createElement(tag === "<button>" ? "button" : "input");
      if (tag !== "<button>") control.setAttribute("type", "submit");
      control.setAttribute("data-lp-list-handle", "");
      handle().replaceWith(control);
      control.focus();
      expect(key(control, "Enter").defaultPrevented).toBe(true);
    },
  );

  it("activates a handle that is itself a button on Enter, as its click: neither submits", () => {
    // A list pressed by its handle holds the pointer capture: the click goes to the list.
    const button = document.createElement("button");
    button.setAttribute("data-lp-list-handle", "");
    handle().replaceWith(button);
    button.focus();
    expect(key(button, "Enter").defaultPrevented).toBe(true);
    expect(activated).toEqual([{ kind: "list", id: "todo" }]);
  });

  it("never activates a root that is itself a list, by its handle; its cards still activate", () => {
    drag?.destroy();
    const list = root.querySelector("[data-lp-list]") as HTMLElement;
    drag = createDrag(list, board, { onActivate: (item) => activated.push({ ...item }) });
    pointer(handle(), "pointerdown", 50, 10);
    pointer(handle(), "pointerup", 50, 10);
    click(handle());
    key(handle(), "Enter");
    click(card("b"));
    expect(activated).toEqual([{ kind: "card", id: "b" }]);
  });

  it("activates a list pressed by its handle when the click goes to the list (pointer capture)", () => {
    const list = root.querySelector("[data-lp-list]") as HTMLElement;
    pointer(handle(), "pointerdown", 50, 10);
    pointer(list, "pointerup", 50, 10);
    // Chrome sends the click to the element holding the capture: the list, not its handle.
    click(list);
    expect(activated).toEqual([{ kind: "list", id: "todo" }]);
    // A click on the list's body, with no press on its handle, activates nothing.
    pointer(list, "pointerdown", 50, 200);
    click(list);
    expect(activated).toHaveLength(1);
    // Nor a later click on it, from code, after the press it belonged to.
    pointer(handle(), "pointerdown", 50, 10);
    pointer(list, "pointerup", 50, 10);
    click(list);
    list.click();
    expect(activated).toHaveLength(2);
  });

  it("lets the click that ends a drag reach neither the card nor the page", () => {
    const own: string[] = [];
    card("a").addEventListener("click", () => own.push("card"));
    document.addEventListener("click", () => own.push("page"));
    card("a").getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => null);
    pointer(card("a"), "pointerdown", 50, 30);
    pointer(card("a"), "pointermove", 80, 30);
    pointer(card("a"), "pointerup", 80, 30);
    click(card("a"));
    expect(activated).toEqual([]);
    expect(own).toEqual([]);
    // The next press and click are ordinary again.
    pointer(card("a"), "pointerdown", 50, 30);
    pointer(card("a"), "pointerup", 50, 30);
    click(card("a"));
    expect(activated).toEqual([{ kind: "card", id: "a" }]);
    expect(own).toEqual(["card", "page"]);
  });

  it("swallows the click after a drag without `onActivate` too, preventing its default", () => {
    drag?.destroy();
    drag = createDrag(root, board);
    const own: string[] = [];
    card("a").addEventListener("click", () => own.push("card"));
    card("a").getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => null);
    pointer(card("a"), "pointerdown", 50, 30);
    pointer(card("a"), "pointermove", 80, 30);
    pointer(card("a"), "pointerup", 80, 30);
    const event = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 });
    expect(card("a").dispatchEvent(event)).toBe(false);
    expect(own).toEqual([]);
  });

  it("activates nothing for a list's press that became a drag, with no click after it", () => {
    const list = root.querySelector("[data-lp-list]") as HTMLElement;
    list.getBoundingClientRect = () => new DOMRect(0, 0, 200, 300);
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => null);
    pointer(handle(), "pointerdown", 50, 10);
    pointer(list, "pointermove", 80, 10);
    pointer(list, "pointerup", 80, 10);
    // No click followed the drag (Chrome sends none); a later click from code is not the press's.
    list.click();
    expect(activated).toEqual([]);
  });

  it("never swallows a keyboard's click (detail 0) after a drag", () => {
    const own: string[] = [];
    card("a").addEventListener("click", () => own.push("card"));
    card("a").getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => null);
    pointer(card("a"), "pointerdown", 50, 30);
    pointer(card("a"), "pointermove", 80, 30);
    pointer(card("a"), "pointerup", 80, 30);
    card("a").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    expect(own).toEqual(["card"]);
  });

  it("swallows no click after a drag once a key is pressed in `root`: Firefox's Enter on a link", () => {
    // Firefox's click from Enter on a link has `detail` 1, as a pointer's; no click ended the drag.
    const link = document.createElement("a");
    link.setAttribute("href", "#b");
    link.setAttribute("data-lp-card", "b");
    card("b").replaceWith(link);
    card("a").getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => null);
    pointer(card("a"), "pointerdown", 50, 30);
    pointer(card("a"), "pointermove", 80, 30);
    pointer(card("a"), "pointerup", 80, 30);
    link.focus();
    key(link, "Enter");
    const event = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(activated).toEqual([{ kind: "card", id: "b" }]);
  });

  it("swallows no click after a drag whose next press a control keeps from `root`", () => {
    card("a").getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => null);
    pointer(card("a"), "pointerdown", 50, 30);
    pointer(card("a"), "pointermove", 80, 30);
    pointer(card("a"), "pointerup", 80, 30);
    const button = card("b").appendChild(document.createElement("span"));
    button.addEventListener("pointerdown", (event) => event.stopPropagation());
    const clicks: string[] = [];
    button.addEventListener("click", () => clicks.push("control"));
    pointer(button, "pointerdown", 50, 120);
    click(button);
    expect(clicks).toEqual(["control"]);
  });

  it("activates nothing on Enter during a pointer press", () => {
    card("a").getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
    pointer(card("a"), "pointerdown", 50, 30);
    card("a").focus();
    key(card("a"), "Enter");
    pointer(card("a"), "pointerup", 50, 30);
    expect(activated).toEqual([]);
  });

  it("activates on Enter on a focused card or handle; Space still picks up", () => {
    card("a").focus();
    expect(key(card("a"), "Enter").defaultPrevented).toBe(true);
    key(card("a"), "Enter", true);
    handle().focus();
    key(handle(), "Enter");
    const button = card("a").querySelector("button") as HTMLElement;
    button.focus();
    expect(key(button, "Enter").defaultPrevented).toBe(false);
    expect(activated).toEqual([
      { kind: "card", id: "a" },
      { kind: "list", id: "todo" },
    ]);
    card("a").focus();
    key(card("a"), " ");
    expect(card("a").hasAttribute("data-lp-grabbed")).toBe(true);
    key(card("a"), "Enter");
    expect(card("a").hasAttribute("data-lp-grabbed")).toBe(true);
    expect(activated).toHaveLength(2);
  });

  it("keeps the browser's click and scroll from Enter's and Space's repeats, and Enter from a picked-up card", () => {
    card("a").focus();
    key(card("a"), "Enter");
    expect(key(card("a"), "Enter", true).defaultPrevented).toBe(true);
    key(card("a"), " ");
    expect(key(card("a"), " ", true).defaultPrevented).toBe(true);
    expect(key(card("a"), "Enter").defaultPrevented).toBe(true);
    expect(activated).toEqual([{ kind: "card", id: "a" }]);
    // A control inside the card keeps its Enter, while the card is picked up and held down too.
    const button = card("a").querySelector("button") as HTMLElement;
    expect(key(button, "Enter").defaultPrevented).toBe(false);
    expect(key(button, "Enter", true).defaultPrevented).toBe(false);
  });

  it("without `onActivate`, still keeps the repeats of Enter and Space on a card", () => {
    drag?.destroy();
    drag = createDrag(root, board);
    card("a").focus();
    expect(key(card("a"), "Enter", true).defaultPrevented).toBe(true);
    expect(key(card("a"), " ", true).defaultPrevented).toBe(true);
  });

  it("without `onActivate`, leaves Enter and clicks alone", () => {
    drag?.destroy();
    drag = createDrag(root, board);
    card("a").focus();
    expect(key(card("a"), "Enter").defaultPrevented).toBe(false);
    expect(card("a").hasAttribute("data-lp-grabbed")).toBe(false);
  });

  it("reads onActivate at each click and Enter, so it can be given or removed later", () => {
    drag?.destroy();
    const options: { onActivate?: (item: { kind: string; id: string }) => void } = {};
    drag = createDrag(root, board, options);
    card("a").focus();
    expect(key(card("a"), "Enter").defaultPrevented).toBe(false);
    options.onActivate = (item) => activated.push({ ...item });
    expect(key(card("a"), "Enter").defaultPrevented).toBe(true);
    click(card("b"));
    delete options.onActivate;
    expect(key(card("a"), "Enter").defaultPrevented).toBe(false);
    click(card("b"));
    // A plain-JS caller's `null` is none either.
    Object.assign(options, { onActivate: null });
    expect(key(card("a"), "Enter").defaultPrevented).toBe(false);
    expect(activated).toEqual([
      { kind: "card", id: "a" },
      { kind: "card", id: "b" },
    ]);
  });

  it("activates nothing after destroy", () => {
    drag?.destroy();
    drag = undefined;
    click(card("a"));
    card("a").focus();
    key(card("a"), "Enter");
    expect(activated).toEqual([]);
  });
});
