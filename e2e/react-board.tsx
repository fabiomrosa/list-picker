// The React test page's board (e2e/react.html): the demo page's Board, drawn by React with
// `useBoard` and `useListPicker`. esbuild bundles it from the packages' `dist`
// (playwright.config.ts).
import { Board } from "@list-picker/core";
import { useBoard, useListPicker } from "@list-picker/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

type Item = { id: string };

declare global {
  interface Window {
    board: Board<Item, Item>;
    activated: string[];
  }
}

const board = new Board<Item, Item>();
const lists = { todo: ["a", "b", "c", "e", "f", "g"], doing: ["d"], done: [] };
for (const [listId, cards] of Object.entries(lists)) {
  board.addList({ id: listId }, null);
  for (const id of cards) board.addCard(listId, { id }, null);
}
window.board = board; // for the tests
window.activated = [];
// `?refuse=<list>`: a rule refusing every card into that list (`canMove`), for its tests only.
const refused = new URLSearchParams(location.search).get("refuse");

function App() {
  const { lists } = useBoard(board);
  const picker = useListPicker(board, {
    onActivate: ({ kind, id }) => window.activated.push(`${kind}:${id}`),
    canMove: ({ toListId }) => refused === null || toListId !== refused,
  });
  return (
    <div id="root" ref={picker.ref}>
      {lists.map(({ list, cards }) => (
        <div key={list.id} {...picker.list(list.id)}>
          <h2 {...picker.listHandle(list.id)}>{list.id}</h2>
          <div {...picker.cards(list.id)}>
            {cards.map((card) => (
              <div key={card.id} className="card" {...picker.card(card.id)}>
                {card.id.toUpperCase()}{" "}
                <button type="button" onClick={() => board.removeCard(card.id)}>
                  remove {card.id}
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

createRoot(document.getElementById("app") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
