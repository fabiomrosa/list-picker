import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { Board, type MoveEvent } from "../src/index.ts";

type Entity = { id: string };
type Op =
  | { kind: "addList"; id: string; before: string | null }
  | { kind: "addCard"; list: string; id: string; before: string | null }
  | { kind: "removeCard"; id: string }
  | { kind: "removeList"; id: string }
  | { kind: "moveCard"; id: string; list: string; before: string | null }
  | { kind: "moveList"; id: string; before: string | null }
  | { kind: "swapCards"; a: string; b: string };
type Result = "changed" | "same" | "error";

const LISTS = ["L1", "L2", "L3"];
// One card shares a List's id: ids are unique within their level only (PRODUCT).
const CARDS = ["a", "b", "c", "d", "L1"];
const list = fc.constantFrom(...LISTS);
const card = fc.constantFrom(...CARDS);
// `null` (the end) half the time (fast-check's `freq: 2`), so moves to the end are frequent.
const beforeList = fc.option(list, { nil: null, freq: 2 });
const beforeCard = fc.option(card, { nil: null, freq: 2 });
const op: fc.Arbitrary<Op> = fc.oneof(
  {
    weight: 1,
    arbitrary: fc.record({ kind: fc.constant("addList" as const), id: list, before: beforeList }),
  },
  {
    weight: 2,
    arbitrary: fc.record({
      kind: fc.constant("addCard" as const),
      list,
      id: card,
      before: beforeCard,
    }),
  },
  { weight: 1, arbitrary: fc.record({ kind: fc.constant("removeCard" as const), id: card }) },
  { weight: 1, arbitrary: fc.record({ kind: fc.constant("removeList" as const), id: list }) },
  {
    weight: 4,
    arbitrary: fc.record({
      kind: fc.constant("moveCard" as const),
      id: card,
      list,
      before: beforeCard,
    }),
  },
  {
    weight: 2,
    arbitrary: fc.record({ kind: fc.constant("moveList" as const), id: list, before: beforeList }),
  },
  {
    weight: 2,
    arbitrary: fc.record({ kind: fc.constant("swapCards" as const), a: card, b: card }),
  },
);

/** Every run starts from a populated Board: all lists, each card in a random list or absent. */
const setup: fc.Arbitrary<Op[]> = fc
  .tuple(...CARDS.map(() => fc.option(list, { nil: null })))
  .map((homes) => [
    ...LISTS.map((id): Op => ({ kind: "addList", id, before: null })),
    ...CARDS.flatMap((id, i): Op[] => {
      const home = homes[i];
      return home ? [{ kind: "addCard", list: home, id, before: null }] : [];
    }),
  ]);

/** The reference: an ordered array of [listId, cardIds[]], the Board's rules written plainly. */
type Model = [string, string[]][];

function applyToModel(model: Model, o: Op): Result {
  const at = (id: string) => model.findIndex(([listId]) => listId === id);
  const holder = (id: string) => model.find(([, cards]) => cards.includes(id));
  switch (o.kind) {
    case "addList": {
      if (at(o.id) >= 0) return "error";
      const i = o.before === null ? model.length : at(o.before);
      if (i < 0) return "error";
      model.splice(i, 0, [o.id, []]);
      return "changed";
    }
    case "addCard": {
      const target = model[at(o.list)];
      if (!target || holder(o.id)) return "error";
      const i = o.before === null ? target[1].length : target[1].indexOf(o.before);
      if (i < 0) return "error";
      target[1].splice(i, 0, o.id);
      return "changed";
    }
    case "removeCard": {
      const from = holder(o.id);
      if (!from) return "error";
      from[1].splice(from[1].indexOf(o.id), 1);
      return "changed";
    }
    case "removeList": {
      const i = at(o.id);
      if (i < 0) return "error";
      model.splice(i, 1);
      return "changed";
    }
    case "moveCard": {
      const from = holder(o.id);
      const target = model[at(o.list)];
      if (!from || !target) return "error";
      if (o.before !== null && !target[1].includes(o.before)) return "error";
      if (o.before === o.id) return "same";
      const before = JSON.stringify(model);
      from[1].splice(from[1].indexOf(o.id), 1);
      const i = o.before === null ? target[1].length : target[1].indexOf(o.before);
      target[1].splice(i, 0, o.id);
      return JSON.stringify(model) === before ? "same" : "changed";
    }
    case "moveList": {
      const i = at(o.id);
      if (i < 0 || (o.before !== null && at(o.before) < 0)) return "error";
      if (o.before === o.id) return "same";
      const before = JSON.stringify(model);
      const [entry] = model.splice(i, 1) as [[string, string[]]];
      const j = o.before === null ? model.length : at(o.before);
      model.splice(j, 0, entry);
      return JSON.stringify(model) === before ? "same" : "changed";
    }
    case "swapCards": {
      const listA = holder(o.a);
      const listB = holder(o.b);
      if (!listA || !listB) return "error";
      if (o.a === o.b) return "same";
      const ai = listA[1].indexOf(o.a);
      const bi = listB[1].indexOf(o.b);
      listA[1][ai] = o.b;
      listB[1][bi] = o.a;
      return "changed";
    }
  }
}

