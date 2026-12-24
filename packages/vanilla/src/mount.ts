import type { Board } from "@list-picker/core";
import { type DragOptions, startDrag } from "./drag.ts";

/** A mounted Board; `destroy()` removes the containers, with the elements, and every listener. */
export interface Mount {
  destroy(): void;
}

/** The user's Renderers (DEC-32): each returns the element of one list's header or one card. */
export interface Renderers<L, C> {
  renderList(list: L): HTMLElement;
  renderCard(card: C): HTMLElement;
}

/** A mounted list's containers: its own (`[data-lp-list]`) and its cards' (`[data-lp-cards]`). */
interface ListElements {
  readonly container: HTMLElement;
  readonly cards: HTMLElement;
}

/** The positions in `sequence` of a longest strictly increasing run of its values 0 or more. */
function longestIncreasing(sequence: readonly number[]): Set<number> {
  /** `ends[k]`: the position of the smallest value ending a run of length k + 1. */
  const ends: number[] = [];
  const before = new Map<number, number>();
  sequence.forEach((value, position) => {
    if (value < 0) return;
    let low = 0;
    let high = ends.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((sequence[ends[middle] as number] as number) < value) low = middle + 1;
      else high = middle;
    }
    if (low > 0) before.set(position, ends[low - 1] as number);
    ends[low] = position;
  });
  const run = new Set<number>();
  for (let position = ends.at(-1); position !== undefined; position = before.get(position)) {
    run.add(position);
  }
  return run;
}

/**
 * Puts `items` in this order among the children of `parent` that carry `attribute`, keeping the
 * longest run already in order and moving only the rest; other children (the user's, the Clone,
 * the Placeholder) stay put.
 */
function arrange(parent: HTMLElement, items: readonly HTMLElement[], attribute: string): void {
  const current = new Map<Element, number>();
  for (const child of parent.children) {
    if (child.hasAttribute(attribute)) current.set(child, current.size);
  }
  const kept = longestIncreasing(items.map((item) => current.get(item) ?? -1));
  let previous: HTMLElement | null = null;
  for (const [position, item] of items.entries()) {
    if (!kept.has(position)) {
      const first = parent.querySelector(`:scope > [${attribute}]`);
      if (previous) previous.after(item);
      else if (first) first.before(item);
      else parent.append(item);
    }
    previous = item;
  }
}

/**
 * Draws `board` into `root` from the user's Renderers, in the markup the drag engine reads (DEC-38,
 * DEC-39): per list a `[data-lp-list]` holding its header (`[data-lp-list-handle]`) and a
 * `[data-lp-cards]` container of its cards (`[data-lp-card]`), each the Renderer's own element,
 * focusable unless it set a `tabindex`. Then it follows the Board by id: on each change a Renderer
 * runs only for a new list or card, or a value that is another object than the one it drew (its new
 * element takes the old one's place), every result checked before anything is written; the DOM
 * writes follow in a microtask (after a drop's own write), or once an active drag ends (one whose
 * item, or Placeholder's list, leaves the Board is abandoned), moving only what is out of place. A
 * Renderer's error reaches the caller of the Board operation, and nothing is written until a later
 * change renders every item.
 */
