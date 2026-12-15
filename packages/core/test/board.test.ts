import { describe, expect, it } from "vitest";
import { Board, type MoveEvent } from "../src/index.ts";

type List = { id: string; title?: string };
type Card = { id: string; text?: string };

const listIds = (board: Board<List, Card>) => [...board.lists()].map((list) => list.id);
const cardIds = (board: Board<List, Card>, listId: string) =>
  [...board.cards(listId)].map((card) => card.id);
/** Every list with its cards' ids, in order. */
const layout = (board: Board<List, Card>) => listIds(board).map((id) => [id, cardIds(board, id)]);

/** Two lists: `todo` with c1 and c2, `done` with c3. */
const sample = () => {
  const board = new Board<List, Card>();
  board.addList({ id: "todo" }, null);
  board.addList({ id: "done" }, null);
  board.addCard("todo", { id: "c1" }, null);
  board.addCard("todo", { id: "c2" }, null);
  board.addCard("done", { id: "c3" }, null);
  return board;
};

describe("Board", () => {
  it("has no lists when just created", () => {
    expect(listIds(new Board<List, Card>())).toEqual([]);
  });

  it("keeps lists and cards in order when they are added at the end or before another", () => {
    const board = new Board<List, Card>();
    board.addList({ id: "todo" }, null);
    board.addList({ id: "done" }, null);
    board.addList({ id: "doing" }, "done");
    board.addCard("todo", { id: "c1" }, null);
    board.addCard("todo", { id: "c3" }, null);
    board.addCard("todo", { id: "c2" }, "c3");
    board.addCard("done", { id: "c4" }, null);
    expect(layout(board)).toEqual([
      ["todo", ["c1", "c2", "c3"]],
      ["doing", []],
      ["done", ["c4"]],
    ]);
  });

  it("finds a list, a card and the card's list when the ids are known", () => {
    const board = new Board<List, Card>();
    board.addList({ id: "todo", title: "To do" }, null);
    board.addList({ id: "done" }, null);
    board.addCard("todo", { id: "c1", text: "write tests" }, null);
    board.addCard("done", { id: "c2" }, null);
    expect(board.getList("todo")).toEqual({ id: "todo", title: "To do" });
    expect(board.getCard("c1")).toEqual({ id: "c1", text: "write tests" });
    expect(board.listOf("c1")?.id).toBe("todo");
    expect(board.listOf("c2")?.id).toBe("done");
  });

  it("gives undefined when the ids are unknown", () => {
    const board = sample();
    expect(board.getList("nope")).toBeUndefined();
    expect(board.getCard("nope")).toBeUndefined();
    expect(board.listOf("nope")).toBeUndefined();
  });

  it("takes a card whose id a list has, and a list whose id a card has", () => {
    const board = sample();
    board.addCard("todo", { id: "done" }, null);
    board.addList({ id: "c1" }, null);
    expect(board.getCard("done")).toEqual({ id: "done" });
    expect(board.getList("c1")).toEqual({ id: "c1" });
    expect(layout(board)).toEqual([
      ["todo", ["c1", "c2", "done"]],
      ["done", ["c3"]],
      ["c1", []],
    ]);
  });

  it("throws before any iteration when the cards of an unknown list are asked for", () => {
    expect(() => sample().cards("nope")).toThrow('list-picker: unknown list "nope"');
  });

  it.each([
    [
      "a card id is already in another list",
      (b: Board<List, Card>) => b.addCard("todo", { id: "c3" }, null),
      'list-picker: duplicate id "c3"',
    ],
    [
      "a card id is already in the same list",
      (b: Board<List, Card>) => b.addCard("todo", { id: "c1" }, null),
      'list-picker: duplicate id "c1"',
    ],
    [
      "a list id is already there",
      (b: Board<List, Card>) => b.addList({ id: "done" }, null),
      'list-picker: duplicate id "done"',
    ],
    [
      "the card's list is unknown",
      (b: Board<List, Card>) => b.addCard("nope", { id: "c1" }, null),
      'list-picker: unknown list "nope"',
    ],
    [
      "the before card is unknown",
      (b: Board<List, Card>) => b.addCard("todo", { id: "c9" }, "nope"),
      'list-picker: unknown id "nope"',
    ],
    [
      "the before card is in another list",
      (b: Board<List, Card>) => b.addCard("todo", { id: "c9" }, "c3"),
      'list-picker: unknown id "c3"',
    ],
    [
      "the before list is unknown",
      (b: Board<List, Card>) => b.addList({ id: "x" }, "nope"),
      'list-picker: unknown id "nope"',
    ],
  ])("throws and changes nothing when %s", (_case, act, message) => {
    const board = sample();
    const before = layout(board);
    expect(() => act(board)).toThrow(message);
    expect(layout(board)).toEqual(before);
    expect(board.listOf("c9")).toBeUndefined();
  });
});

