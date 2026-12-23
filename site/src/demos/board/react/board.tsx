// The Board demo, in React: `useBoard` gives the Board as state, `useListPicker` the props your
// elements spread; the same board as the vanilla demo, in the same skins (its handle is a list's
// title, not its whole header). Doing holds 3 cards (`canMove`), a click or Enter opens a card or a
// list (`onActivate`). `keepSaved` (saving.ts) loads the Board from a server and saves each move;
// the panel shows the requests.
import { Board } from "@list-picker/core";
import { type ListPickerOptions, useBoard, useListPicker } from "@list-picker/react";
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Answered } from "../fake-server.ts";
import { type Card, keepSaved, type List, server } from "../saving.ts";

const LIMIT = 3;
const SKINS = ["Cards", "Terminal", "Pop"];
const STATUS: Record<number, string> = {
  200: "200 OK",
  409: "409 Conflict",
  500: "500 Server error",
};
const board = new Board<List, Card>();
const saving = keepSaved(board);
const opening = saving.open(); // the board as the server has it: drawn when it comes

function Kanban() {
  const { lists } = useBoard(board);
  const [skin, setSkin] = useState("cards");
  const [status, setStatus] = useState("Loading the board…");
  useEffect(() => {
    opening.then(() => setStatus(""));
  }, []);
  const [requests, setRequests] = useState<Answered[]>([]);
  const [failNext, setFailNext] = useState(false);
  useEffect(
    () =>
      saving.onNotSaved(() =>
        setStatus("Not saved: the server answered an error, so the board goes back to its order."),
      ),
    [],
  );
  // The requests as answered, newest first (the last six); a failed save unticks the box.
  useEffect(
    () =>
      server.onRequest((request) => {
        setRequests((shown) => [request, ...shown].slice(0, 6));
        if (request.status === 500) setFailNext(false);
      }),
    [],
  );
  const options: ListPickerOptions = {
    // Doing holds 3 cards: a fourth is never shown there, nor dropped.
    canMove: ({ kind, id, toListId }) =>
      kind === "list" ||
      toListId !== "doing" ||
      board.listOf(id)?.id === "doing" ||
      [...board.cards("doing")].length < LIMIT,
    onActivate: ({ kind, id }) =>
      setStatus(`Opened: ${kind === "card" ? board.getCard(id)?.text : board.getList(id)?.title}.`),
  };
  const picker = useListPicker(board, options);
  return (
    <>
      <section className="showcase" aria-label="A live board">
        <div className="skins">
          <span id="skins-label">Same board, your look:</span>
          <div className="chooser" role="radiogroup" aria-labelledby="skins-label">
            {SKINS.map((name) => (
              <label key={name}>
                <input
                  type="radio"
                  name="skin"
                  value={name.toLowerCase()}
                  checked={skin === name.toLowerCase()}
                  onChange={(event) => setSkin(event.target.value)}
                />
                {name}
              </label>
            ))}
          </div>
        </div>
        <div id="board" data-skin={skin} ref={picker.ref}>
          {lists.map(({ list, cards }) => (
            <div key={list.id} {...picker.list(list.id)}>
              <header className="hb-head">
                {/* The title is the handle: its text, not the count beside it, names the list. */}
                <h3 className="hb-title" {...picker.listHandle(list.id)}>
                  {list.title}
                </h3>
                <span className="hb-count">
                  {list.id === "doing" ? `${cards.length}/${LIMIT}` : cards.length}
                </span>
              </header>
              <div {...picker.cards(list.id)}>
                {cards.map((card) => (
                  <article
                    key={card.id}
                    className="hb-card"
                    aria-label={card.text}
                    {...picker.card(card.id)}
                  >
                    <span className="hb-tag">{card.tag}</span>
                    <p className="hb-text">{card.text}</p>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="hint">
          Drag a card or a list title. Or focus a card, press <kbd>Space</kbd>, move it with the
          arrows and press <kbd>Space</kbd> again. Doing holds 3 cards; a click or <kbd>Enter</kbd>{" "}
          opens a card or a list.
        </p>
        <p className="hint" id="board-status" role="status">
          {status}
        </p>
      </section>
      <section className="server" aria-labelledby="server-title">
        <h2 id="server-title">Saved on a server</h2>
        <p>
          A pretend backend in this page: it keeps the board in your browser's storage and answers
          after 400&nbsp;ms. Each move is shown at once and saved; reload, and the order stays. A
          failed save puts the server's order back.
        </p>
        <p className="server-actions">
          <label>
            <input
              type="checkbox"
              checked={failNext}
              onChange={(event) => {
                setFailNext(event.target.checked);
                server.failNextSave(event.target.checked);
              }}
            />{" "}
            Fail the next save
          </label>
          <button
            type="button"
            onClick={async () => {
              await saving.reset();
              setStatus("Reset: the starting board.");
            }}
          >
            Reset the data
          </button>
        </p>
        <ol className="requests" aria-label="Requests, newest first">
          {requests.map(({ method, path, body, status: code }, i) => (
            // Requests have no id; the rows hold no state and are at most six, so an index will do.
            <li key={i} data-failed={code !== 200 ? "" : undefined}>
              {`${method} ${path}${body ? ` ${JSON.stringify(body)}` : ""} → ${STATUS[code]}`}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

createRoot(document.getElementById("react-board") as HTMLElement).render(
  <StrictMode>
    <Kanban />
  </StrictMode>,
);