/** Runs `o` on the Board; a removal also returns the removed value's id. */
function applyToBoard(board: Board<Entity, Entity>, o: Op): [Result, string?] {
  try {
    switch (o.kind) {
      case "addList":
        board.addList({ id: o.id }, o.before);
        return ["changed"];
      case "addCard":
        board.addCard(o.list, { id: o.id }, o.before);
        return ["changed"];
      case "removeCard":
        return ["changed", board.removeCard(o.id).id];
      case "removeList":
        return ["changed", board.removeList(o.id).id];
      case "moveCard":
        return [board.moveCard(o.id, o.list, o.before) ? "changed" : "same"];
      case "moveList":
        return [board.moveList(o.id, o.before) ? "changed" : "same"];
      case "swapCards":
        return [board.swapCards(o.a, o.b) ? "changed" : "same"];
    }
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith("list-picker: ")) throw error;
    return ["error"];
  }
}

/** A Board's Lists and their cards' ids, in order. */
const layoutOf = (board: Board<Entity, Entity>): Model =>
  [...board.lists()].map((l): [string, string[]] => [
    l.id,
    [...board.cards(l.id)].map((c) => c.id),
  ]);

/** Replays one `move` event the way a consumer would: before the new next, or at the end. */
function replay(mirror: Board<Entity, Entity>, e: MoveEvent): void {
  if (e.kind === "card") mirror.moveCard(e.id, e.toListId as string, e.nextId);
  else mirror.moveList(e.id, e.nextId);
}

/**
 * PRODUCT's Board invariants: every id unique within its level, every card in exactly one List,
 * the card-to-list lookups agreeing with the lists, no card lost or duplicated by a Move, and a
 * Snapshot's order equal to the traversal order.
 */
function expectInvariants(board: Board<Entity, Entity>, model: Model): void {
  const actual = [...board.lists()].map((l): [string, string[]] => [
    l.id,
    [...board.cards(l.id)].map((c) => c.id),
  ]);
  expect(actual).toEqual(model);
  const snapshot = board.snapshot();
  expect(snapshot.lists.map(({ list, cards }) => [list.id, cards.map((c) => c.id)])).toEqual(model);
  for (const id of CARDS) {
    const owner = model.find(([, cards]) => cards.includes(id));
    expect(board.listOf(id)?.id).toBe(owner?.[0]);
    expect(board.getCard(id)?.id).toBe(owner ? id : undefined);
  }
  for (const id of LISTS) {
    expect(board.getList(id)?.id).toBe(model.some(([l]) => l === id) ? id : undefined);
  }
}

/** The outcomes each run must keep reaching, so a weak generator fails instead of passing blind. */
const OUTCOMES = [
  "addList:changed",
  "addList:error",
  "addCard:changed",
  "addCard:error",
  "removeCard:changed",
  "removeCard:error",
  "removeList:changed",
  "removeList:error",
  "moveCard:changed",
  "moveCard:same",
  "moveCard:error",
  "moveList:changed",
  "moveList:same",
  "moveList:error",
  "swapCards:changed",
  "swapCards:same",
  "swapCards:error",
];

describe("Board invariants", () => {
  it("match a nested-array model when any sequence of operations runs", () => {
    const seen = new Map<string, number>();
    fc.assert(
      fc.property(setup, fc.array(op, { maxLength: 60, size: "max" }), (start, ops) => {
        const board = new Board<Entity, Entity>();
        const model: Model = [];
        // A consumer's copy: adds and removes applied as they are, moves only from the events.
        const mirror = new Board<Entity, Entity>();
        const events: MoveEvent[] = [];
        board.on("move", (e) => events.push(e));
        const step = (o: Op): Result => {
          const expected = applyToModel(model, o);
          const previous = board.snapshot();
          events.length = 0;
          const [actual, removed] = applyToBoard(board, o);
          if (o.kind === "moveCard" || o.kind === "moveList" || o.kind === "swapCards") {
            for (const e of events) replay(mirror, e);
          } else {
            expect(events).toEqual([]);
            applyToBoard(mirror, o);
          }
          expect(layoutOf(mirror)).toEqual(model);
          expect(actual).toBe(expected);
          // A new Snapshot exactly when the Board changed; the cached one otherwise.
          if (expected === "changed") expect(board.snapshot()).not.toBe(previous);
          else expect(board.snapshot()).toBe(previous);
          if (removed !== undefined && "id" in o) expect(removed).toBe(o.id);
          expectInvariants(board, model);
          return expected;
        };
        for (const o of start) step(o);
        // Only the random operations count toward the floors: the setup's always succeed.
        for (const o of ops) {
          const key = `${o.kind}:${step(o)}`;
          seen.set(key, (seen.get(key) ?? 0) + 1);
        }
      }),
      { numRuns: 1000 },
    );
    for (const outcome of OUTCOMES) {
      expect(seen.get(outcome) ?? 0, outcome).toBeGreaterThan(200);
    }
  }, 30_000); // About 1 s here; CI's runner with coverage passed Vitest's default 5 s (GOTCHAS).
});