describe("Board removal", () => {
  it("forgets a card when it is removed, and takes its id again", () => {
    const board = sample();
    expect(board.removeCard("c1")).toEqual({ id: "c1" });
    expect(cardIds(board, "todo")).toEqual(["c2"]);
    expect(board.getCard("c1")).toBeUndefined();
    expect(board.listOf("c1")).toBeUndefined();
    board.addCard("done", { id: "c1" }, null);
    expect(cardIds(board, "done")).toEqual(["c3", "c1"]);
  });

  it("removes a list's cards and takes their ids again when the list is removed", () => {
    const board = sample();
    expect(board.removeList("todo")).toEqual({ id: "todo" });
    expect(listIds(board)).toEqual(["done"]);
    expect(board.getList("todo")).toBeUndefined();
    for (const id of ["c1", "c2"]) {
      expect(board.getCard(id)).toBeUndefined();
      expect(board.listOf(id)).toBeUndefined();
    }
    board.addCard("done", { id: "c1" }, null);
    board.addList({ id: "todo" }, null);
    expect(layout(board)).toEqual([
      ["done", ["c3", "c1"]],
      ["todo", []],
    ]);
  });

  it.each([
    ["card", (b: Board<List, Card>) => b.removeCard("nope")],
    ["list", (b: Board<List, Card>) => b.removeList("nope")],
  ])("throws and changes nothing when the %s is unknown", (_kind, act) => {
    const board = sample();
    expect(() => act(board)).toThrow('list-picker: unknown id "nope"');
    expect(layout(board)).toEqual([
      ["todo", ["c1", "c2"]],
      ["done", ["c3"]],
    ]);
  });
});

