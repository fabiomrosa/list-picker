// The playground's board: `mount` draws the Board from the Renderers below, in the site's one look
// (src/styles/playground.css). A list's header shows its name and how many cards it holds; a card,
// its name and its neighbours as the Board has them. Doing holds 3 cards (`canMove`). Forms add,
// move and remove through the Board's API, saying each call or the library's error; a click or
// Enter renames a card in a dialog, a list in place (`onActivate`). Each `move` event is logged as
// it comes, and the `change` events counted. The Board is on `window.board`: a change made there,
// as a server push would, is drawn too.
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
  fillForms();
  for (const [id, shown] of counts) {
    if (board.getList(id)) shown.textContent = countOf(id);
    else counts.delete(id);
  }
  for (const [id, shown] of neighbours) {
    if (board.getCard(id)) shown.textContent = neighboursOf(id);
    else neighbours.delete(id);
  }
}

// The forms. Each call goes through `attempt`: the call said in the status line, or the library's
// error in the alert.
const byId = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
const status = byId("status");
const error = byId("error");
const forms = {
  addList: byId<HTMLFormElement>("add-list"),
  addCard: byId<HTMLFormElement>("add-card"),
  move: byId<HTMLFormElement>("move-card"),
  remove: byId<HTMLFormElement>("remove"),
};
const field = <E extends Element = HTMLSelectElement>(form: HTMLFormElement, name: string) =>
  form.elements.namedItem(name) as unknown as E;
const listIds = () => [...board.lists()].map((list) => list.id);

/** Runs a Board call from the page and says it, or shows its error if it throws. */
let errorFrame = 0;
function attempt(said: string, act: () => void): boolean {
  cancelAnimationFrame(errorFrame); // a later call wins over an error not shown yet
  error.textContent = "";
  try {
    act();
    status.textContent = said;
    return true;
  } catch (e) {
    // Cleared, then set a frame later: the same error twice is still announced (`role="alert"`).
    status.textContent = "";
    const message = (e as Error).message;
    errorFrame = requestAnimationFrame(() => {
      error.textContent = message;
    });
    return false;
  }
}

/** Refills a select with `empty` (if any), then `ids`, keeping the choice while it exists. */
function fill(select: HTMLSelectElement, ids: string[], empty: string | null): void {
  const chosen = select.value;
  select.replaceChildren(...(empty === null ? [] : [new Option(empty, "")]));
  for (const id of ids) select.append(new Option(id, id));
  if (ids.includes(chosen) || (chosen === "" && empty !== null)) select.value = chosen;
}
function fillForms(): void {
  const lists = listIds();
  const cards = lists.flatMap(cardIds);
  fill(field(forms.addList, "before"), lists, "(end)");
  for (const form of [forms.addCard, forms.move]) {
    const to = field(form, "list");
    fill(to, lists, null);
    fill(field(form, "before"), to.value ? cardIds(to.value) : [], "(end)");
  }
  fill(field(forms.move, "card"), cards, null);
  // Lists and cards apart: a card may share a list's id. Each value says its kind.
  const remove = field(forms.remove, "id");
  const chosen = remove.value;
  const group = (label: string, kind: string, ids: string[]) => {
    const made = Object.assign(document.createElement("optgroup"), { label });
    made.append(...ids.map((id) => new Option(id, `${kind}:${id}`)));
    return made;
  };
  remove.replaceChildren(group("Lists", "list", lists), group("Cards", "card", cards));
  if ([...remove.options].some((option) => option.value === chosen)) remove.value = chosen;
}
for (const form of [forms.addCard, forms.move])
  field(form, "list").addEventListener("change", fillForms);

