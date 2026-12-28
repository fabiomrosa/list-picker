import type { Board } from "@list-picker/core";
import type { Announcer } from "./announce.ts";
import type { ProposedMove } from "./drag.ts";
import { landed } from "./landed.ts";

/** The engine's keyboard moving; `destroy()` removes its listener. */
export interface Keyboard {
  destroy(): void;
  /** Drops the picked-up item, if any, where it is (a pointer press takes over). */
  drop(): void;
  /** Takes the repeats of an Esc the engine took elsewhere (a pointer drag's), Esc held down. */
  escaped(): void;
  /** Puts `next` in the place of `current`; the focus and a pick-up of `current` move to `next`. */
  replace(current: HTMLElement, next: HTMLElement): void;
  /** Runs `write`, which may move the focused element: it stays focused, and a pick-up stays. */
  keep(write: () => void): void;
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
  readonly id: string;
  readonly item: HTMLElement;
  readonly focus: HTMLElement;
  readonly container: HTMLElement;
  readonly before: HTMLElement | null;
  /** The same place by id: the list it was picked up in (`null` for a list), the item after it. */
  readonly origin: { readonly listId: string | null; readonly beforeId: string | null };
}

/** The buttons the browser clicks on Enter (an `<input>` one too). */
const BUTTON =
  "button, input[type=submit], input[type=reset], input[type=image], input[type=button]";

/** The id of an item of `kind`, or `null` for none. */
const idOf = (kind: Kind, item: Element | null) => item?.getAttribute(ATTRIBUTE[kind]) ?? null;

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
 * focus leaving drops it. Each step is one Board move, then the element moves and the focus stays;
 * with `moveElements: false`, the renderer moves it, and the steps go by the Board's order.
 * Nothing is picked up while `pointerBusy()`.
 */