describe("Board.moveCard", () => {
  /** Lists todo (a b c d), doing (empty) and done (x). */
  const sample = () => {
    const board = new Board<List, Card>();
    for (const id of ["todo", "doing", "done"]) board.addList({ id }, null);
    for (const id of ["a", "b", "c", "d"]) board.addCard("todo", { id }, null);
    board.addCard("done", { id: "x" }, null);
    return board;
  };
  const all = (board: Board<List, Card>) =>
    listIds(board).map((id) => `${id}:${cardIds(board, id).join("")}`);

  it.each([
    ["up", "c", "a", "todo:cabd"],
    ["down", "a", "d", "todo:bcad"],
    ["to the end", "b", null, "todo:acdb"],
    ["before its previous card", "c", "b", "todo:acbd"],
  ])(
    "moves a card and returns true when it moves %s within its list",
    (_how, id, before, order) => {
      const board = sample();
      expect(board.moveCard(id, "todo", before)).toBe(true);
      expect(all(board)).toEqual([order, "doing:", "done:x"]);
    },
  );

  it("moves a card to another list when it moves before a card there, to its end or into an empty one", () => {
    const board = sample();
    expect(board.moveCard("b", "done", "x")).toBe(true);
    expect(board.moveCard("c", "doing", null)).toBe(true);
    expect(board.moveCard("d", "done", null)).toBe(true);
    expect(all(board)).toEqual(["todo:a", "doing:c", "done:bxd"]);
    expect(board.listOf("b")?.id).toBe("done");
    expect(board.listOf("c")?.id).toBe("doing");
    expect(board.listOf("d")?.id).toBe("done");
  });

  it.each([
    ["before its own next card", "b", "c"],
    ["before itself", "b", "b"],
    ["to the end when already last", "d", null],
  ])("returns false and changes nothing when the card moves %s", (_how, id, before) => {
    const board = sample();
    expect(board.moveCard(id, "todo", before)).toBe(false);
    expect(all(board)).toEqual(["todo:abcd", "doing:", "done:x"]);
  });

  it.each([
    [
      "the card is unknown, before the list is checked",
      (b: Board<List, Card>) => b.moveCard("nope", "nope", null),
      'list-picker: unknown id "nope"',
    ],
    [
      "the list is unknown",
      (b: Board<List, Card>) => b.moveCard("a", "nope", null),
      'list-picker: unknown list "nope"',
    ],
    [
      "the before card is unknown",
      (b: Board<List, Card>) => b.moveCard("a", "todo", "nope"),
      'list-picker: unknown id "nope"',
    ],
    [
      "the before card is in another list",
      (b: Board<List, Card>) => b.moveCard("a", "todo", "x"),
      'list-picker: card "x" is not in list "todo"',
    ],
    [
      "the before card is the card itself, in another list",
      (b: Board<List, Card>) => b.moveCard("a", "done", "a"),
      'list-picker: card "a" is not in list "done"',
    ],
  ])("throws and changes nothing when %s", (_case, act, message) => {
    const board = sample();
    expect(() => act(board)).toThrow(message);
    expect(all(board)).toEqual(["todo:abcd", "doing:", "done:x"]);
    expect(board.listOf("a")?.id).toBe("todo");
  });
});

describe("Board.moveList", () => {
  /** Lists a, b (with card x), c and d. */
  const sample = () => {
    const board = new Board<List, Card>();
    for (const id of ["a", "b", "c", "d"]) board.addList({ id }, null);
    board.addCard("b", { id: "x" }, null);
    return board;
  };

  it.each([
    ["before the first", "c", "a", "cabd"],
    ["before a later list", "a", "d", "bcad"],
    ["to the end", "b", null, "acdb"],
    ["before its previous list", "c", "b", "acbd"],
  ])("moves a list with its cards and returns true when it moves %s", (_how, id, before, order) => {
    const board = sample();
    expect(board.moveList(id, before)).toBe(true);
    expect(listIds(board).join("")).toBe(order);
    expect(cardIds(board, "b")).toEqual(["x"]);
    expect(board.listOf("x")?.id).toBe("b");
  });

  it.each([
    ["before itself", "b", "b"],
    ["before its own next list", "b", "c"],
    ["to the end when already last", "d", null],
  ])("returns false and changes nothing when the list moves %s", (_how, id, before) => {
    const board = sample();
    expect(board.moveList(id, before)).toBe(false);
    expect(listIds(board).join("")).toBe("abcd");
  });

  it.each([
    ["the list is unknown, before the before list is checked", "nope", "gone", "nope"],
    ["the before list is unknown", "a", "gone", "gone"],
  ])("throws and changes nothing when %s", (_case, id, before, unknown) => {
    const board = sample();
    expect(() => board.moveList(id, before)).toThrow(`list-picker: unknown id "${unknown}"`);
    expect(listIds(board).join("")).toBe("abcd");
  });
});

