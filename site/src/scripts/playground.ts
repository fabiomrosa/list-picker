// The playground's board: `mount` draws the Board from the Renderers below, in the site's one look
// (src/styles/playground.css). A list's header shows its name and how many cards it holds; a card,
// its name and its neighbours as the Board has them. The Board is on `window.board`: a change made
// there, as a server push would, is drawn too.
import { Board } from "@list-picker/core";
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

/** What depends on position: each list's count, each card's neighbours. */
function refresh(): void {
  for (const list of root.querySelectorAll<HTMLElement>("[data-lp-list]")) {
    const id = list.dataset.lpList as string;
    // During a drag `mount` writes nothing yet: the DOM may still hold what the Board removed.
    if (!board.getList(id)) continue;
    const count = cardIds(id).length;
    const shown = list.querySelector(".count");
    if (shown) shown.textContent = `${count} ${count === 1 ? "card" : "cards"}`;
  }
  for (const card of root.querySelectorAll<HTMLElement>("[data-lp-card]")) {
    const id = card.dataset.lpCard as string;
    const at = board.getCard(id) && board.neighbours(id);
    const shown = card.querySelector(".neighbours");
    if (at && shown)
      shown.textContent = `prev: ${at.prev?.id ?? "null"} · next: ${at.next?.id ?? "null"}`;
  }
}

mount(root, board, {
  renderList(list) {
    const head = element("header", "list-head");
    // The name announced to screen readers, instead of the header's whole text.
    head.setAttribute("aria-label", list.name ?? list.id);
    head.append(element("h2", "", list.name ?? list.id), element("small", "count"));
    return head;
  },
  renderCard(card) {
    const box = element("div", "card");
    box.setAttribute("aria-label", card.name ?? card.id);
    box.append(element("strong", "", card.name ?? card.id), element("small", "neighbours"));
    return box;
  },
});
refresh();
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
