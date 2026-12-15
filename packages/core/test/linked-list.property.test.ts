import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { LinkedList } from "../src/index.ts";

type Item = { id: string };
type Op = { kind: "insert"; id: string; before: string | null } | { kind: "remove"; id: string };
const OUTCOMES = [
  "append",
  "insertBefore",
  "remove",
  "duplicate",
  "unknownBefore",
  "unknownRemove",
] as const;
type Outcome = (typeof OUTCOMES)[number];
const REFUSED: readonly Outcome[] = ["duplicate", "unknownBefore", "unknownRemove"];

// A small id pool makes duplicates, unknown ids and removals of present ids all frequent.
const ID_POOL = ["a", "b", "c", "d", "e", "f"];
const id = fc.constantFrom(...ID_POOL);
// Inserts outweigh removals and append half the time, so lists grow long enough for inserts
// before a node to succeed.
const op: fc.Arbitrary<Op> = fc.oneof(
  {
    weight: 3,
    arbitrary: fc.record({
      kind: fc.constant("insert" as const),
      id,
      before: fc.option(id, { nil: null, freq: 2 }),
    }),
  },
  { weight: 1, arbitrary: fc.record({ kind: fc.constant("remove" as const), id }) },
);

/** The reference: a plain array with the same rules, written apart from the linked list. */
function applyToArray(model: string[], o: Op): Outcome {
  if (o.kind === "remove") {
    const at = model.indexOf(o.id);
    if (at < 0) return "unknownRemove";
    model.splice(at, 1);
    return "remove";
  }
  if (model.includes(o.id)) return "duplicate";
  if (o.before === null) {
    model.push(o.id);
    return "append";
  }
  const at = model.indexOf(o.before);
  if (at < 0) return "unknownBefore";
  model.splice(at, 0, o.id);
  return "insertBefore";
}

/** Runs `o` on the list; `true` when it succeeded, `false` when it threw. */
function applyToList(list: LinkedList<Item>, o: Op): boolean {
  try {
    if (o.kind === "remove") {
      const node = list.get(o.id);
      const removed = list.remove(o.id);
      expect(removed.id).toBe(o.id);
      expect(node?.prev).toBeNull();
      expect(node?.next).toBeNull();
    } else {
      list.insertBefore({ id: o.id }, o.before);
    }
    return true;
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith("list-picker: ")) throw error;
    return false;
  }
}

/** PRODUCT's list invariants: the order, the Index and the links all agree. */
function expectInvariants(list: LinkedList<Item>, model: string[]): void {
  const order = [...list].map((item) => item.id);
  expect(order).toEqual(model);
  expect(list.size).toBe(model.length);
  expect(list.first?.value.id ?? null).toBe(model[0] ?? null);
  expect(list.last?.value.id ?? null).toBe(model.at(-1) ?? null);
  expect(list.first?.prev ?? null).toBeNull();
  expect(list.last?.next ?? null).toBeNull();
  // The Index holds exactly the nodes reachable from `first`, the same objects.
  for (let node = list.first; node; node = node.next) {
    expect(list.get(node.value.id)).toBe(node);
  }
  for (const known of ID_POOL) {
    expect(list.has(known)).toBe(model.includes(known));
  }
  order.forEach((itemId, i) => {
    const node = list.get(itemId);
    expect(node?.value.id).toBe(itemId);
    expect(node?.prev?.value.id ?? null).toBe(order[i - 1] ?? null);
    expect(node?.next?.value.id ?? null).toBe(order[i + 1] ?? null);
    if (node?.next) expect(node.next.prev).toBe(node);
    if (node?.prev) expect(node.prev.next).toBe(node);
  });
}

describe("LinkedList invariants", () => {
  it("match an array model when any sequence of operations runs", () => {
    const seen = new Map<Outcome, number>();
    fc.assert(
      fc.property(fc.array(op, { maxLength: 40, size: "max" }), (ops) => {
        const list = new LinkedList<Item>();
        const model: string[] = [];
        for (const o of ops) {
          const outcome = applyToArray(model, o);
          seen.set(outcome, (seen.get(outcome) ?? 0) + 1);
          expect(applyToList(list, o)).toBe(!REFUSED.includes(outcome));
          expectInvariants(list, model);
        }
      }),
      { numRuns: 1000 },
    );
    // A weak generator fails here instead of passing blind (CONVENTIONS §5).
    for (const outcome of OUTCOMES) {
      expect(seen.get(outcome) ?? 0, outcome).toBeGreaterThan(500);
    }
  }, 30_000); // About 1 s here; CI's runner with coverage passed Vitest's default 5 s (GOTCHAS).
});
