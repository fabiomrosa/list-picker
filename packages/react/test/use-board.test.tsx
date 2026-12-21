// @vitest-environment happy-dom
import { Board, type Snapshot } from "@list-picker/core";
import { useBoard } from "@list-picker/react";
import { act, cleanup, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

type Entity = { id: string; title: string };

function makeBoard() {
  const board = new Board<Entity, Entity>();
  board.addList({ id: "todo", title: "To do" }, null);
  board.addCard("todo", { id: "a", title: "A" }, null);
  return board;
}

/** The cards' titles, from `useBoard`; each Snapshot it rendered goes to `seen`. */
function Titles(props: { board: Board<Entity, Entity>; seen?: Snapshot<Entity, Entity>[] }) {
  const snapshot = useBoard(props.board);
  props.seen?.push(snapshot);
  return <p>{snapshot.lists.flatMap(({ cards }) => cards.map((card) => card.title)).join()}</p>;
}

describe("useBoard", () => {
  afterEach(cleanup);

  it("renders the Board's Snapshot, again after each change, and not for another Board", () => {
    const board = makeBoard();
    const other = makeBoard();
    const seen: Snapshot<Entity, Entity>[] = [];
    const { container } = render(<Titles board={board} seen={seen} />);
    expect(seen.at(-1)).toBe(board.snapshot());
    const renders = seen.length;
    act(() => other.addCard("todo", { id: "b", title: "B" }, null));
    expect(seen).toHaveLength(renders);
    act(() => board.addCard("todo", { id: "b", title: "B" }, null));
    expect(seen).toHaveLength(renders + 1);
    expect(seen.at(-1)).toBe(board.snapshot());
    expect(container.textContent).toBe("A,B");
  });

  it("unsubscribes on unmount", () => {
    const board = makeBoard();
    const subscribed: (() => void)[] = [];
    const on = board.on.bind(board);
    vi.spyOn(board, "on").mockImplementation((event, listener) => {
      const off = vi.fn(on(event, listener));
      subscribed.push(off);
      return off;
    });
    const { unmount } = render(<Titles board={board} />);
    expect(subscribed.length).toBeGreaterThan(0);
    unmount();
    for (const off of subscribed) expect(off).toHaveBeenCalled();
  });

  it("draws the current Snapshot in a server render", () => {
    expect(renderToString(<Titles board={makeBoard()} />)).toBe("<p>A</p>");
  });
});