export function mount<L extends { id: string }, C extends { id: string }>(
  root: HTMLElement,
  board: Board<L, C>,
  renderers: Renderers<L, C>,
  options: DragOptions = {},
): Mount {
  if (!(root instanceof HTMLElement)) throw new Error("list-picker: mount needs a root element");
  // Weak: a removed element is not kept alive just to refuse it if it comes back.
  const seen = new WeakSet<object>();
  /** The Renderer's result for `id`: a new element, not in the document, not given before. */
  const checked = (element: unknown, id: string): HTMLElement => {
    if (!(element instanceof HTMLElement) || element.isConnected || seen.has(element)) {
      throw new Error(`list-picker: the Renderer of "${id}" must return a new, detached element`);
    }
    seen.add(element);
    return element;
  };
  /** The Renderers' elements by id, kept as soon as rendered so none renders twice. */
  const headers = new Map<string, HTMLElement>();
  const cards = new Map<string, HTMLElement>();
  const lists = new Map<string, ListElements>();
  /** The value each element was drawn from: another value draws it again. */
  const drawn = new WeakMap<HTMLElement, unknown>();
  /** A newer element for an id (key) and the one the DOM may still hold for it, until a write. */
  const replaced = new Map<HTMLElement, HTMLElement>();

  /** Runs the Renderers for every list and card not drawn yet, or drawn from another value. */
  function render(): void {
    for (const { list, cards: listCards } of board.snapshot().lists) {
      draw(headers, list, renderers.renderList, "data-lp-list-handle", "");
      for (const card of listCards)
        draw(cards, card, renderers.renderCard, "data-lp-card", card.id);
    }
  }

  /**
   * The element of `value` in `elements`: the one drawn from this very value, or the Renderer's new
   * one, marked with `attribute` and focusable (DEC-40) while still detached (no document write);
   * a new element for a kept id takes the old one's place at the next write.
   */
  function draw<T extends { id: string }>(
    elements: Map<string, HTMLElement>,
    value: T,
    renderer: (value: T) => HTMLElement,
    attribute: string,
    mark: string,
  ): void {
    const current = elements.get(value.id);
    if (current && drawn.get(current) === value) return;
    const element = checked(renderer(value), value.id);
    element.setAttribute(attribute, mark);
    if (!element.hasAttribute("tabindex")) element.tabIndex = 0;
    drawn.set(element, value);
    elements.set(value.id, element);
    if (current) {
      replaced.set(element, replaced.get(current) ?? current);
      replaced.delete(current);
    }
  }

  /** Brings the DOM in line with the Board's Snapshot, writing only what differs. */
  function write(): void {
    const snapshot = board.snapshot().lists;
    // A changed value's new element takes the old one's place (the focus, a keyboard pick-up and
    // a press follow it); an item added since the last write has no old one in the DOM. Each entry
    // leaves before its replace, so a change made during it (a focus listener's) replaces `next`.
    for (const [next, current] of replaced) {
      replaced.delete(next);
      if (current.isConnected) drag.replace(current, next);
    }
    const listIds = new Set(snapshot.map(({ list }) => list.id));
    const cardIds = new Set(snapshot.flatMap((entry) => entry.cards.map((card) => card.id)));
    for (const id of headers.keys()) {
      if (listIds.has(id)) continue;
      lists.get(id)?.container.remove();
      lists.delete(id);
      headers.delete(id);
    }
    for (const [id, element] of cards) {
      if (cardIds.has(id)) continue;
      element.remove();
      cards.delete(id);
    }
    for (const { list } of snapshot) {
      if (!lists.has(list.id)) {
        const header = headers.get(list.id) as HTMLElement;
        const container = document.createElement("div");
        container.setAttribute("data-lp-list", list.id);
        const cardsContainer = document.createElement("div");
        cardsContainer.setAttribute("data-lp-cards", list.id);
        container.append(header, cardsContainer);
        lists.set(list.id, { container, cards: cardsContainer });
      }
    }
    const elementsOf = (id: string) => lists.get(id) as ListElements;
    // A move made outside the engine may move the focused card, or a picked-up one (DEC-30).
    drag.keep(() => {
      arrange(
        root,
        snapshot.map(({ list }) => elementsOf(list.id).container),
        "data-lp-list",
      );
      for (const { list, cards: listCards } of snapshot) {
        const elements = listCards.map((card) => cards.get(card.id) as HTMLElement);
        arrange(elementsOf(list.id).cards, elements, "data-lp-card");
      }
    });
  }

  // Before the engine starts: a Renderer's error leaves nothing of it behind.
  render();
  let queued = false;
  /** A Renderer failed on the latest change: write nothing until a later change renders all. */
  let failed = false;
  /** A write found a drag active: it runs when the drag ends. */
  let waiting = false;
  let destroyed = false;
  // The writes wait for the change's own writes (a drop's), once per tick, and for a drag's end.
  const schedule = () => {
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      if (destroyed || failed) return;
      waiting = drag.dragged() !== undefined;
      if (!waiting) write();
    });
  };
  const drag = startDrag(
    root,
    board,
    () => {
      if (waiting) schedule();
    },
    options,
  );
  write();
  /**
   * Whether the active drag can still drop: its card or list, and the list its Placeholder is in,
   * are still on the Board.
   */
  const droppable = (item: HTMLElement) => {
    const card = item.getAttribute("data-lp-card");
    if (card === null) return board.getList(item.getAttribute("data-lp-list") ?? "") !== undefined;
    const into = root.querySelector("[data-lp-placeholder]")?.closest("[data-lp-cards]");
    return (
      board.getCard(card) !== undefined &&
      board.getList(into?.getAttribute("data-lp-cards") ?? "") !== undefined
    );
  };
  // The Renderers run in the listener, so their errors reach the caller of the Board operation.
  const unsubscribe = board.on("change", () => {
    const dragged = drag.dragged();
    try {
      if (dragged && !droppable(dragged)) drag.cancel();
    } finally {
      // Even if the cancel's announcement throws (a user's message), the DOM follows the Board.
      failed = true;
      render();
      failed = false;
      schedule();
    }
  });
  return {
    destroy() {
      destroyed = true;
      unsubscribe();
      drag.destroy();
      for (const { container } of lists.values()) container.remove();
    },
  };
}
