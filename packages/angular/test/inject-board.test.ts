import { Injector, runInInjectionContext } from "@angular/core";
import { injectBoard } from "@list-picker/angular";
import { Board } from "@list-picker/core";
import { describe, expect, it, vi } from "vitest";

type Entity = { id: string; title: string };

function makeBoard() {
  const board = new Board<Entity, Entity>();
  board.addList({ id: "todo", title: "To do" }, null);
  board.addCard("todo", { id: "a", title: "A" }, null);
  return board;
}

describe("injectBoard", () => {
  it("holds the Board's Snapshot, the new one after each change, and not another Board's", () => {
    const board = makeBoard();
    const other = makeBoard();
    const injector = Injector.create({ providers: [] });
    const snapshot = runInInjectionContext(injector, () => injectBoard(board));
    expect(snapshot()).toBe(board.snapshot());
    const first = snapshot();
    other.addCard("todo", { id: "b", title: "B" }, null);
    expect(snapshot()).toBe(first);
    board.addCard("todo", { id: "b", title: "B" }, null);
    expect(snapshot()).not.toBe(first);
    expect(snapshot()).toBe(board.snapshot());
    expect(snapshot().lists[0]?.cards.map((card) => card.title)).toEqual(["A", "B"]);
  });

  it("unsubscribes when its injector is destroyed", () => {
    const board = makeBoard();
    const subscribed: (() => void)[] = [];
    const on = board.on.bind(board);
    vi.spyOn(board, "on").mockImplementation((event, listener) => {
      const off = vi.fn(on(event, listener));
      subscribed.push(off);
      return off;
    });
    const injector = Injector.create({ providers: [] });
    const snapshot = runInInjectionContext(injector, () => injectBoard(board));
    const before = snapshot();
    expect(subscribed.length).toBeGreaterThan(0);
    injector.destroy();
    for (const off of subscribed) expect(off).toHaveBeenCalled();
    board.addCard("todo", { id: "b", title: "B" }, null);
    expect(snapshot()).toBe(before);
  });
});
