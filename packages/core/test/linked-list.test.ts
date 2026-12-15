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
  it("is empty when just created", () => {
    const list = new LinkedList<Item>();
    expect(list.size).toBe(0);
    expect(list.first).toBeNull();
    expect(list.last).toBeNull();
    expect(ids(list)).toEqual([]);
  });

  it("iterates values in order when they are appended", () => {
    const list = listOf("a", "b", "c");
    expect(ids(list)).toEqual(["a", "b", "c"]);
    expect(list.size).toBe(3);
    expect(list.first?.value.id).toBe("a");
    expect(list.last?.value.id).toBe("c");
    expect(links(list)).toEqual(["-<a>b", "a<b>c", "b<c>-"]);
  });

  it("gives the node linked to its neighbours when the id is known", () => {
    const list = listOf("a", "b", "c");
    const b = list.get("b");
    expect(b?.value).toEqual({ id: "b" });
    expect(b?.prev?.value.id).toBe("a");
    expect(b?.next?.value.id).toBe("c");
    expect(list.has("b")).toBe(true);
  });

  it("gives undefined when the id is unknown", () => {
    const list = listOf("a");
    expect(list.get("x")).toBeUndefined();
    expect(list.has("x")).toBe(false);
  });

  it("throws and stays unchanged when the id is already there", () => {
    const list = listOf("a", "b");
    expect(() => list.insertBefore({ id: "a" }, null)).toThrow('list-picker: duplicate id "a"');
    expect(() => list.insertBefore({ id: "b" }, "a")).toThrow('list-picker: duplicate id "b"');
    expect(() => list.insertBefore({ id: "a" }, "nope")).toThrow('list-picker: duplicate id "a"');
    expect(() => list.insertBefore({ id: "a" }, "a")).toThrow('list-picker: duplicate id "a"');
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

  it("links the value between its neighbours when inserted before a middle or the last node", () => {
    const list = listOf("a", "b", "c");
    list.insertBefore({ id: "x" }, "b");
    list.insertBefore({ id: "y" }, "c");
    expect(links(list)).toEqual(["-<a>x", "a<x>b", "x<b>y", "b<y>c", "y<c>-"]);
    expect(list.size).toBe(5);
    expect(list.last?.value.id).toBe("c");
  });

  it("throws and stays unchanged when beforeId is unknown", () => {
    const list = listOf("a", "b", "c");
    expect(() => list.insertBefore({ id: "x" }, "nope")).toThrow('list-picker: unknown id "nope"');
    expect(links(list)).toEqual(["-<a>b", "a<b>c", "b<c>-"]);
    expect(list.has("x")).toBe(false);
  });

  it("throws when the list is empty and beforeId is given", () => {
    const list = new LinkedList<Item>();
    expect(() => list.insertBefore({ id: "x" }, "a")).toThrow('list-picker: unknown id "a"');
    expect(list.size).toBe(0);
  });
});

describe("LinkedList.remove", () => {
  it("leaves an empty list when the only node is removed", () => {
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
  ])("relinks the neighbours when %s is removed", (id, expected, first, last) => {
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

  it("throws and stays unchanged when the id is unknown", () => {
    const list = listOf("a", "b", "c");
    expect(() => list.remove("x")).toThrow('list-picker: unknown id "x"');
    expect(links(list)).toEqual(["-<a>b", "a<b>c", "b<c>-"]);
  });

  it("accepts an id again when it was removed", () => {
    const list = listOf("a", "b", "c");
    list.remove("b");
    list.insertBefore({ id: "b" }, "a");
    expect(links(list)).toEqual(["-<b>a", "b<a>c", "a<c>-"]);
  });
});

describe("LinkedList.replace", () => {
  it("puts the value in the node with the same id and returns the old one when the id is known", () => {
    const list = new LinkedList<Item & { v?: number }>();
    for (const id of ["a", "b", "c"]) list.insertBefore({ id }, null);
    const node = list.get("b");
    const next = { id: "b", v: 2 };
    expect(list.replace(next)).toEqual({ id: "b" });
    expect(list.get("b")).toBe(node);
    expect(node?.value).toBe(next);
    expect(list.get("a")?.next?.value).toBe(next);
    expect([...list]).toEqual([{ id: "a" }, next, { id: "c" }]);
  });

  it("throws and stays unchanged when the id is unknown", () => {
    const list = listOf("a");
    expect(() => list.replace({ id: "x" })).toThrow('list-picker: unknown id "x"');
    expect(ids(list)).toEqual(["a"]);
    expect(list.has("x")).toBe(false);
  });
});