describe("Board events", () => {
  /** Lists todo (a b c) and done, with a listener on each event. */
  const sample = () => {
    const board = new Board<List, Card>();
    for (const id of ["todo", "done"]) board.addList({ id }, null);
    for (const id of ["a", "b", "c"]) board.addCard("todo", { id }, null);
    const moves: MoveEvent[] = [];
    let changes = 0;
    board.on("move", (event) => moves.push(event));
    board.on("change", () => changes++);
    return { board, moves, changes: () => changes };
  };

  it("emits one move with the new neighbours, then one change, when a card moves", () => {
    const { board, moves, changes } = sample();
    const order: string[] = [];
    board.on("move", () => order.push("move"));
    board.on("change", () => order.push("change"));
    board.moveCard("c", "todo", "a");
    board.moveCard("a", "done", null);
    board.moveCard("b", "done", null);
    expect(moves).toEqual([
      { kind: "card", id: "c", fromListId: "todo", toListId: "todo", prevId: null, nextId: "a" },
      { kind: "card", id: "a", fromListId: "todo", toListId: "done", prevId: null, nextId: null },
      { kind: "card", id: "b", fromListId: "todo", toListId: "done", prevId: "a", nextId: null },
    ]);
    expect(changes()).toBe(3);
    expect(order).toEqual(["move", "change", "move", "change", "move", "change"]);
  });

  it("names both neighbours when a card lands between two cards", () => {
    const { board, moves } = sample();
    board.moveCard("a", "todo", "c");
    expect(moves).toEqual([
      { kind: "card", id: "a", fromListId: "todo", toListId: "todo", prevId: "b", nextId: "c" },
    ]);
  });

  it("emits one move and one change when a list moves", () => {
    const { board, moves, changes } = sample();
    board.moveList("done", "todo");
    expect(moves).toEqual([
      { kind: "list", id: "done", fromListId: null, toListId: null, prevId: null, nextId: "todo" },
    ]);
    expect(changes()).toBe(1);
  });

  it("emits nothing when a move goes to the same place or a call throws", () => {
    const { board, moves, changes } = sample();
    board.moveCard("a", "todo", "b");
    board.moveList("done", null);
    expect(() => board.moveCard("nope", "todo", null)).toThrow();
    expect(() => board.moveList("nope", null)).toThrow();
    expect(() => board.addCard("todo", { id: "a" }, null)).toThrow();
    expect(() => board.addList({ id: "todo" }, null)).toThrow();
    expect(() => board.removeCard("nope")).toThrow();
    expect(() => board.removeList("nope")).toThrow();
    expect(moves).toEqual([]);
    expect(changes()).toBe(0);
  });

  it("emits one change and no move when a list or card is added or removed", () => {
    const { board, moves, changes } = sample();
    board.addList({ id: "later" }, null);
    board.addCard("later", { id: "d" }, null);
    board.removeCard("d");
    board.removeList("later");
    expect(changes()).toBe(4);
    expect(moves).toEqual([]);
  });

  it("stops calling a listener when it is unsubscribed", () => {
    const { board } = sample();
    const seen: string[] = [];
    const off = board.on("change", () => seen.push("change"));
    const offMove = board.on("move", () => seen.push("move"));
    off();
    offMove();
    board.addList({ id: "x" }, null);
    board.moveList("x", "todo");
    expect(seen).toEqual([]);
  });

  it("keeps the move and still emits change when a move listener throws", () => {
    const { board, changes } = sample();
    board.on("move", () => {
      throw new Error("listener failed");
    });
    expect(() => board.moveCard("a", "done", null)).toThrow("listener failed");
    expect(board.listOf("a")?.id).toBe("done");
    expect(changes()).toBe(1);
  });

  it("keeps an add or a remove when a change listener throws", () => {
    const { board } = sample();
    board.on("change", () => {
      throw new Error("listener failed");
    });
    expect(() => board.addCard("todo", { id: "d" }, null)).toThrow("listener failed");
    expect(board.listOf("d")?.id).toBe("todo");
    expect(() => board.removeList("todo")).toThrow("listener failed");
    expect(board.listOf("a")).toBeUndefined();
    expect(board.getList("todo")).toBeUndefined();
  });

  it("rethrows the move listener's error when a change listener throws too", () => {
    const { board } = sample();
    board.on("move", () => {
      throw new Error("move listener failed");
    });
    board.on("change", () => {
      throw new Error("change listener failed");
    });
    expect(() => board.moveCard("a", "done", null)).toThrow("move listener failed");
  });
});

