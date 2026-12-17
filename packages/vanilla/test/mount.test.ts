// @vitest-environment happy-dom
import { Board } from "@list-picker/core";
import fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Mount, mount } from "../src/index.ts";

type Entity = { id: string; title: string };

function pointer(target: Element, type: string, x: number, y: number) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, button: 0 }),
  );
}

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** A Board of two lists and three cards, and Renderers that record what they drew. */
function setup() {
  document.body.innerHTML = `<main id="root"><p>kept</p></main>`;
  const board = new Board<Entity, Entity>();
  board.addList({ id: "todo", title: "To do" }, null);
  board.addList({ id: "done", title: "Done" }, null);
  board.addCard("todo", { id: "a", title: "A" }, null);
  board.addCard("todo", { id: "b", title: "B" }, null);
  board.addCard("done", { id: "c", title: "C" }, null);
  const root = document.getElementById("root") as HTMLElement;
  const rendered = new Map<string, HTMLElement>();
  const renders = new Map<string, number>();
  const element = (tag: string) => (item: Entity) => {
    const el = document.createElement(tag);
    el.textContent = item.title;
    rendered.set(item.id, el);
    renders.set(item.id, (renders.get(item.id) ?? 0) + 1);
    return el;
  };
  return {
    root,
    board,
    rendered,
    renders,
    renderers: { renderList: element("h2"), renderCard: element("article") },
  };
}

