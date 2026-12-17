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
 * Space picks it up; ↑ ↓ move it one place in its list, ← → to the same position (or the end) in
 * the neighbouring list; Space drops it; Esc moves it back to where it was picked up; the focus
 * leaving drops it. Each step is one Board move, then the card moves and keeps the focus. Nothing
 * is picked up while `pointerBusy()`.
 */
export function createKeyboard<L extends { id: string }, C extends { id: string }>(
  root: HTMLElement,
  board: Board<L, C>,
  pointerBusy: () => boolean,
): Keyboard {
  /** The picked-up card. */
  let grabbed: HTMLElement | undefined;
  /** Where it was picked up: its list container and the card after it. */
  let origin: { container: HTMLElement; before: HTMLElement | null } | undefined;
  /** Set while the focused card moves: Chrome blurs an element moved in the DOM (GOTCHAS). */
  let moving = false;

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
      pick(focus);
    } else if (grabbed !== focus) {
      return;
    } else if (event.key === " ") {
      release();
    } else if (event.key === "Escape") {
      back(grabbed);
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      within(grabbed, event.key === "ArrowUp" ? -1 : 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      across(grabbed, event.key === "ArrowLeft" ? -1 : 1);
    } else {
      return;
    }
    // A handled key does not also scroll the page or press a button.
    event.preventDefault();
  }

  function pick(card: HTMLElement): void {
    const cards = cardsIn(card.parentElement as HTMLElement);
    origin = {
      container: card.parentElement as HTMLElement,
      before: cards[cards.indexOf(card) + 1] ?? null,
    };
    grabbed = card;
    card.setAttribute("data-lp-grabbed", "");
    root.addEventListener("focusout", onFocusOut);
  }

  function release(): void {
    if (!grabbed) return;
    grabbed.removeAttribute("data-lp-grabbed");
    grabbed = undefined;
    origin = undefined;
    root.removeEventListener("focusout", onFocusOut);
  }

  /**
   * The focus leaving the picked-up card drops it where it is; its own moves don't count, nor the
   * focus going to a control inside it.
   */
  function onFocusOut(event: FocusEvent): void {
    // From the card or from a control inside it: either way the focus leaves through the card.
    if (moving || !grabbed || !(event.target instanceof Node) || !grabbed.contains(event.target)) {
      return;
    }
    if (event.relatedTarget instanceof Node && grabbed.contains(event.relatedTarget)) return;
    release();
  }

  /** A card to the same position (or the end) in the previous (`-1`) or next (`1`) list. */
  function across(card: HTMLElement, by: -1 | 1): void {
    const from = card.parentElement as HTMLElement;
    const lists = [...root.querySelectorAll<HTMLElement>("[data-lp-cards]")];
    const to = lists[lists.indexOf(from) + by];
    if (!to) return;
    place(card, to, cardsIn(to)[cardsIn(from).indexOf(card)] ?? null);
  }

  /** Drops it back where it was picked up, at the end if the card after it has left that list. */
  function back(card: HTMLElement): void {
    const { container, before } = origin as { container: HTMLElement; before: HTMLElement | null };
    release();
    if (container.isConnected) {
      place(card, container, before?.parentElement === container ? before : null);
    }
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
      moving = true;
      try {
        if (before) before.before(card);
        else container.append(card);
      } finally {
        moving = false;
      }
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
