// The playground's board: `mount` draws the Board from the Renderers below, in the site's one look
// (src/styles/playground.css). A list's header shows its name and how many cards it holds; a card,
// its name and its neighbours as the Board has them. Doing holds 3 cards (`canMove`). Each `move`
// event is logged as it comes, and the `change` events counted. The Board is on `window.board`: a
// change made there, as a server push would, is drawn too.
import { Board, type MoveEvent } from "@list-picker/core";
import { mount } from "@list-picker/vanilla";

/** `name` is what the page shows; the id never changes (renaming sets the name). */
type Entity = { id: string; name?: string };

const board = new Board<Entity, Entity>();
for (const id of ["To do", "Doing", "Done"]) board.addList({ id }, null);
for (const id of ["Design the model", "Write the tests"]) board.addCard("To do", { id }, null);
board.addCard("Doing", { id: "Linked list" }, null);
// A tall, scrolling list to try auto-scroll on.
board.addList({ id: "Backlog" }, null);
for (let i = 1; i <= 14; i++) board.addCard("Backlog", { id: `Idea ${i}` }, null);

const root = document.getElementById("board") as HTMLElement;

/** An element of the given tag and class, with its text. */
function element(tag: string, className: string, text = ""): HTMLElement {
  const made = document.createElement(tag);
  made.className = className;
  made.textContent = text;
  return made;
}

const cardIds = (listId: string) => [...board.cards(listId)].map((card) => card.id);
/** A rule (`canMove`): Doing takes at most 3 cards, from the user; code isn't held to it. */
const DOING_LIMIT = 3;
const countOf = (id: string) => {
  const count = cardIds(id).length;
  const of = id === "Doing" ? ` of ${DOING_LIMIT}` : "";
  return `${count}${of} ${count === 1 && !of ? "card" : "cards"}`;
};
const neighboursOf = (id: string) => {
  const { prev, next } = board.neighbours(id);
  return `prev: ${prev?.id ?? "null"} · next: ${next?.id ?? "null"}`;
};

// What depends on position, by id: each list's count, each card's neighbours. The Renderers fill
// their own (a list or card drawn after a drag, `mount` holding its writes till then, is right at
// once); `refresh` fills the others after each change.
const counts = new Map<string, HTMLElement>();
const neighbours = new Map<string, HTMLElement>();
function refresh(): void {
  for (const [id, shown] of counts) {
    if (board.getList(id)) shown.textContent = countOf(id);
    else counts.delete(id);
  }
  for (const [id, shown] of neighbours) {
    if (board.getCard(id)) shown.textContent = neighboursOf(id);
    else neighbours.delete(id);
  }
}

// The events: each `move`, newest first, as a card to read beside the event as sent; the `change`
// events, counted.
const log = document.getElementById("log") as HTMLOListElement;
const changes = document.getElementById("changes") as HTMLElement;
let changed = 0;
board.on("change", () => {
  changed++;
  changes.textContent = `· ${changed} change ${changed === 1 ? "event" : "events"}`;
});
function eventRow(event: MoveEvent): HTMLElement {
  const item = element("li", "event");
  const head = element("div", "event-head");
  head.append(element("span", "event-kind", event.kind), element("strong", "event-id", event.id));
  const fields = element("dl", "event-fields");
  const field = (name: string, value: string | null) =>
    fields.append(element("dt", "", name), element("dd", "", value ?? "—"));
  // A list moves among the lists: it has no list of its own.
  field("from", event.kind === "card" ? event.fromListId : "lists");
  field("to", event.kind === "card" ? event.toListId : "lists");
  // No neighbour: the start or the end.
  field("after", event.prevId ?? "(start)");
  field("before", event.nextId ?? "(end)");
  const text = element("div", "event-text");
  text.append(head, fields);
  // The event as `board.on("move")` receives it, one field a piece: a line breaks between fields.
  const json = element("code", "event-json", "{");
  const entries = Object.entries(event);
  entries.forEach(([key, value], i) => {
    const last = i === entries.length - 1;
    json.append(
      element("span", "", `${JSON.stringify(key)}:${JSON.stringify(value)}${last ? "" : ","}`),
    );
    if (!last) json.append(" ");
  });
  json.append("}");
  const raw = element("div", "event-raw");
  raw.append(element("span", "event-caption", 'on("move")'), json);
  item.append(text, raw);
  return item;
}
board.on("move", (event) => log.prepend(eventRow(event)));

mount(
  root,
  board,
  {
    renderList(list) {
      const head = element("header", "list-head");
      // The name announced to screen readers, instead of the header's whole text.
      head.setAttribute("aria-label", list.name ?? list.id);
      const count = element("small", "count", countOf(list.id));
      counts.set(list.id, count);
      head.append(element("h2", "", list.name ?? list.id), count);
      return head;
    },
    renderCard(card) {
      const box = element("article", "card");
      box.setAttribute("aria-label", card.name ?? card.id);
      const at = element("small", "neighbours", neighboursOf(card.id));
      neighbours.set(card.id, at);
      box.append(element("strong", "", card.name ?? card.id), at);
      return box;
    },
  },
  {
    canMove: ({ kind, id, toListId }) =>
      kind === "list" ||
      toListId !== "Doing" ||
      board.listOf(id)?.id === "Doing" ||
      cardIds("Doing").length < DOING_LIMIT,
  },
);
// After every change (a drop too), once `mount` has reconciled (its microtask runs first).
let queued = false;
board.on("change", () => {
  if (queued) return;
  queued = true;
  queueMicrotask(() => {
    queued = false;
    refresh();
  });
});
// For the console: changes made from code, as a server push would.
Object.assign(window, { board });