describe("mount", () => {
  let ctx: ReturnType<typeof setup>;
  let mounted: Mount | undefined;
  beforeEach(() => {
    ctx = setup();
    mounted = undefined;
  });
  afterEach(() => {
    mounted?.destroy();
    vi.restoreAllMocks();
  });

  it("draws each list and card from the Renderers' own elements, in Board order", () => {
    mounted = mount(ctx.root, ctx.board, ctx.renderers);
    const lists = [...ctx.root.querySelectorAll("[data-lp-list]")];
    expect(lists.map((el) => el.getAttribute("data-lp-list"))).toEqual(["todo", "done"]);
    for (const list of lists) {
      const id = list.getAttribute("data-lp-list") as string;
      const [handle, cards] = [...list.children];
      expect(handle).toBe(ctx.rendered.get(id));
      expect(handle?.hasAttribute("data-lp-list-handle")).toBe(true);
      expect(cards?.getAttribute("data-lp-cards")).toBe(id);
      const cardIds = [...(cards?.children ?? [])].map((el) => el.getAttribute("data-lp-card"));
      expect(cardIds).toEqual([...ctx.board.cards(id)].map((card) => card.id));
      for (const el of cards?.children ?? []) {
        expect(el).toBe(ctx.rendered.get(el.getAttribute("data-lp-card") as string));
      }
    }
    expect(ctx.root.firstElementChild?.textContent).toBe("kept");
  });

  it("makes each card and list handle focusable, keeping a tabindex the Renderer set", () => {
    const { renderCard, renderList } = ctx.renderers;
    mounted = mount(ctx.root, ctx.board, {
      renderCard: (card) => {
        const el = renderCard(card);
        if (card.id === "b") el.tabIndex = -1;
        return el;
      },
      renderList: (list) => {
        const el = renderList(list);
        if (list.id === "done") el.tabIndex = -1;
        return el;
      },
    });
    const tabindex = (id: string) => ctx.rendered.get(id)?.getAttribute("tabindex");
    expect([tabindex("a"), tabindex("b"), tabindex("c")]).toEqual(["0", "-1", "0"]);
    expect([tabindex("todo"), tabindex("done")]).toEqual(["0", "-1"]);
  });

  it("makes the mounted cards draggable, with the options it was given", async () => {
    mounted = mount(ctx.root, ctx.board, ctx.renderers, { moveElements: false });
    const a = ctx.rendered.get("a") as HTMLElement;
    const b = ctx.rendered.get("b") as HTMLElement;
    // happy-dom has no layout: give the cards boxes, and say what is under the pointer.
    a.getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
    b.getBoundingClientRect = () => new DOMRect(10, 100, 200, 40);
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => b);
    pointer(a, "pointerdown", 50, 30);
    pointer(a, "pointermove", 70, 30);
    pointer(a, "pointermove", 60, 130);
    await frame();
    pointer(a, "pointerup", 60, 130);
    expect([...ctx.board.cards("todo")].map((card) => card.id)).toEqual(["b", "a"]);
    // moveElements: false reached the engine: the drop left the element where it was.
    expect(a.nextElementSibling).toBe(b);
  });

  it("marks each card with its own id, whatever the Renderer's element carried", () => {
    const { renderCard } = ctx.renderers;
    mounted = mount(ctx.root, ctx.board, {
      ...ctx.renderers,
      renderCard: (card) => {
        const el = renderCard(card);
        el.setAttribute("data-lp-card", "stale");
        return el;
      },
    });
    const ids = [...ctx.root.querySelectorAll("[data-lp-card]")].map((el) =>
      el.getAttribute("data-lp-card"),
    );
    expect(ids).toEqual(["a", "b", "c"]);
    expect(ctx.rendered.get("a")?.getAttribute("tabindex")).toBe("0");
  });

  it("throws for a missing root", () => {
    const missing = document.getElementById("nope") as HTMLElement;
    expect(() => mount(missing, ctx.board, ctx.renderers)).toThrow(/^list-picker: .*root/);
  });

  it("throws for a Renderer that returns no element, and leaves the document as it was", () => {
    const before = ctx.root.innerHTML;
    const renderCard = (card: Entity) =>
      (card.id === "c" ? "C" : ctx.renderers.renderCard(card)) as HTMLElement;
    expect(() => mount(ctx.root, ctx.board, { ...ctx.renderers, renderCard })).toThrow(
      /^list-picker: .*"c"/,
    );
    const renderList = () => null as unknown as HTMLElement;
    expect(() => mount(ctx.root, ctx.board, { ...ctx.renderers, renderList })).toThrow(
      /^list-picker: .*"todo"/,
    );
    expect(ctx.root.innerHTML).toBe(before);
    expect(document.querySelector("[data-lp-live]")).toBeNull(); // no announcer left behind
  });

  it("throws for an element given twice, or already in the document, and changes nothing", () => {
    const shared = document.createElement("article");
    expect(() =>
      mount(ctx.root, ctx.board, { ...ctx.renderers, renderCard: () => shared }),
    ).toThrow(/^list-picker: .*"b"/);
    // Marked when first returned (for card a), but never put in the document.
    expect(shared.isConnected).toBe(false);
    const before = ctx.root.innerHTML;
    const kept = ctx.root.firstElementChild as HTMLElement;
    const renderList = (list: Entity) =>
      list.id === "todo" ? kept : ctx.renderers.renderList(list);
    expect(() => mount(ctx.root, ctx.board, { ...ctx.renderers, renderList })).toThrow(
      /^list-picker: .*"todo"/,
    );
    expect(ctx.root.innerHTML).toBe(before);
  });

  it("leaves the root as before after destroy, and drags nothing", () => {
    const before = ctx.root.innerHTML;
    mount(ctx.root, ctx.board, ctx.renderers).destroy();
    expect(ctx.root.innerHTML).toBe(before);
    const a = ctx.rendered.get("a") as HTMLElement;
    ctx.root.append(a);
    pointer(a, "pointerdown", 50, 30);
    pointer(a, "pointermove", 70, 30);
    expect(document.querySelector("[data-lp-clone]")).toBeNull();
  });
});

