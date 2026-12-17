import type { Board } from "@list-picker/core";
import { landed } from "./landed.ts";

/** The engine's keyboard moving; `destroy()` removes its listener. */
export interface Keyboard {
  destroy(): void;
  /** Drops the picked-up card, if any, where it is (a pointer press takes over). */
  drop(): void;
}

/** The cards among the children of `container`, in order. */
function cardsIn(container: Element): HTMLElement[] {
  return [...container.children].filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && child.hasAttribute("data-lp-card"),
  );
}

/**
 * Moves cards with the keyboard (DEC-40), in the drag engine's markup (DEC-38): on a focused card,
 * Space picks it up; ↑ ↓ move it one place in its list; Space drops it. Each step is one Board
 * move, then the card moves and keeps the focus. Nothing is picked up while `pointerBusy()`.
 */
export function createKeyboard<L extends { id: string }, C extends { id: string }>(
  root: HTMLElement,
  board: Board<L, C>,
  pointerBusy: () => boolean,
): Keyboard {
  /** The picked-up card. */
  let grabbed: HTMLElement | undefined;

  function onKeyDown(event: KeyboardEvent): void {
    const focus = event.target;
    // Only on the card itself: its controls keep their keys.
    if (!(focus instanceof HTMLElement) || !root.contains(focus)) return;
    if (event.repeat && event.key === " ") return;
    if (grabbed && !grabbed.isConnected) release(); // removed by other code
    if (!grabbed) {
      const movable =
        focus.hasAttribute("data-lp-card") && focus.parentElement?.hasAttribute("data-lp-cards");
      if (event.key !== " " || !movable || pointerBusy()) return;
      grabbed = focus;
      focus.setAttribute("data-lp-grabbed", "");
    } else if (grabbed !== focus) {
      return;
    } else if (event.key === " ") {
      release();
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      within(grabbed, event.key === "ArrowUp" ? -1 : 1);
    } else {
      return;
    }
    // A handled key does not also scroll the page or press a button.
    event.preventDefault();
  }

  function release(): void {
    grabbed?.removeAttribute("data-lp-grabbed");
    grabbed = undefined;
  }

  /** One place back (`-1`) or forward (`1`) in its list; nothing past either end. */
  function within(card: HTMLElement, by: -1 | 1): void {
    const container = card.parentElement as HTMLElement;
    const cards = cardsIn(container);
    const at = cards.indexOf(card);
    if (by === -1 ? at === 0 : at === cards.length - 1) return;
    // Before the card above, or before the one after the card below (last when there is none).
    place(card, container, by === -1 ? (cards[at - 1] as HTMLElement) : (cards[at + 2] ?? null));
  }

  /**
   * Moves the card on the Board, then its element, before `before` (or last) in `container`, and
   * keeps the focus. If the Board throws, the element follows only when the move happened anyway;
   * the error is rethrown.
   */
  function place(card: HTMLElement, container: HTMLElement, before: HTMLElement | null): void {
    const id = card.getAttribute("data-lp-card") ?? "";
    const listId = container.getAttribute("data-lp-cards") ?? "";
    const beforeId = before?.getAttribute("data-lp-card") ?? null;
    const moveElement = () => {
      if (before) before.before(card);
      else container.append(card);
      // Moving a focused element blurs it (Chrome, GOTCHAS): give the focus back.
      card.focus();
    };
    try {
      board.moveCard(id, listId, beforeId);
    } catch (error) {
      if (landed(board, "card", id, listId, beforeId)) moveElement();
      throw error;
    }
    moveElement();
  }

  root.addEventListener("keydown", onKeyDown);
  return {
    destroy() {
      release();
      root.removeEventListener("keydown", onKeyDown);
    },
    drop: release,
  };
}