describe("Board.snapshot", () => {
  /** Lists todo ("To do": a b) and done. */
  const sample = () => {
    const board = new Board<List, Card>();
    board.addList({ id: "todo", title: "To do" }, null);
    board.addList({ id: "done" }, null);
    board.addCard("todo", { id: "a" }, null);
    board.addCard("todo", { id: "b" }, null);
    return board;
  };

  it("reads the Board in order with the user's own values when it is taken", () => {
    const board = sample();
    expect(board.snapshot()).toEqual({
      lists: [
        { list: { id: "todo", title: "To do" }, cards: [{ id: "a" }, { id: "b" }] },
        { list: { id: "done" }, cards: [] },
      ],
    });
    expect(board.snapshot().lists[0]?.list).toBe(board.getList("todo"));
    expect(board.snapshot().lists[0]?.cards[0]).toBe(board.getCard("a"));
  });

  it("is frozen at every level the library creates when it is taken", () => {
    const snapshot = sample().snapshot();
    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(snapshot.lists)).toBe(true);
    expect(Object.isFrozen(snapshot.lists[0])).toBe(true);
    expect(Object.isFrozen(snapshot.lists[0]?.cards)).toBe(true);
    expect(() => (snapshot.lists as unknown[]).push(1)).toThrow(TypeError);
  });

  it("is the same object until the Board changes, then a new one when it does", () => {
    const board = sample();
    const first = board.snapshot();
    expect(board.snapshot()).toBe(first);
    board.moveCard("a", "todo", "a");
    expect(board.snapshot()).toBe(first);
    board.moveCard("a", "done", null);
    const second = board.snapshot();
    expect(second).not.toBe(first);
    expect(second.lists[1]?.cards).toEqual([{ id: "a" }]);
    expect(first.lists[1]?.cards).toEqual([]);
  });

  it("stays the same object when a call throws", () => {
    const board = sample();
    const first = board.snapshot();
    expect(() => board.addCard("todo", { id: "a" }, null)).toThrow();
    expect(() => board.moveList("nope", null)).toThrow();
    expect(board.snapshot()).toBe(first);
  });

  it("is already fresh inside a move listener when a card moves", () => {
    const board = sample();
    board.snapshot();
    let seen: string[] = [];
    board.on("move", () => {
      seen = (board.snapshot().lists[1]?.cards ?? []).map((card) => card.id);
    });
    board.moveCard("b", "done", null);
    expect(seen).toEqual(["b"]);
  });

  it("gives the move and change listeners of one move the same object when they read it", () => {
    const board = sample();
    const seen: unknown[] = [];
    board.on("move", () => seen.push(board.snapshot()));
    board.on("change", () => seen.push(board.snapshot()));
    board.moveCard("b", "done", null);
    expect(seen).toHaveLength(2);
    expect(seen[0]).toBe(seen[1]);
  });

  it("is fresh inside a change listener when a list is added or removed", () => {
    const board = sample();
    board.snapshot();
    const seen: number[] = [];
    board.on("change", () => seen.push(board.snapshot().lists.length));
    board.addList({ id: "later" }, null);
    board.removeList("later");
    expect(seen).toEqual([3, 2]);
  });
});

