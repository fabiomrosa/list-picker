import { describe, expect, it } from "vitest";
import { LinkedList } from "../src/index.ts";

type Item = { id: string };

const ids = (list: LinkedList<Item>) => [...list].map((item) => item.id);

/** Each node as `prev<id>next`, so a broken link shows in the diff. */
const links = (list: LinkedList<Item>) =>
  [...list].map((item) => {
    const node = list.get(item.id);
    return `${node?.prev?.value.id ?? "-"}<${item.id}>${node?.next?.value.id ?? "-"}`;
  });

const listOf = (...values: string[]) => {
  const list = new LinkedList<Item>();
  for (const id of values) list.insertBefore({ id }, null);
  return list;
};

describe("LinkedList", () => {
  it("is empty when created", () => {
    const list = new LinkedList<Item>();
    expect(list.size).toBe(0);
    expect(list.first).toBeNull();
    expect(list.last).toBeNull();
    expect(ids(list)).toEqual([]);
  });

  it("iterates appended values in insertion order", () => {
    const list = listOf("a", "b", "c");
    expect(ids(list)).toEqual(["a", "b", "c"]);
    expect(list.size).toBe(3);
    expect(list.first?.value.id).toBe("a");
    expect(list.last?.value.id).toBe("c");
    expect(links(list)).toEqual(["-<a>b", "a<b>c", "b<c>-"]);
  });

  it("finds a node by id, linked to its neighbours", () => {
    const list = listOf("a", "b", "c");
    const b = list.get("b");
    expect(b?.value).toEqual({ id: "b" });
    expect(b?.prev?.value.id).toBe("a");
    expect(b?.next?.value.id).toBe("c");
    expect(list.has("b")).toBe(true);
  });

  it("gives undefined for an unknown id", () => {
    const list = listOf("a");
    expect(list.get("x")).toBeUndefined();
    expect(list.has("x")).toBe(false);
  });

  it("throws on a duplicate id and stays unchanged", () => {
    const list = listOf("a", "b");
    expect(() => list.insertBefore({ id: "a" }, null)).toThrow('list-picker: duplicate id "a"');
    expect(() => list.insertBefore({ id: "b" }, "a")).toThrow('list-picker: duplicate id "b"');
    expect(links(list)).toEqual(["-<a>b", "a<b>-"]);
    expect(list.size).toBe(2);
  });
});

describe("LinkedList.insertBefore an existing node", () => {
  it("makes the value first when inserted before the first node", () => {
    const list = listOf("a", "b", "c");
    list.insertBefore({ id: "x" }, "a");
    expect(list.first?.value.id).toBe("x");
    expect(links(list)).toEqual(["-<x>a", "x<a>b", "a<b>c", "b<c>-"]);
  });

  it("links the value between its neighbours before a middle or the last node", () => {
    const list = listOf("a", "b", "c");
    list.insertBefore({ id: "x" }, "b");
    list.insertBefore({ id: "y" }, "c");
    expect(links(list)).toEqual(["-<a>x", "a<x>b", "x<b>y", "b<y>c", "y<c>-"]);
    expect(list.size).toBe(5);
    expect(list.last?.value.id).toBe("c");
  });

  it("throws on an unknown beforeId and stays unchanged", () => {
    const list = listOf("a", "b", "c");
    expect(() => list.insertBefore({ id: "x" }, "nope")).toThrow('list-picker: unknown id "nope"');
    expect(links(list)).toEqual(["-<a>b", "a<b>c", "b<c>-"]);
    expect(list.has("x")).toBe(false);
  });

  it("throws on any beforeId in an empty list", () => {
    const list = new LinkedList<Item>();
    expect(() => list.insertBefore({ id: "x" }, "a")).toThrow('list-picker: unknown id "a"');
    expect(list.size).toBe(0);
  });
});

describe("LinkedList.remove", () => {
  it("leaves an empty list after removing the only node", () => {
    const list = listOf("a");
    expect(list.remove("a")).toEqual({ id: "a" });
    expect(list.size).toBe(0);
    expect(list.first).toBeNull();
    expect(list.last).toBeNull();
  });

  it.each([
    ["a", ["-<b>c", "b<c>-"], "b", "c"],
    ["b", ["-<a>c", "a<c>-"], "a", "c"],
    ["c", ["-<a>b", "a<b>-"], "a", "b"],
  ])("relinks the neighbours after removing %s", (id, expected, first, last) => {
    const list = listOf("a", "b", "c");
    const node = list.get(id);
    expect(list.remove(id)).toEqual({ id });
    expect(links(list)).toEqual(expected);
    expect(list.size).toBe(2);
    expect(list.first?.value.id).toBe(first);
    expect(list.last?.value.id).toBe(last);
    expect(list.has(id)).toBe(false);
    expect(node?.prev).toBeNull();
    expect(node?.next).toBeNull();
  });

  it("throws on an unknown id and stays unchanged", () => {
    const list = listOf("a", "b", "c");
    expect(() => list.remove("x")).toThrow('list-picker: unknown id "x"');
    expect(links(list)).toEqual(["-<a>b", "a<b>c", "b<c>-"]);
  });

  it("accepts a removed id again", () => {
    const list = listOf("a", "b", "c");
    list.remove("b");
    list.insertBefore({ id: "b" }, "a");
    expect(links(list)).toEqual(["-<b>a", "b<a>c", "a<c>-"]);
  });
});