describe("mount: following the Board", () => {
  let ctx: ReturnType<typeof setup>;
  let mounted: Mount;
  /** Lets the write, queued after a change, run. */
  const settle = () => new Promise((resolve) => setTimeout(resolve));
  /** The Board as the DOM shows it: list ids, each with its card ids. */
  const domBoard = () =>
    [...ctx.root.querySelectorAll("[data-lp-list]")].map((list) => [
      list.getAttribute("data-lp-list"),
      [...list.querySelectorAll("[data-lp-card]")].map((card) => card.getAttribute("data-lp-card")),
    ]);
  const board = () =>
    [...ctx.board.lists()].map((list) => [
      list.id,
      [...ctx.board.cards(list.id)].map((card) => card.id),
    ]);
  /** Counts the DOM writes that move elements while `act` runs and its write settles. */
  async function writesDuring(act: () => void) {
    const spies = (["after", "before", "append"] as const).map((name) =>
      vi.spyOn(Element.prototype, name),
    );
    act();
    await settle();
    const calls = spies.flatMap((spy) => spy.mock.calls);
    for (const spy of spies) spy.mockRestore();
    return calls.length;
  }
  beforeEach(() => {
    ctx = setup();
    mounted = mount(ctx.root, ctx.board, ctx.renderers);
  });
  afterEach(() => {
    mounted.destroy();
    vi.restoreAllMocks();
  });

  it("follows every Board operation, rendering each list and card once and keeping its element", async () => {
    const a = ctx.rendered.get("a");
    const todo = ctx.rendered.get("todo");
    ctx.board.addCard("todo", { id: "d", title: "D" }, "a");
    ctx.board.addList({ id: "doing", title: "Doing" }, "done");
    await settle();
    expect(domBoard()).toEqual(board());
    expect(ctx.rendered.get("d")?.getAttribute("tabindex")).toBe("0");
    ctx.board.moveCard("a", "done", null);
    ctx.board.moveCard("c", "doing", null);
    ctx.board.moveList("done", "todo");
    ctx.board.removeCard("b");
    ctx.board.swapCards("a", "d");
    await settle();
    expect(domBoard()).toEqual(board());
    ctx.board.removeList("doing");
    ctx.board.moveList("todo", "done");
    await settle();
    expect(domBoard()).toEqual(board());
    expect(ctx.rendered.get("a")).toBe(a);
    expect(ctx.root.contains(a ?? null)).toBe(true);
    expect(ctx.root.contains(todo ?? null)).toBe(true);
    expect([...ctx.renders.values()].every((count) => count === 1)).toBe(true);
    expect(ctx.root.querySelector("[data-lp-card='b']")).toBeNull();
    expect(ctx.root.firstElementChild?.textContent).toBe("kept");
  });

  it("keeps a picked-up card focused when it moves for a change made outside the engine", async () => {
    const b = ctx.rendered.get("b") as HTMLElement;
    b.focus();
    b.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
    ctx.board.moveCard("b", "done", null); // an app putting back a failed save's order
    await settle();
    expect(domBoard()).toEqual([
      ["todo", ["a"]],
      ["done", ["c", "b"]],
    ]);
    expect(document.activeElement).toBe(b);
    expect(b.hasAttribute("data-lp-grabbed")).toBe(true);
  });

  it("keeps the element of a card removed and added back with the same value", async () => {
    const b = ctx.rendered.get("b");
    const value = ctx.board.getCard("b") as Entity;
    ctx.board.removeCard("b");
    ctx.board.addCard("done", value, null);
    await settle();
    expect(domBoard()).toEqual(board());
    expect(ctx.root.querySelector("[data-lp-card='b']")).toBe(b);
    expect(ctx.renders.get("b")).toBe(1);
  });

  it("writes nothing after a drag and drop: the engine has already moved the card", async () => {
    const a = ctx.rendered.get("a") as HTMLElement;
    const b = ctx.rendered.get("b") as HTMLElement;
    a.getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
    b.getBoundingClientRect = () => new DOMRect(10, 100, 200, 40);
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => b);
    pointer(a, "pointerdown", 50, 30);
    pointer(a, "pointermove", 70, 30);
    pointer(a, "pointermove", 60, 130);
    await frame();
    // The engine puts the card in place with `replaceWith`; `mount` would move it with these.
    expect(await writesDuring(() => pointer(a, "pointerup", 60, 130))).toBe(0);
    expect(domBoard()).toEqual(board());
  });

  it("moves only the element out of place, for a list or a card moved to the end", async () => {
    for (const id of ["x", "y", "z"]) ctx.board.addCard("todo", { id, title: id }, null);
    ctx.board.addList({ id: "later", title: "Later" }, null);
    await settle();
    const count = await writesDuring(() => {
      ctx.board.moveCard("a", "todo", null);
      ctx.board.moveList("todo", null);
    });
    expect(count).toBe(2);
    expect(domBoard()).toEqual(board());
  });

  it("touches nothing after destroy, even for a change made just before it", async () => {
    ctx.board.addCard("todo", { id: "d", title: "D" }, null);
    mounted.destroy();
    await settle();
    expect(ctx.root.innerHTML).toBe("<p>kept</p>");
    ctx.board.addCard("todo", { id: "e", title: "E" }, null);
    await settle();
    expect(ctx.root.innerHTML).toBe("<p>kept</p>");
    expect(ctx.renders.has("e")).toBe(false);
  });

  it("throws a Renderer's error from the Board operation, writing and rendering nothing twice", async () => {
    let fail = true;
    const renderCard = ctx.renderers.renderCard;
    ctx.renderers.renderCard = (card) => {
      if (card.id === "bad" && fail) throw new Error("render failed");
      return renderCard(card);
    };
    mounted.destroy();
    mounted = mount(ctx.root, ctx.board, ctx.renderers);
    const before = ctx.root.innerHTML;
    // Queued by a good change in the same tick: the failure stops it too.
    ctx.board.addList({ id: "new", title: "New" }, null);
    expect(() => ctx.board.addCard("new", { id: "bad", title: "Bad" }, null)).toThrow(
      "render failed",
    );
    await settle();
    expect(ctx.root.innerHTML).toBe(before);
    // Each later change throws again and writes nothing, until the Renderer succeeds.
    expect(() => ctx.board.moveCard("a", "todo", null)).toThrow("render failed");
    await settle();
    expect(ctx.root.innerHTML).toBe(before);
    fail = false;
    ctx.board.addCard("new", { id: "good", title: "Good" }, null);
    await settle();
    expect(domBoard()).toEqual(board());
    expect(ctx.renders.get("new")).toBe(1);
    expect(ctx.renders.get("bad")).toBe(1);
  });

  it("a drop's change rethrows a pending Renderer error; the dropped card still lands", async () => {
    const renderCard = ctx.renderers.renderCard;
    ctx.renderers.renderCard = (card) => {
      if (card.id === "bad") throw new Error("render failed");
      return renderCard(card);
    };
    mounted.destroy();
    mounted = mount(ctx.root, ctx.board, ctx.renderers);
    expect(() => ctx.board.addCard("done", { id: "bad", title: "Bad" }, null)).toThrow();
    const a = ctx.rendered.get("a") as HTMLElement;
    const b = ctx.rendered.get("b") as HTMLElement;
    a.getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
    b.getBoundingClientRect = () => new DOMRect(10, 100, 200, 40);
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => b);
    pointer(a, "pointerdown", 50, 30);
    pointer(a, "pointermove", 70, 30);
    pointer(a, "pointermove", 60, 130);
    await frame();
    expect(() => pointer(a, "pointerup", 60, 130)).toThrow("render failed");
    expect([...ctx.board.cards("todo")].map((card) => card.id)).toEqual(["b", "a"]);
    expect(b.nextElementSibling).toBe(a);
  });

  it("matches the Board after any sequence of moves", async () => {
    let reached = 0;
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.tuple(fc.nat(9), fc.nat(9), fc.nat(9)), { minLength: 1, maxLength: 12 }),
        async (moves) => {
          mounted.destroy();
          ctx = setup();
          const lists = ["todo", "done", "l2", "l3"];
          for (const id of lists.slice(2)) ctx.board.addList({ id, title: id }, null);
          for (const id of "defghij") ctx.board.addCard("l2", { id, title: id }, null);
          mounted = mount(ctx.root, ctx.board, ctx.renderers);
          const ids = [...ctx.board.lists()].flatMap((list) => [...ctx.board.cards(list.id)]);
          for (const [what, to, before] of moves) {
            if (what === 0) {
              const others = lists.filter((id) => id !== lists[to % 4]);
              ctx.board.moveList(
                lists[to % 4] as string,
                before % 4 === 3 ? null : (others[before % 3] as string),
              );
            } else {
              const card = ids[what % ids.length]?.id as string;
              const list = lists[to % 4] as string;
              const inList = [...ctx.board.cards(list)].filter((c) => c.id !== card);
              ctx.board.moveCard(card, list, inList[before % (inList.length + 1)]?.id ?? null);
            }
          }
          await settle();
          if (moves.length > 3) reached++;
          expect(domBoard()).toEqual(board());
        },
      ),
      { numRuns: 200, interruptAfterTimeLimit: 25_000, markInterruptAsFailure: true },
    );
    expect(reached).toBeGreaterThan(70);
  }, 30_000);
});