describe("Board updates", () => {
  /** Lists todo ("To do": c1 "one", c2 "two") and done ("Done": c3 "three"). */
  const sample = () => {
    const board = new Board<List, Card>();
    board.addList({ id: "todo", title: "To do" }, null);
    board.addList({ id: "done", title: "Done" }, null);
    board.addCard("todo", { id: "c1", text: "one" }, null);
    board.addCard("todo", { id: "c2", text: "two" }, null);
    board.addCard("done", { id: "c3", text: "three" }, null);
    return board;
  };

  it("replaces a card in place with one change and no move when a card is updated", () => {
    const board = sample();
    const events: string[] = [];
    board.on("move", () => events.push("move"));
    board.on("change", () => events.push(`change ${board.snapshot().lists[0]?.cards[0]?.text}`));
    const before = board.snapshot();
    const card = { id: "c1", text: "edited" };
    expect(board.updateCard(card)).toEqual({ id: "c1", text: "one" });
    expect(board.getCard("c1")).toBe(card);
    expect(board.listOf("c1")?.id).toBe("todo");
    expect([...board.cards("todo")]).toEqual([card, { id: "c2", text: "two" }]);
    expect(board.snapshot()).not.toBe(before);
    expect(board.snapshot().lists[0]?.cards[0]).toBe(card);
    expect(events).toEqual(["change edited"]);
    const other = { id: "c3", text: "edited too" };
    board.updateCard(other);
    expect(board.listOf("c3")?.id).toBe("done");
    expect([...board.cards("done")]).toEqual([other]);
    expect(cardIds(board, "todo")).toEqual(["c1", "c2"]);
  });

  it("replaces a list in place, its cards kept, with one change when a list is updated", () => {
    const board = sample();
    const events: string[] = [];
    board.on("move", () => events.push("move"));
    board.on("change", () => events.push(`change ${board.snapshot().lists[0]?.list.title}`));
    const before = board.snapshot();
    const list = { id: "todo", title: "Doing now" };
    expect(board.updateList(list)).toEqual({ id: "todo", title: "To do" });
    expect(board.getList("todo")).toBe(list);
    expect(board.listOf("c2")).toBe(list);
    expect([...board.lists()]).toEqual([list, { id: "done", title: "Done" }]);
    expect(board.listOf("c3")?.id).toBe("done");
    expect(cardIds(board, "todo")).toEqual(["c1", "c2"]);
    expect(board.snapshot()).not.toBe(before);
    expect(board.snapshot().lists[0]?.list).toBe(list);
    expect(events).toEqual(["change Doing now"]);
  });

  it("throws and changes nothing when the id is unknown at its level", () => {
    const board = sample();
    const events: string[] = [];
    board.on("change", () => events.push("change"));
    const before = board.snapshot();
    expect(() => board.updateCard({ id: "nope" })).toThrow('list-picker: unknown id "nope"');
    expect(() => board.updateList({ id: "nope" })).toThrow('list-picker: unknown id "nope"');
    expect(() => board.updateCard({ id: "todo" })).toThrow('list-picker: unknown id "todo"');
    expect(() => board.updateList({ id: "c1" })).toThrow('list-picker: unknown id "c1"');
    expect(board.snapshot()).toBe(before);
    expect(events).toEqual([]);
  });
});

describe("Board.neighbours", () => {
  it("gives a card's previous and next card, null at either end, when the card is known", () => {
    const board = new Board<List, Card>();
    board.addList({ id: "todo" }, null);
    for (const id of ["a", "b", "c"]) board.addCard("todo", { id }, null);
    expect(board.neighbours("b")).toEqual({ prev: { id: "a" }, next: { id: "c" } });
    expect(board.neighbours("a")).toEqual({ prev: null, next: { id: "b" } });
    expect(board.neighbours("c")).toEqual({ prev: { id: "b" }, next: null });
    board.moveCard("a", "todo", null);
    expect(board.neighbours("a")).toEqual({ prev: { id: "c" }, next: null });
    // The values themselves, as stored: an update shows.
    const c = { id: "c", text: "C" };
    board.updateCard(c);
    expect(board.neighbours("a").prev).toBe(c);
  });

  it("throws when the card is unknown, a list's id included", () => {
    const board = new Board<List, Card>();
    board.addList({ id: "todo" }, null);
    expect(() => board.neighbours("nope")).toThrow('list-picker: unknown id "nope"');
    expect(() => board.neighbours("todo")).toThrow('list-picker: unknown id "todo"');
  });
});

