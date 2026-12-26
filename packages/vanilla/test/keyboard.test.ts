// @vitest-environment happy-dom
import { Board, type MoveEvent } from "@list-picker/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDrag, type Drag, mount } from "../src/index.ts";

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

  it("keeps its Esc from the page's own Esc handlers, and lets any other Esc through", () => {
    const seen: string[] = [];
    const onDocument = (event: KeyboardEvent) =>
      event.key === "Escape" && seen.push(`document ${event.defaultPrevented}`);
    const onWindow = (event: KeyboardEvent) => event.key === "Escape" && seen.push("window");
    document.addEventListener("keydown", onDocument);
    window.addEventListener("keydown", onWindow);
    try {
      press("b", " ", "ArrowDown", "Escape"); // the pick-up's Esc
      expect(boardOrder()).toEqual([["a", "b", "c"], ["d"], []]);
      expect(seen).toEqual([]);
      press("b", "Escape"); // nothing picked up
      expect(seen).toEqual(["document false", "window"]);
    } finally {
      document.removeEventListener("keydown", onDocument);
      window.removeEventListener("keydown", onWindow);
    }
  });

  it("keeps the repeats of its Esc, held down, from the page, until Esc is pressed again", () => {
    const seen: string[] = [];
    const onDocument = (event: KeyboardEvent) =>
      event.key === "Escape" && seen.push(`${event.repeat} ${event.defaultPrevented}`);
    document.addEventListener("keydown", onDocument);
    try {
      press("b", " ", "ArrowDown", "Escape"); // the pick-up's Esc
      key(ctx.card("b"), "Escape", true); // its repeats, Esc still held
      key(ctx.card("b"), "Escape", true);
      expect(seen).toEqual([]);
      key(ctx.card("b"), "Escape"); // pressed again, nothing picked up: the page's
      key(ctx.card("b"), "Escape", true);
      expect(seen).toEqual(["false false", "true false"]);
    } finally {
      document.removeEventListener("keydown", onDocument);
    }
  });

  it("lets Esc's repeats through again once its Esc is released", () => {
    const seen: boolean[] = [];
    const onDocument = (event: KeyboardEvent) => event.key === "Escape" && seen.push(event.repeat);
    document.addEventListener("keydown", onDocument);
    try {
      press("b", " ", "ArrowDown", "Escape");
      ctx.card("b").dispatchEvent(new KeyboardEvent("keyup", { key: "Escape", bubbles: true }));
      // An Esc pressed outside `root` (a dialog's) and held while the focus comes back to the card.
      key(ctx.card("b"), "Escape", true);
      expect(seen).toEqual([true]);
    } finally {
      document.removeEventListener("keydown", onDocument);
    }
  });

  it("keeps the browser's Esc action too when a Board listener throws during Esc", () => {
    press("b", " ", "ArrowDown");
    ctx.board.on("move", () => {
      throw new Error("listener");
    });
    const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    expect(() => ctx.card("b").dispatchEvent(event)).toThrow("listener");
    expect(event.defaultPrevented).toBe(true);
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

  it("never picks up a root that is itself a list, nor moves it among the lists beside it", () => {
    drag.destroy();
    drag = createDrag(list("one"), board);
    press("one", " ", "ArrowRight", " ");
    expect(list("one").hasAttribute("data-lp-grabbed")).toBe(false);
    expect(moves).toHaveLength(0);
    expect(boardOrder()).toEqual(["one", "two", "three"]);
  });
});

describe("createDrag: a card that is itself a button, with the keyboard", () => {
  it("picks it up with Space and moves it", () => {
    document.body.innerHTML = `<div id="root"><div data-lp-cards="todo">
      <button type="button" data-lp-card="a">A</button><button type="button" data-lp-card="b">B</button>
    </div></div>`;
    const board = new Board<Entity, Entity>();
    board.addList({ id: "todo" }, null);
    board.addCard("todo", { id: "a" }, null);
    board.addCard("todo", { id: "b" }, null);
    const root = document.getElementById("root") as HTMLElement;
    const drag = createDrag(root, board);
    const card = root.querySelector('[data-lp-card="a"]') as HTMLElement;
    card.focus();
    // Handled, so the button's own Space click does not follow.
    expect(key(card, " ").defaultPrevented).toBe(true);
    key(card, "ArrowDown");
    key(card, " ");
    expect([...board.cards("todo")].map((value) => value.id)).toEqual(["b", "a"]);
    drag.destroy();
  });
});