export function createKeyboard<L extends { id: string }, C extends { id: string }>(
  root: HTMLElement,
  board: Board<L, C>,
  pointerBusy: () => boolean,
  say: Announcer["say"],
  /** Activates an item (DEC-42): whether the options have an `onActivate`. */
  activate: (kind: Kind, id: string) => boolean,
  canMove?: (move: ProposedMove) => boolean,
  moveElements = true,
): Keyboard {
  let grab: Grab | undefined;
  /**
   * `moveElements: false` (DEC-43): a step only moves the Board and the renderer draws it, maybe
   * with new elements; while an item is picked up, this finds its element again by id after each
   * redraw and puts the pick-up and the focus back on it.
   */
  const observer = moveElements ? undefined : new MutationObserver(() => follow());
  /** Set by a step of ours until the next key or focus decision: only then is a focus on body a redraw's. */
  let stepped = false;
  /** A focus decision waiting for the renderer (`moveElements: false`); cleared by `release()`. */
  let decision: ReturnType<typeof setTimeout> | undefined;
  /** A drop's refocus (Esc, Space) waiting for the renderer (`moveElements: false`). */
  let refocus: ReturnType<typeof setTimeout> | undefined;
  /** Its second try, a frame later, for a renderer drawing in a timer or a frame of its own. */
  let refocusFrame: number | undefined;
  /** Set while the focused item moves: Chrome blurs an element moved in the DOM (GOTCHAS). */
  let moving = false;
  /**
   * Set by an Esc the engine took, until its release or the next key in `root` that is not its
   * repeat: Esc held down, its repeats are the engine's too (a page's Esc handler would close a
   * dialog under it).
   */
  let escaping = false;

  /** The card or the list (by its handle) that `focus` would move, if any. */
  function movable(focus: HTMLElement): Omit<Grab, "before" | "origin" | "id"> | undefined {
    if (focus.hasAttribute(ATTRIBUTE.card) && focus.parentElement?.hasAttribute("data-lp-cards")) {
      return { kind: "card", item: focus, focus, container: focus.parentElement };
    }
    const list = focus.hasAttribute("data-lp-list-handle")
      ? focus.closest<HTMLElement>(`[${ATTRIBUTE.list}]`)
      : null;
    // Only inside `root`: a `root` that is itself a list never moves.
    if (!list?.parentElement || list === root || !root.contains(list)) return undefined;
    return { kind: "list", item: list, focus, container: list.parentElement };
  }

  function onKeyDown(event: KeyboardEvent): void {
    const focus = event.target;
    // Only on the card or the handle itself: their controls keep their keys.
    if (!(focus instanceof HTMLElement) || !root.contains(focus)) return;
    if (escaping && event.repeat && event.key === "Escape") {
      event.stopPropagation();
      event.preventDefault();
      return;
    }
    escaping = false;
    if (event.repeat && (event.key === " " || event.key === "Enter")) {
      // Held down on a card or a handle: no click again (a button's, a link's), no page scroll.
      if (movable(focus)) event.preventDefault();
      return;
    }
    if (!moveElements) {
      follow();
      stepped = false;
    }
    if (grab && !grab.focus.isConnected) release(); // removed by other code, or its handle
    const held = grab;
    if (event.key === "Enter") {
      // Enter activates (DEC-42); it never picks up or drops (DEC-40, amended).
      // Picked up, nothing: not even the browser's click on a card that is a button or a link.
      if (held) {
        if (held.focus === focus) event.preventDefault();
        return;
      }
      const what = movable(focus);
      if (!what || pointerBusy()) return;
      // A card that is itself a link or a button: the browser's own click, which activates it as a
      // pointer's does (drag.ts' `onClick`), and follows the link, submits or resets. Not a
      // handle: a pointer's click goes to its list (the pointer capture), so Enter clicks no
      // button handle either, with or without `onActivate`.
      const button = focus.matches(BUTTON);
      if (what.kind === "card" && (button || focus.matches("a[href]"))) return;
      if (activate(what.kind, what.item.getAttribute(ATTRIBUTE[what.kind]) ?? "") || button) {
        event.preventDefault();
      }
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
      if (!moveElements) refocusOnceDrawn(held.kind, held.id, held.focus);
      say("drop", held.kind, held.item);
    } else if (event.key === "Escape") {
      // The engine's alone, even if `back` throws: no other Esc handler, nor the browser's action.
      event.stopPropagation();
      event.preventDefault();
      escaping = true;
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

  function pick(what: Omit<Grab, "before" | "origin" | "id">): void {
    const items = itemsIn(what.container, what.kind);
    const before = items[items.indexOf(what.item) + 1] ?? null;
    const id = idOf(what.kind, what.item) ?? "";
    // `moveElements: false`: from the Board, as the renderer may not have drawn the last drop yet.
    const here = moveElements ? undefined : where(what.kind, id);
    const origin = here
      ? { listId: here.listId, beforeId: here.ids[here.at + 1] ?? null }
      : {
          listId: what.kind === "card" ? what.container.getAttribute("data-lp-cards") : null,
          beforeId: idOf(what.kind, before),
        };
    grab = { ...what, id, before, origin };
    what.item.setAttribute("data-lp-grabbed", "");
    root.addEventListener("focusout", onFocusOut);
    observer?.observe(root, { childList: true, subtree: true });
    say("pickUp", what.kind, what.item); // last, so a message that throws leaves a full pick-up
  }

  function release(): void {
    if (!grab) return;
    grab.item.removeAttribute("data-lp-grabbed");
    grab = undefined;
    root.removeEventListener("focusout", onFocusOut);
    observer?.disconnect();
    clearTimeout(decision);
    decision = undefined;
  }

  /** The element the renderer draws for an item, by id, and what takes its focus (a list's handle). */
  function drawn(kind: Kind, id: string) {
    const item = [...root.querySelectorAll<HTMLElement>(`[${ATTRIBUTE[kind]}]`)].find(
      (element) => element.getAttribute(ATTRIBUTE[kind]) === id,
    );
    const focus =
      kind === "card" ? item : item?.querySelector<HTMLElement>("[data-lp-list-handle]");
    return { item, focus };
  }

  /** `moveElements: false`: the pick-up's elements, found again by id after a redraw; the focus too. */
  function follow(): void {
    if (!grab) return;
    const { item, focus } = drawn(grab.kind, grab.id);
    if (!item?.parentElement || !focus) {
      // Gone from the Board, and from the page (WebKit fires no `focusout` for a removal): the
      // pick-up ends, so the item added back later takes no focus. Not drawn yet: a redraw may.
      const { kind, id } = grab;
      const kept = kind === "card" ? board.getCard(id) : board.getList(id);
      if (!grab.focus.isConnected && kept === undefined) release();
      return;
    }
    if (item !== grab.item) {
      grab.item.removeAttribute("data-lp-grabbed");
      item.setAttribute("data-lp-grabbed", "");
    }
    // Taken back only from body, after our own step or once the element that held it is gone (a
    // redraw, ours or a Board change from outside); body otherwise is a click away, which drops
    // the item, and a control inside it keeps its focus.
    const lost = document.activeElement === document.body && (stepped || !grab.focus.isConnected);
    grab = { ...grab, item, focus };
    if (lost && document.activeElement !== focus) focus.focus();
    if (document.activeElement === focus) stepped = false; // back on it: the redraw is over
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
    if (moveElements) {
      const { kind, item } = grab as Grab;
      release();
      say("drop", kind, item);
      return;
    }
    // A redraw that replaced or moved the focused element blurs it too (Chrome): decide once the
    // renderer and `follow` are done; only a focus that really left drops the item.
    clearTimeout(decision);
    decision = setTimeout(() => {
      decision = undefined;
      follow();
      stepped = false;
      if (!grab || grab.focus.contains(document.activeElement)) return;
      const { kind, item } = grab;
      release();
      say("drop", kind, item);
    }, 0);
  }

  /**
   * Whether `canMove` lets the picked-up item go before `beforeId` (or last) in list `toListId`
   * (`null` for a list); where it was picked up always may.
   */
  function allowed({ kind, id, origin }: Grab, toListId: string | null, beforeId: string | null) {
    const home = toListId === origin.listId && beforeId === origin.beforeId;
    return !canMove || home || canMove({ kind, id, toListId, beforeId });
  }

  /**
   * `moveElements: false`: the ids of list `listId`'s cards (of the lists, `null`; of their card
   * containers, `"data-lp-cards"`) that the page draws, in the Board's order: the renderer may not
   * have drawn the last step yet, and an item it doesn't draw (a filtered view) is no place.
   */
  function siblings(
    listId: string | null,
    attribute: string = listId === null ? ATTRIBUTE.list : ATTRIBUTE.card,
  ): string[] {
    const drawnIds = new Set(
      [...root.querySelectorAll(`[${attribute}]`)].map((e) => e.getAttribute(attribute)),
    );
    const all = listId === null ? board.lists() : board.cards(listId);
    return [...all].map((value) => value.id).filter((value) => drawnIds.has(value));
  }

  /** `moveElements: false`: where the item is among the drawn ids, if on the Board and drawn. */
  function where(kind: Kind, id: string) {
    const listId = kind === "card" ? board.listOf(id)?.id : null;
    if (listId === undefined) return undefined;
    const ids = siblings(listId);
    const at = ids.indexOf(id);
    return at === -1 ? undefined : { listId, ids, at };
  }

  /** The places one back (`-1`) or forward (`1`) from `at` among `count` items, then further. */
  function* places(at: number, by: -1 | 1, count: number): Generator<number> {
    // Before items[at - 1], items[at - 2]… going back; before items[at + 2]… (or last) forward.
    for (let k = by === -1 ? at - 1 : at + 2; by === -1 ? k >= 0 : k <= count; k += by) yield k;
  }

  /**
   * One place back (`-1`) or forward (`1`) among its siblings, or further to the first place
   * `canMove` allows; nothing past either end.
   */
  function within(held: Grab, by: -1 | 1): void {
    const { kind, id, item, focus } = held;
    if (!moveElements) {
      const here = where(kind, id);
      if (!here) return;
      const { listId, ids, at } = here;
      for (const k of places(at, by, ids.length)) {
        const beforeId = ids[k] ?? null;
        if (allowed(held, listId, beforeId)) {
          byId(kind, id, item, listId ?? "", beforeId, "move");
          return;
        }
      }
      return;
    }
    const container = item.parentElement as HTMLElement;
    const listId = kind === "card" ? container.getAttribute("data-lp-cards") : null;
    const items = itemsIn(container, kind);
    for (const k of places(items.indexOf(item), by, items.length)) {
      const before = items[k] ?? null;
      if (allowed(held, listId, idOf(kind, before))) {
        place(kind, item, focus, container, before);
        return;
      }
    }
  }

  /**
   * A card to the same position (or the end) in the previous (`-1`) or next (`1`) list, or the
   * first list beyond it that `canMove` allows there.
   */
  function across(held: Grab, by: -1 | 1): void {
    const { id, item, focus } = held;
    if (!moveElements) {
      const here = where("card", id);
      const lists = siblings(null, "data-lp-cards");
      const from = lists.indexOf(here?.listId ?? "");
      if (!here || from === -1) return;
      for (let i = from + by; i >= 0 && i < lists.length; i += by) {
        const to = lists[i] as string;
        const beforeId = siblings(to)[here.at] ?? null;
        if (allowed(held, to, beforeId)) {
          byId("card", id, item, to, beforeId, "move");
          return;
        }
      }
      return;
    }
    const from = item.parentElement as HTMLElement;
    const at = itemsIn(from, "card").indexOf(item);
    const lists = [...root.querySelectorAll<HTMLElement>("[data-lp-cards]")];
    for (let i = lists.indexOf(from) + by; i >= 0 && i < lists.length; i += by) {
      const to = lists[i] as HTMLElement;
      const before = itemsIn(to, "card")[at] ?? null;
      if (allowed(held, to.getAttribute("data-lp-cards"), idOf("card", before))) {
        place("card", item, focus, to, before);
        return;
      }
    }
  }

  /** Drops it back where it was picked up, at the end if the item after it has left that place. */
  function back({ kind, id, item, focus, container, before, origin }: Grab): void {
    release();
    if (!moveElements) {
      // By id, on the Board alone (the renderer draws it); at the end if the item after it left.
      const listId = origin.listId ?? "";
      if (kind === "card" && !board.getList(listId)) {
        say("cancel", kind, item);
        return;
      }
      const next = origin.beforeId;
      const stays =
        next !== null &&
        (kind === "card" ? board.listOf(next)?.id === listId : board.getList(next) !== undefined);
      // Dropped, so not followed: set before the move, so a `destroy()` from a listener clears it,
      // and a listener's throw still refocuses.
      refocusOnceDrawn(kind, id, focus);
      byId(kind, id, item, listId, stays ? next : null, "cancel");
      return;
    }
    if (container.isConnected) {
      const at = before?.parentElement === container ? before : null;
      place(kind, item, focus, container, at, "cancel");
    } else {
      say("cancel", kind, item);
    }
  }

  /**
   * `moveElements: false`, a dropped item: once the renderer has drawn it, the focus goes back on
   * it, unless the user has put the focus somewhere else meanwhile.
   */
  function refocusOnceDrawn(kind: Kind, id: string, focus: HTMLElement): void {
    clearTimeout(refocus);
    if (refocusFrame !== undefined) cancelAnimationFrame(refocusFrame);
    const refocusDrawn = () => {
      const active = document.activeElement;
      if (active !== document.body && active !== focus) return;
      const drawnFocus = drawn(kind, id).focus;
      if (drawnFocus !== active) drawnFocus?.focus();
    };
    // Tried again a frame later: a renderer drawing in a timer or a frame of its own (zoneless
    // Angular in WebKit) does so after this timer, and may move or replace the focused element.
    refocus = setTimeout(() => {
      refocus = undefined;
      refocusDrawn();
      refocusFrame = requestAnimationFrame(() => {
        refocusFrame = undefined;
        refocusDrawn();
      });
    }, 0);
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

  /**
   * `moveElements: false`: one Board move, announced; the renderer draws it and `follow` refocuses.
   */
  function byId(
    kind: Kind,
    id: string,
    item: HTMLElement,
    listId: string,
    beforeId: string | null,
    event: "move" | "cancel",
  ): void {
    stepped = true;
    try {
      if (kind === "list") board.moveList(id, beforeId);
      else board.moveCard(id, listId, beforeId);
    } catch (error) {
      // Announced only if the Board moved it anyway (a listener threw after the move).
      if (landed(board, kind, id, listId, beforeId)) say(event, kind, item);
      throw error;
    }
    say(event, kind, item);
  }

  /** Esc released: the repeats of a later Esc, pressed outside `root`, are the page's. */
  function onKeyUp(event: KeyboardEvent): void {
    if (event.key === "Escape") escaping = false;
  }

  root.addEventListener("keydown", onKeyDown);
  root.addEventListener("keyup", onKeyUp);
  return {
    destroy() {
      release();
      clearTimeout(refocus);
      if (refocusFrame !== undefined) cancelAnimationFrame(refocusFrame);
      root.removeEventListener("keydown", onKeyDown);
      root.removeEventListener("keyup", onKeyUp);
    },
    drop: release,
    escaped() {
      escaping = true;
    },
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
    keep(write) {
      const focused = document.activeElement;
      moving = true;
      try {
        write();
      } finally {
        moving = false;
      }
      // Moving a focused element blurs it (Chrome, GOTCHAS): give the focus back.
      if (focused instanceof HTMLElement && focused !== document.activeElement) focused.focus();
    },
  };
}