/** On submit, `act` with the form's values; an added id's field is emptied once it worked. */
function submit(form: HTMLFormElement, act: (value: (name: string) => string | null) => boolean) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = (name: string) => field<HTMLInputElement>(form, name).value.trim() || null;
    const id = form.elements.namedItem("id");
    // An id of spaces only is none: refused here, not added as `null`.
    if (id instanceof HTMLInputElement && !value("id")) return;
    if (act(value) && id instanceof HTMLInputElement) id.value = "";
  });
}
submit(forms.addList, (value) => {
  const id = value("id") as string;
  const before = value("before");
  return attempt(`addList ${id}, before ${before ?? "(end)"}`, () => board.addList({ id }, before));
});
submit(forms.addCard, (value) => {
  const id = value("id") as string;
  const [list, before] = [value("list") as string, value("before")];
  return attempt(`addCard ${id} to ${list}, before ${before ?? "(end)"}`, () =>
    board.addCard(list, { id }, before),
  );
});
submit(forms.move, (value) => {
  const [id, list, before] = [value("card") as string, value("list") as string, value("before")];
  return attempt(`moveCard ${id} to ${list}, before ${before ?? "(end)"}`, () =>
    board.moveCard(id, list, before),
  );
});
submit(forms.remove, (value) => {
  const [kind, id] = (value("id") ?? "").split(/:(.*)/s) as [string, string];
  return kind === "list"
    ? attempt(`removeList ${id}`, () => board.removeList(id))
    : attempt(`removeCard ${id}`, () => board.removeCard(id));
});

// A card's dialog: "Save" closes it with its value, and the new name goes to the Board (`mount`
// redraws the card, keeping its focus).
const opened = byId<HTMLDialogElement>("opened");
const nameField = field<HTMLInputElement>(opened.querySelector("form") as HTMLFormElement, "name");
let openedCard: string | undefined;
// The repeats of the Enter that opened it (held down on the card) don't submit it through "Save".
opened.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && event.repeat) event.preventDefault();
});
opened.addEventListener("close", () => {
  const card = openedCard === undefined ? undefined : board.getCard(openedCard);
  const name = nameField.value.trim();
  if (opened.returnValue === "save" && card && name && name !== (card.name ?? card.id))
    attempt(`updateCard ${card.id}: ${name}`, () => board.updateCard({ ...card, name }));
});

/** A list's name, edited in place: Enter or leaving saves, Esc cancels. */
function editName(id: string): void {
  const handle = root.querySelector<HTMLElement>(
    `[data-lp-list="${CSS.escape(id)}"] [data-lp-list-handle]`,
  );
  const title = handle?.querySelector("h2");
  const start = board.getList(id);
  if (!handle || !title || !start) return;
  const input = Object.assign(document.createElement("input"), { value: start.name ?? id });
  input.setAttribute("aria-label", `Name of list ${id}`);
  let done = false;
  /** Saves or cancels; `back` returns the focus to the list (Enter, Esc), not when it left. */
  const finish = (save: boolean, back: boolean) => {
    // The Board changed or removed the list meanwhile (its redraw blurs this field before taking
    // it out): that change wins.
    if (done || !input.isConnected || board.getList(id) !== start) return;
    done = true;
    const name = input.value.trim();
    if (save && name && name !== (start.name ?? id)) {
      attempt(`updateList ${id}: ${name}`, () => board.updateList({ ...start, name }));
    } else {
      input.replaceWith(title);
      if (back) handle.focus();
    }
  };
  input.addEventListener("keydown", (event) => {
    // Not the repeats of the Enter that opened it (held down on the list's name).
    if (event.key === "Enter" && !event.repeat) finish(true, true);
    if (event.key === "Escape") finish(false, true);
  });
  input.addEventListener("blur", () => finish(true, false));
  title.replaceWith(input);
  input.select();
}

/** What an app does on `onActivate`: a list's name is edited in place; a card opens its dialog. */
function open({ kind, id }: { kind: "card" | "list"; id: string }): void {
  if (kind === "list") {
    editName(id);
    return;
  }
  const card = board.getCard(id);
  openedCard = id;
  (opened.querySelector("p") as HTMLElement).textContent = `Opened card ${card?.name ?? id}`;
  nameField.value = card?.name ?? id;
  opened.returnValue = "";
  opened.showModal();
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
    onActivate: open,
    canMove: ({ kind, id, toListId }) =>
      kind === "list" ||
      toListId !== "Doing" ||
      board.listOf(id)?.id === "Doing" ||
      cardIds("Doing").length < DOING_LIMIT,
  },
);
fillForms();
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