describe("mount: during a drag", () => {
  let ctx: ReturnType<typeof setup>;
  let mounted: Mount;
  const settle = () => new Promise((resolve) => setTimeout(resolve));
  const domBoard = () =>
    [...ctx.root.querySelectorAll("[data-lp-list]")].map((list) => [
      list.getAttribute("data-lp-list"),
      [...list.querySelectorAll("[data-lp-card]")].map((card) => card.getAttribute("data-lp-card")),
    ]);
  const board = () =>
    [...ctx.board.lists()].map((list) => [
      list.id,
      [...ctx.board.cards(list.id)].map((card) => card.id),
    ]);
  const leftovers = () => ctx.root.querySelector("[data-lp-clone], [data-lp-placeholder]");
  beforeEach(() => {
    ctx = setup();
    mounted = mount(ctx.root, ctx.board, ctx.renderers);
  });
  afterEach(() => {
    mounted.destroy();
    vi.restoreAllMocks();
  });

  /**
   * Starts dragging card a over card `over` (b by default: after it, the end of its list; above
   * its middle at `y` 110); returns the release.
   */
  async function dragA(over = "b", y = 130) {
    const a = ctx.rendered.get("a") as HTMLElement;
    const target = ctx.rendered.get(over) as HTMLElement;
    a.getBoundingClientRect = () => new DOMRect(10, 20, 200, 40);
    target.getBoundingClientRect = () => new DOMRect(10, 100, 200, 40);
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => target);
    pointer(a, "pointerdown", 50, 30);
    pointer(a, "pointermove", 70, 30);
    pointer(a, "pointermove", 60, y);
    await frame();
    return () => pointer(a, "pointerup", 60, y);
  }

  it("writes nothing while a drag is active, then matches the Board once it drops", async () => {
    const release = await dragA();
    const during = ctx.root.innerHTML;
    ctx.board.moveCard("b", "done", null);
    ctx.board.addCard("todo", { id: "d", title: "D" }, null);
    ctx.board.removeCard("c");
    ctx.board.moveList("done", "todo");
    await settle();
    expect(ctx.root.innerHTML).toBe(during);
    release();
    await settle();
    expect([...ctx.board.cards("todo")].map((card) => card.id)).toEqual(["d", "a"]);
    expect(domBoard()).toEqual(board());
  });

  it("writes the changes made during a drag when it ends with nothing dropped (Esc)", async () => {
    await dragA();
    ctx.board.addCard("todo", { id: "d", title: "D" }, null);
    ctx.board.removeCard("c");
    await settle();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await settle();
    expect(domBoard()).toEqual(board());
  });

  it("cancels a list's drag when the list leaves the Board", async () => {
    const header = ctx.rendered.get("todo") as HTMLElement;
    pointer(header, "pointerdown", 50, 10);
    pointer(header, "pointermove", 70, 10);
    expect(ctx.root.querySelector("[data-lp-clone]")).not.toBeNull();
    ctx.board.removeList("todo");
    expect(leftovers()).toBeNull();
    expect(() => pointer(header, "pointerup", 70, 10)).not.toThrow();
    await settle();
    expect(domBoard()).toEqual(board());
  });

  it("still follows the Board when the cancel message of an abandoned drag throws", async () => {
    mounted.destroy();
    const cancel = () => {
      throw new Error("boom");
    };
    mounted = mount(ctx.root, ctx.board, ctx.renderers, { messages: { cancel } });
    await dragA("c");
    expect(() => ctx.board.removeList("done")).toThrow("boom");
    await settle();
    expect(domBoard()).toEqual(board());
  });

  it("cancels the drag when its card leaves the Board, and the release then does nothing", async () => {
    const release = await dragA();
    ctx.board.removeCard("a");
    await settle();
    expect(leftovers()).toBeNull();
    expect(domBoard()).toEqual(board());
    const before = ctx.root.innerHTML;
    expect(release).not.toThrow();
    await settle();
    expect(ctx.root.innerHTML).toBe(before);
  });

  it("cancels the drag when the list it would drop into leaves the Board", async () => {
    const release = await dragA("c");
    ctx.board.removeList("done");
    await settle();
    expect(leftovers()).toBeNull();
    expect(release).not.toThrow();
    await settle();
    expect(domBoard()).toEqual(board());
  });

  it("keeps the Placeholder out of a list the Board removed during the drag", async () => {
    const release = await dragA();
    ctx.board.removeList("done");
    const c = ctx.rendered.get("c") as HTMLElement;
    c.getBoundingClientRect = () => new DOMRect(300, 20, 200, 40);
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => c);
    pointer(ctx.rendered.get("a") as HTMLElement, "pointermove", 320, 30);
    await frame();
    expect(c.parentElement?.querySelector("[data-lp-placeholder]")).toBeNull();
    expect(release).not.toThrow();
    await settle();
    expect(domBoard()).toEqual(board());
  });

  it("starts no drag for a card removed between the press and the move", async () => {
    const a = ctx.rendered.get("a") as HTMLElement;
    pointer(a, "pointerdown", 50, 30);
    ctx.board.removeCard("a");
    await settle();
    // The removed card lost the capture: the events now reach `root` from what is under the pointer.
    pointer(ctx.root, "pointermove", 70, 60);
    await frame();
    expect(() => pointer(ctx.root, "pointerup", 70, 60)).not.toThrow();
    expect(leftovers()).toBeNull();
    expect(domBoard()).toEqual(board());
  });

  it("drops before the next card the Board still holds there, past one it no longer does", async () => {
    ctx.board.addCard("todo", { id: "d", title: "D" }, null);
    await settle();
    const release = await dragA("b", 110);
    ctx.board.moveCard("b", "done", null);
    expect(release).not.toThrow();
    await settle();
    expect([...ctx.board.cards("todo")].map((card) => card.id)).toEqual(["a", "d"]);
    expect(domBoard()).toEqual(board());
  });

  it("with moveElements: false, a drop changes the Board and mount moves the card", async () => {
    mounted.destroy();
    mounted = mount(ctx.root, ctx.board, ctx.renderers, { moveElements: false });
    const release = await dragA();
    release();
    expect([...ctx.board.cards("todo")].map((card) => card.id)).toEqual(["b", "a"]);
    await settle();
    expect(domBoard()).toEqual(board());
  });
});
