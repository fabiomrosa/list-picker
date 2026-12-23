// The Board demo, in vanilla: one Board drawn by `mount` from two Renderers (a list's header, a
// card), styled by the page's skins; Doing holds 3 cards (`canMove`), and a click or Enter opens a
// card or a list (`onActivate`). `keepSaved` (saving.ts) loads it from a server and saves each move.
import { Board } from "@list-picker/core";
import { mount } from "@list-picker/vanilla";
import { type Card, keepSaved, type List, server } from "../saving.ts";

const LIMIT = 3;
const board = new Board<List, Card>();
const saving = keepSaved(board);

const byId = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
const root = byId("board");
const status = byId("board-status");
const failNext = byId<HTMLInputElement>("fail-next");
const log = byId<HTMLOListElement>("requests");

/** An element of the given tag and class, with its text. */
function element(tag: string, className: string, text = ""): HTMLElement {
  const made = document.createElement(tag);
  made.className = className;
  made.textContent = text;
  return made;
}

// Each list's header counts its cards; Doing's against its limit.
const counts = new Map<string, HTMLElement>();
function showCounts() {
  for (const [id, count] of counts) {
    const n = [...board.cards(id)].length;
    count.textContent = id === "doing" ? `${n}/${LIMIT}` : String(n);
  }
}

mount(
  root,
  board,
  {
    renderList(list) {
      const head = element("header", "hb-head");
      head.setAttribute("aria-label", list.title);
      const count = element("span", "hb-count");
      counts.set(list.id, count);
      head.append(element("h3", "hb-title", list.title), count);
      return head;
    },
    renderCard(card) {
      const made = element("article", "hb-card");
      made.setAttribute("aria-label", card.text);
      made.append(element("span", "hb-tag", card.tag), element("p", "hb-text", card.text));
      return made;
    },
  },
  {
    // Doing holds 3 cards: a fourth is never shown there, nor dropped.
    canMove: ({ kind, id, toListId }) =>
      kind === "list" ||
      toListId !== "doing" ||
      board.listOf(id)?.id === "doing" ||
      [...board.cards("doing")].length < LIMIT,
    onActivate: ({ kind, id }) => {
      const opened = kind === "card" ? board.getCard(id)?.text : board.getList(id)?.title;
      status.textContent = `Opened: ${opened}.`;
    },
  },
);
board.on("change", showCounts);

saving.onNotSaved(() => {
  status.textContent =
    "Not saved: the server answered an error, so the board is back to its order.";
});

// The panel: the requests as answered, failing the next save, resetting the data.
const STATUS: Record<number, string> = {
  200: "200 OK",
  409: "409 Conflict",
  500: "500 Server error",
};
server.onRequest(({ method, path, body, status: code }) => {
  const item = document.createElement("li");
  item.toggleAttribute("data-failed", code !== 200);
  item.textContent = `${method} ${path}${body ? ` ${JSON.stringify(body)}` : ""} → ${STATUS[code]}`;
  log.prepend(item);
  for (const old of log.querySelectorAll("li:nth-child(n + 7)")) old.remove(); // the last six
  if (code === 500) failNext.checked = false;
});
failNext.addEventListener("change", () => server.failNextSave(failNext.checked));
byId("reset").addEventListener("click", async () => {
  status.textContent = "Reset: the starting board.";
  await saving.reset();
});

// The skin chooser changes only the board's `data-skin`: the Board and its elements stay. A
// browser restores the checked radio on coming back after this script ran, before `pageshow`.
const skins = document.querySelectorAll<HTMLInputElement>("input[name=skin]");
const showSkin = () => {
  root.dataset.skin = [...skins].find((input) => input.checked)?.value ?? "cards";
};
for (const input of skins) input.addEventListener("change", showSkin);
addEventListener("pageshow", showSkin);

// On open: the board as the server has it.
status.textContent = "Loading the board…";
await saving.open();
showCounts();
status.textContent = "";
