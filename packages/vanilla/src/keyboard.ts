import type { Board } from "@list-picker/core";
import type { Announcer } from "./announce.ts";
import { landed } from "./landed.ts";

/** The engine's keyboard moving; `destroy()` removes its listener. */
export interface Keyboard {
  destroy(): void;
  /** Drops the picked-up item, if any, where it is (a pointer press takes over). */
  drop(): void;
  /** Puts `next` in the place of `current`; the focus and a pick-up of `current` move to `next`. */
  replace(current: HTMLElement, next: HTMLElement): void;
}

/**
 * What moves: a card (focused itself) among the cards of its list container, or a list (focused
 * by its handle) among its sibling lists.
 */
type Kind = "card" | "list";
const ATTRIBUTE = { card: "data-lp-card", list: "data-lp-list" } as const;

/**
 * A picked-up item, what holds the focus, and where it was picked up (its container, the item
 * after it).
 */
interface Grab {
  readonly kind: Kind;
  readonly item: HTMLElement;
  readonly focus: HTMLElement;
  readonly container: HTMLElement;
  readonly before: HTMLElement | null;
}

/** The items of `kind` among the children of `container`, in order. */
function itemsIn(container: Element, kind: Kind): HTMLElement[] {
  return [...container.children].filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && child.hasAttribute(ATTRIBUTE[kind]),
  );
}

/**
 * Moves cards and lists with the keyboard (DEC-40), in the drag engine's markup (DEC-38): on a
 * focused card, or a list's focused `[data-lp-list-handle]`, Space picks it up; a card's ↑ ↓ move
 * it one place in its list and ← → to the same position (or the end) in the neighbouring list; a
 * list's ← → move it one place; Space drops it; Esc moves it back to where it was picked up; the
 * focus leaving drops it. Each step is one Board move, then the element moves and the focus stays.
 * Nothing is picked up while `pointerBusy()`.
 */
