import { describe, expect, it } from "vitest";
import { Emitter } from "../src/emitter.ts";

type Events = { ping: number; done: undefined };

describe("Emitter", () => {
  it("delivers each event to its listeners in subscription order when it is emitted", () => {
    const emitter = new Emitter<Events>();
    const seen: string[] = [];
    emitter.on("ping", (n) => seen.push(`first ${n}`));
    emitter.on("ping", (n) => seen.push(`second ${n}`));
    emitter.on("done", () => seen.push("done"));
    emitter.emit("ping", 1);
    emitter.emit("done", undefined);
    expect(seen).toEqual(["first 1", "second 1", "done"]);
  });

  it("does nothing when an event has no listeners", () => {
    expect(() => new Emitter<Events>().emit("ping", 1)).not.toThrow();
  });

  it("stops delivering to a listener when it is unsubscribed, even twice", () => {
    const emitter = new Emitter<Events>();
    const seen: number[] = [];
    const off = emitter.on("ping", (n) => seen.push(n));
    emitter.emit("ping", 1);
    off();
    off();
    emitter.emit("ping", 2);
    expect(seen).toEqual([1]);
  });

  it("calls a function once when it is subscribed twice", () => {
    const emitter = new Emitter<Events>();
    const seen: number[] = [];
    const listener = (n: number) => seen.push(n);
    emitter.on("ping", listener);
    emitter.on("ping", listener);
    emitter.emit("ping", 1);
    expect(seen).toEqual([1]);
  });

  it("calls only the listeners subscribed when the emit started", () => {
    const emitter = new Emitter<Events>();
    const seen: string[] = [];
    emitter.on("ping", () => {
      seen.push("first");
      emitter.on("ping", () => seen.push("late"));
    });
    emitter.emit("ping", 1);
    expect(seen).toEqual(["first"]);
  });

  it("calls every listener and then rethrows the first error when listeners throw", () => {
    const emitter = new Emitter<Events>();
    const seen: string[] = [];
    emitter.on("ping", () => {
      throw new Error("boom");
    });
    emitter.on("ping", () => {
      throw new Error("second boom");
    });
    emitter.on("ping", () => seen.push("after"));
    expect(() => emitter.emit("ping", 1)).toThrow("boom");
    expect(seen).toEqual(["after"]);
  });
});