// "timer": a renderer redrawing in a timer of its own, after the engine's (zoneless Angular's in
// WebKit, L13.6).
describe.each(["sync", "microtask", "timer"] as const)(
  "createDrag with moveElements: false, keyboard, a renderer redrawing in %s",
  (when) => {
    let ctx: ReturnType<typeof setup>;
    let drag: Drag;
    // After a "timer" renderer's timer, and the engine's refocus, a frame later.
    const settle = () =>
      new Promise((resolve) => setTimeout(() => requestAnimationFrame(resolve), 0));
    const boardOrder = () =>
      [...ctx.board.lists()].map((list) => [...ctx.board.cards(list.id)].map((card) => card.id));
    const grabbed = () => [...ctx.root.querySelectorAll("[data-lp-grabbed]")].map((el) => el.id);

    const handle = (id: string) =>
      ctx.root.querySelector(`[data-lp-list="${id}"] [data-lp-list-handle]`) as HTMLElement;
    const listOrder = () => [...ctx.board.lists()].map((list) => list.id);

    /**
     * Draws every list (its handle, its cards) and card from the Snapshot with new elements, as a
     * framework may; but none whose id starts with "hidden", as a filtered view.
     */
    function redraw(): void {
      const shown = ({ id }: Entity) => !id.startsWith("hidden");
      ctx.root.replaceChildren(
        ...ctx.board
          .snapshot()
          .lists.filter(({ list }) => shown(list))
          .map(({ list, cards }) => {
            const section = document.createElement("section");
            section.setAttribute("data-lp-list", list.id);
            section.id = list.id;
            const title = section.appendChild(document.createElement("h2"));
            title.setAttribute("data-lp-list-handle", "");
            title.tabIndex = 0;
            const ul = section.appendChild(document.createElement("ul"));
            ul.setAttribute("data-lp-cards", list.id);
            for (const card of cards.filter(shown)) {
              const li = document.createElement("li");
              li.setAttribute("data-lp-card", card.id);
              li.id = card.id;
              li.tabIndex = 0;
              ul.append(li);
            }
            return section;
          }),
      );
    }

    beforeEach(() => {
      // A frame after the timers already queued, as a browser's: happy-dom runs it as an immediate,
      // before a "timer" renderer's timer queued a millisecond later (GOTCHAS).
      vi.spyOn(window, "requestAnimationFrame").mockImplementation(
        (frame) => setTimeout(() => frame(performance.now())) as unknown as number,
      );
      vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => clearTimeout(id));
      ctx = setup();
      redraw();
      ctx.board.on("change", () =>
        when === "sync"
          ? redraw()
          : when === "microtask"
            ? queueMicrotask(redraw)
            : setTimeout(redraw),
      );
      drag = createDrag(ctx.root, ctx.board, { moveElements: false });
    });
    afterEach(() => {
      drag.destroy();
      vi.restoreAllMocks();
    });

    it("steps move the Board only; the pick-up and the focus follow the redrawn item", async () => {
      ctx.card("a").focus();
      key(ctx.card("a"), " ");
      key(ctx.card("a"), "ArrowDown");
      await settle();
      expect(boardOrder()).toEqual([["b", "a", "c"], ["d"], []]);
      expect([grabbed(), document.activeElement]).toEqual([["a"], ctx.card("a")]);
      key(ctx.card("a"), "ArrowRight");
      await settle();
      // The same position in the next list: after "d", at its end.
      expect(boardOrder()).toEqual([["b", "c"], ["d", "a"], []]);
      expect([grabbed(), document.activeElement]).toEqual([["a"], ctx.card("a")]);
      key(ctx.card("a"), " ");
      await settle();
      expect(grabbed()).toEqual([]);
      expect(ctx.moves).toHaveLength(2);
    });

    it("keys faster than the renderer: a card steps from the Board's order, and keeps the focus", async () => {
      ctx.card("a").focus();
      // Each key on the card as drawn then: for the microtask and timer renderers, still where
      // it was picked up. The third → is past the last list: nothing.
      const keys = [" ", "ArrowDown", "ArrowDown", "ArrowUp", "ArrowRight", "ArrowRight"];
      for (const name of [...keys, "ArrowRight"]) key(ctx.card("a"), name);
      expect(boardOrder()).toEqual([["b", "c"], ["d"], ["a"]]);
      key(ctx.card("a"), "ArrowLeft"); // Done's first place: Doing's first
      expect(boardOrder()).toEqual([["b", "c"], ["a", "d"], []]);
      key(ctx.card("a"), " ");
      await settle();
      expect([grabbed(), document.activeElement]).toEqual([[], ctx.card("a")]);
      expect(ctx.moves).toHaveLength(6);
    });

    it("keys faster than the renderer: a list steps from the Board's order", async () => {
      handle("todo").focus();
      // The first ← is past the first place: nothing.
      for (const name of [" ", "ArrowLeft", "ArrowRight", "ArrowRight"]) key(handle("todo"), name);
      expect(listOrder()).toEqual(["doing", "done", "todo"]);
      key(handle("todo"), "ArrowLeft");
      expect(listOrder()).toEqual(["doing", "todo", "done"]);
      key(handle("todo"), " ");
      await settle();
      expect([grabbed(), document.activeElement]).toEqual([[], handle("todo")]);
    });

    it("keys faster than the renderer: Esc after a drop and a new pick-up keeps the drop", async () => {
      ctx.card("a").focus();
      for (const name of [" ", "ArrowDown", " ", " ", "Escape"]) key(ctx.card("a"), name);
      await settle();
      expect(boardOrder()).toEqual([["b", "a", "c"], ["d"], []]);
      expect([grabbed(), document.activeElement]).toEqual([[], ctx.card("a")]);
    });

    it("a step passes one drawn item; what the page doesn't draw is never a target", async () => {
      ctx.board.addCard("todo", { id: "hidden" }, "b");
      ctx.board.addList({ id: "hiddenList" }, "done");
      await settle();
      ctx.card("a").focus();
      key(ctx.card("a"), " ");
      key(ctx.card("a"), "ArrowDown"); // past b, not only past the hidden card
      expect(boardOrder()).toEqual([["hidden", "b", "a", "c"], ["d"], [], []]);
      key(ctx.card("a"), "ArrowRight");
      key(ctx.card("a"), "ArrowRight"); // past the hidden list, to Done
      expect(boardOrder()).toEqual([["hidden", "b", "c"], ["d"], [], ["a"]]);
      key(ctx.card("a"), " ");
      handle("todo").focus();
      key(handle("todo"), " ");
      key(handle("todo"), "ArrowRight"); // past Doing, before Done: after the hidden list
      expect(listOrder()).toEqual(["doing", "hiddenList", "todo", "done"]);
      key(handle("todo"), "ArrowRight");
      expect(listOrder()).toEqual(["doing", "hiddenList", "done", "todo"]);
    });

    it.runIf(when === "microtask")(
      "the engine writes no element move: until the renderer runs, the DOM is as it was",
      () => {
        ctx.card("a").focus();
        key(ctx.card("a"), " ");
        const markup = ctx.root.innerHTML.replace(/ data-lp-grabbed=""/g, "");
        key(ctx.card("a"), "ArrowRight");
        expect(boardOrder()).toEqual([["b", "c"], ["a", "d"], []]); // first place: "a" was first
        expect(ctx.root.innerHTML.replace(/ data-lp-grabbed=""/g, "")).toBe(markup);
      },
    );

    it("Esc puts the Board back where the item was picked up", async () => {
      ctx.card("a").focus();
      key(ctx.card("a"), " ");
      key(ctx.card("a"), "ArrowRight");
      await settle();
      key(ctx.card("a"), "ArrowRight");
      await settle();
      key(ctx.card("a"), "Escape");
      await settle();
      expect(boardOrder()).toEqual([["a", "b", "c"], ["d"], []]);
      expect([grabbed(), document.activeElement]).toEqual([[], ctx.card("a")]);
    });

    it("Esc does not take the focus back from where the user moved it meanwhile", async () => {
      ctx.card("a").focus();
      key(ctx.card("a"), " ");
      key(ctx.card("a"), "ArrowRight");
      await settle();
      key(ctx.card("a"), "Escape");
      (document.getElementById("elsewhere") as HTMLElement).focus();
      await settle();
      expect(document.activeElement?.id).toBe("elsewhere");
    });

    it("Esc puts it at the end when the card after it has left its list", async () => {
      ctx.card("a").focus();
      key(ctx.card("a"), " ");
      key(ctx.card("a"), "ArrowRight");
      await settle();
      ctx.board.moveCard("b", "done", null);
      await settle();
      key(ctx.card("a"), "Escape");
      await settle();
      expect(boardOrder()).toEqual([["c", "a"], ["d"], ["b"]]);
    });

    it("Esc moves nothing when the list it was picked up in has left the Board", async () => {
      ctx.card("d").focus();
      key(ctx.card("d"), " ");
      key(ctx.card("d"), "ArrowRight");
      await settle();
      ctx.board.removeList("doing");
      await settle();
      key(ctx.card("d"), "Escape");
      await settle();
      expect(boardOrder()).toEqual([["a", "b", "c"], ["d"]]);
      expect(grabbed()).toEqual([]);
    });

    it("leaves no timer or frame refocusing after destroy()", async () => {
      ctx.card("a").focus();
      key(ctx.card("a"), " ");
      key(ctx.card("a"), "ArrowRight");
      await settle();
      key(ctx.card("a"), "Escape"); // its refocus waits for a timer, then a frame
      drag.destroy();
      await settle();
      expect(document.activeElement).toBe(document.body);
    });

    it.runIf(when === "timer")(
      "leaves no frame refocusing after a destroy() between its timer and its frame",
      async () => {
        ctx.card("a").focus();
        key(ctx.card("a"), " ");
        key(ctx.card("a"), "ArrowRight");
        await settle();
        // The engine's frames, held and run by the test: happy-dom runs one as an immediate, which
        // may come before the test's next timer (GOTCHAS).
        const frames = new Map<number, FrameRequestCallback>();
        vi.spyOn(window, "requestAnimationFrame").mockImplementation((frame) => {
          frames.set(frames.size + 1, frame);
          return frames.size;
        });
        vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => frames.delete(id));
        key(ctx.card("a"), "Escape");
        await new Promise((resolve) => setTimeout(resolve, 0)); // the refocus's timer, the redraw
        drag.destroy();
        for (const frame of frames.values()) frame(performance.now());
        expect(document.activeElement).toBe(document.body);
      },
    );

    // A "timer" renderer's own timer would count.
    it.skipIf(when === "timer")(
      "leaves no timer after a destroy() from a change listener during Esc",
      async () => {
        ctx.card("a").focus();
        key(ctx.card("a"), " ");
        key(ctx.card("a"), "ArrowRight");
        await settle();
        vi.useFakeTimers();
        ctx.board.on("change", () => drag.destroy());
        key(ctx.card("a"), "Escape");
        expect(vi.getTimerCount()).toBe(0);
        vi.useRealTimers();
      },
    );

    it("leaves no focus decision pending after destroy()", () => {
      ctx.card("a").focus();
      key(ctx.card("a"), " ");
      vi.useFakeTimers();
      (document.getElementById("elsewhere") as HTMLElement).focus();
      expect(vi.getTimerCount()).toBe(1);
      drag.destroy();
      expect(vi.getTimerCount()).toBe(0);
      vi.useRealTimers();
    });

    it("a click away (the focus on body) after a step drops it, and leaves the focus there", async () => {
      ctx.card("a").focus();
      key(ctx.card("a"), " ");
      key(ctx.card("a"), "ArrowDown");
      await settle();
      expect(document.activeElement).toBe(ctx.card("a"));
      ctx.card("a").blur();
      await settle();
      expect([grabbed(), document.activeElement]).toEqual([[], document.body]);
    });

    it("a step the Board refuses is not announced as a move", async () => {
      drag.destroy();
      let moves = 0;
      drag = createDrag(ctx.root, ctx.board, {
        moveElements: false,
        messages: { move: () => `move ${++moves}` },
      });
      ctx.card("d").focus();
      key(ctx.card("d"), " ");
      key(ctx.card("d"), "ArrowRight"); // to "done"
      await settle();
      vi.spyOn(ctx.board, "moveCard").mockImplementationOnce(() => {
        throw new Error("refused");
      });
      expect(() => key(ctx.card("d"), "ArrowLeft")).toThrow("refused");
      expect(moves).toBe(1);
    });

    it("leaves the focus on a control inside the picked-up card", () => {
      const button = ctx.card("a").appendChild(document.createElement("button"));
      ctx.card("a").focus();
      key(ctx.card("a"), " ");
      button.focus();
      key(button, "Enter");
      expect(document.activeElement).toBe(button);
    });

    it("the observer is disconnected on a drop and by destroy()", () => {
      const disconnect = vi.spyOn(MutationObserver.prototype, "disconnect");
      ctx.card("a").focus();
      key(ctx.card("a"), " ");
      key(ctx.card("a"), " ");
      expect(disconnect).toHaveBeenCalledTimes(1);
      ctx.card("a").focus();
      key(ctx.card("a"), " ");
      drag.destroy();
      expect(disconnect).toHaveBeenCalledTimes(2);
    });

    it("a Board change from outside that redraws the picked-up item keeps the pick-up and the focus", async () => {
      ctx.card("a").focus();
      key(ctx.card("a"), " ");
      // An app putting back a failed save's order: the renderer draws the item anew.
      ctx.board.moveCard("a", "done", null);
      await settle();
      expect([grabbed(), document.activeElement]).toEqual([["a"], ctx.card("a")]);
      key(ctx.card("a"), "ArrowLeft");
      await settle();
      // The same position in the list before: the first.
      expect(boardOrder()).toEqual([["b", "c"], ["a", "d"], []]);
      expect([grabbed(), document.activeElement]).toEqual([["a"], ctx.card("a")]);
    });

    it("an item the app removes from the Board ends its pick-up; added back, it takes no focus", async () => {
      ctx.card("a").focus();
      key(ctx.card("a"), " ");
      ctx.board.removeCard("a");
      await settle();
      ctx.board.addCard("done", { id: "a" }, null);
      await settle();
      expect(grabbed()).toEqual([]);
      expect(document.activeElement).not.toBe(ctx.card("a"));
    });

    it("the focus really leaving drops it; then a redraw neither marks nor focuses it", async () => {
      ctx.card("a").focus();
      key(ctx.card("a"), " ");
      (document.getElementById("elsewhere") as HTMLElement).focus();
      await settle();
      expect(grabbed()).toEqual([]);
      ctx.board.moveCard("d", "done", null); // a redraw after the drop
      await settle();
      expect(grabbed()).toEqual([]);
      expect(document.activeElement?.id).toBe("elsewhere");
    });
  },
);

