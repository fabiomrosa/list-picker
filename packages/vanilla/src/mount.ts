import type { Board } from "@list-picker/core";
import { createDrag, type DragOptions } from "./drag.ts";

/** A mounted Board; `destroy()` removes the containers, with the elements, and every listener. */
export interface Mount {
  destroy(): void;
}

/** The user's Renderers (DEC-32): each returns the element of one list's header or one card. */
export interface Renderers<L, C> {
  renderList(list: L): HTMLElement;
  renderCard(card: C): HTMLElement;
}

/**
 * Draws `board` into `root` from the user's Renderers, in the markup the drag engine reads (DEC-38,
 * DEC-39): per list a `[data-lp-list]` holding its header (`[data-lp-list-handle]`) and a
 * `[data-lp-cards]` container of its cards (`[data-lp-card]`), each the Renderer's own element,
 * focusable unless it set a `tabindex`. Every Renderer runs, and its result is checked, before
 * anything is written: one that fails writes nothing. Then the Board is dragged (`createDrag`).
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

  const drawn = board.snapshot().lists.map(({ list, cards }) => ({
    id: list.id,
    header: checked(renderers.renderList(list), list.id),
    cards: cards.map((card) => ({
      id: card.id,
      element: checked(renderers.renderCard(card), card.id),
    })),
  }));
  const containers = drawn.map(({ id, header, cards }) => {
    header.setAttribute("data-lp-list-handle", "");
    // Focusable, for moving with the keyboard (DEC-40).
    if (!header.hasAttribute("tabindex")) header.tabIndex = 0;
    const container = document.createElement("div");
    container.setAttribute("data-lp-list", id);
    const cardsContainer = document.createElement("div");
    cardsContainer.setAttribute("data-lp-cards", id);
    for (const { id: cardId, element } of cards) {
      element.setAttribute("data-lp-card", cardId);
      if (!element.hasAttribute("tabindex")) element.tabIndex = 0;
      cardsContainer.append(element);
    }
    container.append(header, cardsContainer);
    return container;
  });
  root.append(...containers);
  const drag = createDrag(root, board, options);
  return {
    destroy() {
      drag.destroy();
      for (const container of containers) container.remove();
    },
  };
}