export function createKeyboard<L extends { id: string }, C extends { id: string }>(
  root: HTMLElement,
  board: Board<L, C>,
  pointerBusy: () => boolean,
  say: Announcer["say"],
  activate?: (kind: Kind, id: string) => void,
): Keyboard {
  let grab: Grab | undefined;
  /** Set while the focused item moves: Chrome blurs an element moved in the DOM (GOTCHAS). */
  let moving = false;

  /** The card or the list (by its handle) that `focus` would move, if any. */
  function movable(focus: HTMLElement): Omit<Grab, "before"> | undefined {
    if (focus.hasAttribute(ATTRIBUTE.card) && focus.parentElement?.hasAttribute("data-lp-cards")) {
      return { kind: "card", item: focus, focus, container: focus.parentElement };
    }
    const list = focus.hasAttribute("data-lp-list-handle")
      ? focus.closest<HTMLElement>(`[${ATTRIBUTE.list}]`)
      : null;
    if (!list?.parentElement || !root.contains(list)) return undefined;
    return { kind: "list", item: list, focus, container: list.parentElement };
  }

  function onKeyDown(event: KeyboardEvent): void {
    const focus = event.target;
    // Only on the card or the handle itself: their controls keep their keys.
    if (!(focus instanceof HTMLElement) || !root.contains(focus)) return;
    if (event.repeat && (event.key === " " || event.key === "Enter")) return;
    if (grab && !grab.focus.isConnected) release(); // removed by other code, or its handle
    const held = grab;
    if (event.key === "Enter") {
      // Enter activates (DEC-42); it never picks up or drops (DEC-40, amended).
      const what = held ? undefined : movable(focus);
      if (!what || !activate || pointerBusy()) return;
      activate(what.kind, what.item.getAttribute(ATTRIBUTE[what.kind]) ?? "");
      event.preventDefault();
      return;
    }
    const horizontal = event.key === "ArrowLeft" || event.key === "ArrowRight";
    const vertical = event.key === "ArrowUp" || event.key === "ArrowDown";
    const by = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
    if (!held) {
      const what = movable(focus);
      if (event.key !== " " || !what || pointerBusy()) return;
      pick(what);
    } else if (held.focus !== focus) {
      return;
    } else if (event.key === " ") {
      release();
      say("drop", held.kind, held.item);
    } else if (event.key === "Escape") {
      back(held);
    } else if (horizontal && held.kind === "card") {
      across(held, by);
    } else if (horizontal || (vertical && held.kind === "card")) {
      within(held, by);
    } else {
      return;
    }
    // A handled key does not also scroll the page or press a button.
    event.preventDefault();
  }

  function pick(what: Omit<Grab, "before">): void {
    const items = itemsIn(what.container, what.kind);
    grab = { ...what, before: items[items.indexOf(what.item) + 1] ?? null };
    what.item.setAttribute("data-lp-grabbed", "");
    root.addEventListener("focusout", onFocusOut);
    say("pickUp", what.kind, what.item); // last, so a message that throws leaves a full pick-up
  }

  function release(): void {
    if (!grab) return;
    grab.item.removeAttribute("data-lp-grabbed");
    grab = undefined;
    root.removeEventListener("focusout", onFocusOut);
  }

  /**
   * The focus leaving what holds it (the card, or a list's handle) drops the item where it is; its
   * own moves don't count, nor the focus going to a control inside it.
   */
  function onFocusOut(event: FocusEvent): void {
    const focus = grab?.focus;
    // From it or from a control inside it: either way the focus leaves through it.
    if (moving || !focus || !(event.target instanceof Node) || !focus.contains(event.target)) {
      return;
    }
    if (event.relatedTarget instanceof Node && focus.contains(event.relatedTarget)) return;
    const { kind, item } = grab as Grab;
    release();
    say("drop", kind, item);
  }

  /** One place back (`-1`) or forward (`1`) among its siblings; nothing past either end. */
  function within({ kind, item, focus }: Grab, by: -1 | 1): void {
    const container = item.parentElement as HTMLElement;
    const items = itemsIn(container, kind);
    const at = items.indexOf(item);
    if (by === -1 ? at === 0 : at === items.length - 1) return;
    // Before the item before it, or before the one after the next (last when there is none).
    const before = by === -1 ? (items[at - 1] as HTMLElement) : (items[at + 2] ?? null);
    place(kind, item, focus, container, before);
  }

  /** A card to the same position (or the end) in the previous (`-1`) or next (`1`) list. */
  function across({ item, focus }: Grab, by: -1 | 1): void {
    const from = item.parentElement as HTMLElement;
    const lists = [...root.querySelectorAll<HTMLElement>("[data-lp-cards]")];
    const to = lists[lists.indexOf(from) + by];
    if (!to) return;
    const at = itemsIn(from, "card").indexOf(item);
    place("card", item, focus, to, itemsIn(to, "card")[at] ?? null);
  }

  /** Drops it back where it was picked up, at the end if the item after it has left that place. */
  function back({ kind, item, focus, container, before }: Grab): void {
    release();
    if (container.isConnected) {
      const at = before?.parentElement === container ? before : null;
      place(kind, item, focus, container, at, "cancel");
    } else {
      say("cancel", kind, item);
    }
  }

  /**
   * Moves the item on the Board, then its element, before `before` (or last) in `container`, keeps
   * the focus and announces `event`. If the Board throws, the element follows (and is announced)
   * only when the move happened anyway; the error is rethrown.
   */
  function place(
    kind: Kind,
    item: HTMLElement,
    focus: HTMLElement,
    container: HTMLElement,
    before: HTMLElement | null,
    event: "move" | "cancel" = "move",
  ): void {
    const id = item.getAttribute(ATTRIBUTE[kind]) ?? "";
    const listId = kind === "card" ? (container.getAttribute("data-lp-cards") ?? "") : "";
    const beforeId = before?.getAttribute(ATTRIBUTE[kind]) ?? null;
    const moveElement = () => {
      moving = true;
      try {
        if (before) before.before(item);
        else container.append(item);
      } finally {
        moving = false;
      }
      // Moving a focused element blurs it (Chrome, GOTCHAS): give the focus back.
      focus.focus();
      say(event, kind, item);
    };
    try {
      if (kind === "list") board.moveList(id, beforeId);
      else board.moveCard(id, listId, beforeId);
    } catch (error) {
      if (landed(board, kind, id, listId, beforeId)) moveElement();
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
    replace(current, next) {
      const focused = current.contains(document.activeElement);
      moving = true;
      try {
        current.replaceWith(next);
      } finally {
        moving = false;
      }
      if (grab) {
        const swap = (element: HTMLElement) => (element === current ? next : element);
        const { item, focus, before } = grab;
        grab = { ...grab, item: swap(item), focus: swap(focus), before: before && swap(before) };
        if (item === current) {
          current.removeAttribute("data-lp-grabbed");
          next.setAttribute("data-lp-grabbed", "");
        }
      }
      if (focused) next.focus();
    },
  };
}