describe("mount with moveElements: false, keyboard", () => {
  it("a step changes the Board, mount moves the element, and the pick-up and the focus stay", async () => {
    document.body.innerHTML = `<main id="root"></main>`;
    const root = document.getElementById("root") as HTMLElement;
    const board = new Board<Entity, Entity>();
    board.addList({ id: "todo" }, null);
    for (const id of ["a", "b", "c"]) board.addCard("todo", { id }, null);
    const element = (tag: string) => (item: Entity) => {
      const el = document.createElement(tag);
      el.textContent = item.id;
      return el;
    };
    const mounted = mount(
      root,
      board,
      { renderList: element("h2"), renderCard: element("article") },
      { moveElements: false },
    );
    const card = (id: string) => root.querySelector(`[data-lp-card="${id}"]`) as HTMLElement;
    card("a").focus();
    key(card("a"), " ");
    key(card("a"), "ArrowDown");
    expect(root.querySelector("[data-lp-card]")).toBe(card("a")); // the engine moved no element
    await new Promise((resolve) => setTimeout(resolve, 0));
    const order = [...root.querySelectorAll("[data-lp-card]")].map((el) => el.textContent);
    expect(order).toEqual(["b", "a", "c"]);
    expect(document.activeElement).toBe(card("a"));
    key(card("a"), "ArrowDown");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect([...board.cards("todo")].map((value) => value.id)).toEqual(["b", "c", "a"]);
    expect(card("a").hasAttribute("data-lp-grabbed")).toBe(true);
    mounted.destroy();
  });
});