describe("Board.swapCards", () => {
  /** Lists todo (a b c d) and done (x), with listeners on both events. */
  const sample = () => {
    const board = new Board<List, Card>();
    board.addList({ id: "todo" }, null);
    board.addList({ id: "done" }, null);
    for (const id of ["a", "b", "c", "d"]) board.addCard("todo", { id }, null);
    board.addCard("done", { id: "x" }, null);
    const moves: MoveEvent[] = [];
    let changes = 0;
    board.on("move", (event) => moves.push(event));
    board.on("change", () => changes++);
    return { board, moves, changes: () => changes };
  };
  /** Replays move events as a consumer would: each card before its new next (or last). */
  const replay = (into: Board<List, Card>, moves: MoveEvent[]) => {
    for (const e of moves) into.moveCard(e.id, e.toListId as string, e.nextId);
  };
  const copy = (from: Board<List, Card>) => {
    const board = new Board<List, Card>();
    for (const list of from.lists()) {
      board.addList(list, null);
      for (const card of from.cards(list.id)) board.addCard(list.id, card, null);
    }
    return board;
  };

  it.each([
    ["apart in one list", "a", "c", "cbad", "x"],
    ["side by side", "a", "b", "bacd", "x"],
    ["side by side, the later one first", "c", "b", "acbd", "x"],
    ["across lists", "b", "x", "axcd", "b"],
    ["at both ends of a list", "d", "a", "dbca", "x"],
  ])(
    "swaps the cards with one change, replayable from its moves, when they are %s",
    (_how, first, second, todo, done) => {
      const { board, moves, changes } = sample();
      const before = copy(board);
      expect(board.swapCards(first, second)).toBe(true);
      expect([cardIds(board, "todo").join(""), cardIds(board, "done").join("")]).toEqual([
        todo,
        done,
      ]);
      expect(board.listOf(first)?.id).toBe(
        cardIds(board, "todo").includes(first) ? "todo" : "done",
      );
      expect(changes()).toBe(1);
      replay(before, moves);
      expect([cardIds(before, "todo").join(""), cardIds(before, "done").join("")]).toEqual([
        todo,
        done,
      ]);
    },
  );

  it("names each moved card's lists and final neighbours when cards swap", () => {
    const apart = sample();
    const order: string[] = [];
    apart.board.on("move", (e) => order.push(`move ${e.id}`));
    apart.board.on("change", () => order.push("change"));
    apart.board.swapCards("b", "x");
    expect(apart.moves).toEqual([
      { kind: "card", id: "b", fromListId: "todo", toListId: "done", prevId: null, nextId: null },
      { kind: "card", id: "x", fromListId: "done", toListId: "todo", prevId: "a", nextId: "c" },
    ]);
    expect(order).toEqual(["move b", "move x", "change"]);
    const adjacent = sample();
    adjacent.board.swapCards("a", "b");
    expect(adjacent.moves).toEqual([
      { kind: "card", id: "b", fromListId: "todo", toListId: "todo", prevId: null, nextId: "a" },
    ]);
  });

  it("is fresh in the Snapshot and keeps the swap when a move listener throws", () => {
    const { board, changes } = sample();
    board.snapshot();
    board.on("move", () => {
      throw new Error("listener failed");
    });
    expect(() => board.swapCards("a", "x")).toThrow("listener failed");
    expect(board.snapshot().lists.map((l) => l.cards.map((c) => c.id).join(""))).toEqual([
      "xbcd",
      "a",
    ]);
    expect(changes()).toBe(1);
  });

  it("returns false or throws, changing nothing, when the cards are the same or an id is unknown", () => {
    const { board, moves, changes } = sample();
    const snapshot = board.snapshot();
    expect(board.swapCards("a", "a")).toBe(false);
    expect(() => board.swapCards("a", "nope")).toThrow('list-picker: unknown id "nope"');
    expect(() => board.swapCards("nope", "gone")).toThrow('list-picker: unknown id "nope"');
    expect(() => board.swapCards("a", "todo")).toThrow('list-picker: unknown id "todo"');
    expect(board.snapshot()).toBe(snapshot);
    expect(moves).toEqual([]);
    expect(changes()).toBe(0);
  });
});
