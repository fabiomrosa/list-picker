import type { Board } from "@list-picker/core";
import { createAnnouncer, type Messages } from "./announce.ts";
import { createKeyboard } from "./keyboard.ts";
import { landed } from "./landed.ts";

/** A running drag engine; `destroy()` removes every listener it added. */
export interface Drag {
  destroy(): void;
}

/** What was activated: a card, or a list (by its handle). */
export interface Activation {
  readonly kind: "card" | "list";
  readonly id: string;
}

/** A move the engine is about to show or apply, for `canMove` to allow or refuse. */
export interface ProposedMove {
  readonly kind: "card" | "list";
  readonly id: string;
  /** The list a card would go into; `null` for a list. */
  readonly toListId: string | null;
  /** The card (or list) it would go before; `null` for the end. */
  readonly beforeId: string | null;
}

/** Options of `createDrag` and `mount`. */
export interface DragOptions {
  /**
   * Whether a drop moves the dragged element itself (DEC-38; the default, `true`). `false` is for a
   * renderer that draws from the Snapshot (React, DEC-43): a pointer drop or a keyboard step then
   * only changes the Board and the element stays where it was, for the renderer to move (a keyboard
   * pick-up and the focus follow the item's id to its new element); and a Board change that removes
   * the dragged item, or the list its Placeholder is in, cancels the drag.
   */
  readonly moveElements?: boolean;
  /**
   * The live announcements' texts (DEC-41): each replaces one English default; each pick-up,
   * keyboard step, drop and cancel is announced in an `aria-live` region appended to `body`.
   */
  readonly messages?: Partial<Messages>;
  /**
   * Called on a click on a card or a list's handle that started no drag, and on Enter on a focused
   * one (DEC-42), to open the app's own view of it; not on its controls. Read at each click and
   * Enter, so it may be given or removed after `createDrag` (a getter, say).
   */
  readonly onActivate?: (item: Activation) => void;
  /**
   * Whether an item may go to a place (DEC-42), asked in each frame of a pointer drag before the
   * Placeholder goes there, again at the drop (a refused drop cancels), and before a keyboard step
   * (it skips to the next allowed place): a refused place is never shown or applied. Where the item
   * was picked up is always allowed while it is shown. Synchronous and cheap.
   */
  readonly canMove?: (move: ProposedMove) => boolean;
}

/** How far (px) the pointer must move after a press before the press becomes a drag. */
const THRESHOLD = 4;
/** Auto-scroll: within this many px of a scrollable container's edge… */
const EDGE = 40;
/** …scroll up to this many px per frame, more the closer the pointer is to the edge. */
const MAX_STEP = 20;
const SCROLLS = /auto|scroll/;

/** Pixels to scroll this frame for a pointer `distance` px inside an edge (0 beyond EDGE). */
function speed(distance: number): number {
  return distance < EDGE ? Math.ceil(((EDGE - Math.max(distance, 0)) / EDGE) * MAX_STEP) : 0;
}

/** Where to scroll a container this frame; an axis is absent when it does not move. */
interface ScrollStep {
  readonly element: HTMLElement;
  readonly left?: number;
  readonly top?: number;
}

/** Presses on these start no drag, so controls inside a card or a list keep working. */
const INTERACTIVE = "button, input, select, textarea, a[href], [contenteditable]";

/**
 * What is dragged: a card among the cards of a list container (vertically), or a list among its
 * sibling lists (horizontally, pressed by its handle).
 */
interface Kind {
  readonly attribute: "data-lp-card" | "data-lp-list";
  readonly horizontal: boolean;
}
const CARD: Kind = { attribute: "data-lp-card", horizontal: false };
const LIST: Kind = { attribute: "data-lp-list", horizontal: true };
const name = (kind: Kind) => (kind === LIST ? "list" : "card");

/**
 * Whether `element`'s `name` puts it in a form or a group: a control (a listed one too, which
 * `form.elements` counts), or a form-associated one.
 */
function control(element: Element): boolean {
  const controls = "input, button, select, textarea, details, output, fieldset, object";
  if (element.matches(controls)) return true;
  const defined = customElements.get(element.localName) as { formAssociated?: boolean } | undefined;
  return defined?.formAssociated === true;
}

/** A press on a card or a list's handle, which becomes a drag past the threshold. */
interface Press {
  readonly kind: Kind;
  readonly item: HTMLElement;
  readonly pointerId: number;
  readonly x: number;
  readonly y: number;
  /** The item's own inline `user-select`, and whether it had a `style`, restored at the end. */
  readonly userSelect: string;
  readonly styled: boolean;
}

/**
 * Keeps a press on `item` from selecting text, before the press's own selection starts: in Firefox,
 * once a renderer replaces the item within the release, that selection keeps the next press on a
 * list that scrolls (GOTCHAS). Returns what `selectable` gives back.
 */
function unselectable(item: HTMLElement): Pick<Press, "userSelect" | "styled"> {
  const own = { userSelect: item.style.userSelect, styled: item.hasAttribute("style") };
  item.style.userSelect = "none";
  return own;
}

/** Gives `item` back its own inline `user-select`, and no `style` attribute if it had none. */
function selectable(item: HTMLElement, own: Pick<Press, "userSelect" | "styled">): void {
  item.style.userSelect = own.userSelect;
  if (!own.styled && item.getAttribute("style") === "") item.removeAttribute("style");
}

/** A place among the items of `container`: before an item, or at the end (`before: null`). */
interface Target {
  readonly container: HTMLElement;
  readonly before: HTMLElement | null;
}

/** A drag: the picked-up card or list, its Clone and its Placeholder. */
interface Active {
  readonly kind: Kind;
  readonly item: HTMLElement;
  readonly clone: HTMLElement;
  readonly placeholder: HTMLElement;
  /** The card's own inline `display`, restored at the end. */
  readonly display: string;
  /** Where it was picked up: always an allowed place. */
  readonly origin: Target;
  /** What had the focus in the item at the start, which hiding it took (Chrome, Firefox). */
  readonly focus: HTMLElement | undefined;
}

/**
 * Makes the cards under `root` draggable (DEC-33, DEC-35, DEC-38), in the user's own markup:
 * `[data-lp-card]` elements inside `[data-lp-cards]` list containers, and lists, `[data-lp-list]`
 * elements dragged by a `[data-lp-list-handle]` inside them. A press moved past the threshold picks
 * the item up: it is hidden and marked `data-lp-dragging`, its Clone follows the pointer and a
 * Placeholder shows where it would drop. The release drops it there, on the Board and in the DOM
 * (on the Board alone with `moveElements: false`).
 * A focused card, or a list by its focused handle, also moves with the keyboard (`keyboard.ts`,
 * DEC-40).
 */
export function createDrag<L extends { id: string }, C extends { id: string }>(
  root: HTMLElement,
  board: Board<L, C>,
  options: DragOptions = {},
): Drag {
  const { destroy } = startDrag(root, board, () => {}, options);
  return { destroy };
}

/** `mount`'s view of the engine (not exported from the package). */
export interface MountedDrag extends Drag {
  /** The card or list being dragged, if a drag is active. */
  dragged(): HTMLElement | undefined;
  /** Abandons the active drag, as Esc does. */
  cancel(): void;
  /** Puts `next` in the place of `current`; the focus, a keyboard pick-up and a press follow. */
  replace(current: HTMLElement, next: HTMLElement): void;
  /** Runs `write`, which may move the focused element: it stays focused, and a pick-up stays. */
  keep(write: () => void): void;
}

/** `createDrag`, plus `onEnd`, called each time a drag ends (dropped or abandoned). */
export function startDrag<L extends { id: string }, C extends { id: string }>(
  root: HTMLElement,
  board: Board<L, C>,
  onEnd: () => void,
  options: DragOptions = {},
): MountedDrag {
  const moveElements = options.moveElements !== false;
  /** With `moveElements: false`, the Board `change` listener of the active drag. */
  let unfollow: (() => void) | undefined;
  let press: Press | undefined;
  let active: Active | undefined;
  /** Where the drop under way asked the Board to put the item: `end()` checks it landed there. */
  let landing: { listId: string; beforeId: string | null } | undefined;
  /** The latest pointer position, read once per animation frame. */
  let pointerAt = { x: 0, y: 0 };
  let frame: number | undefined;
  // A pointer drag and a keyboard move never run at once.
  const announcer = createAnnouncer(root, board, options.messages);
  const { canMove } = options;
  /** The latest press became a drag: the click that ends it is swallowed. */
  let dragged = false;
  /** What the latest press in `root` was on, if a card or a list's handle. */
  let pressedOn: { kind: Kind; item: HTMLElement } | undefined;
  const keyboard = createKeyboard(
    root,
    board,
    () => press !== undefined,
    announcer.say,
    activate,
    canMove,
    moveElements,
  );

  /** The list (by its handle) or the card a press on `target` would drag, if any. */
  function pressed(target: Element): { kind: Kind; item: HTMLElement } | undefined {
    const handle = target.closest("[data-lp-list-handle]");
    const list = handle?.closest<HTMLElement>("[data-lp-list]");
    const [kind, item] = list
      ? [LIST, list]
      : [CARD, target.closest<HTMLElement>("[data-lp-card]")];
    // Only inside `root`: a `root` that is itself a list never moves.
    if (!item || item === root || !root.contains(item)) return undefined;
    const control = target.closest(INTERACTIVE);
    // A control inside the item keeps working; an item or a handle that is itself one still drags.
    if (control && item.contains(control) && control !== item && control !== handle) {
      return undefined;
    }
    return { kind, item };
  }

  function onPointerDown(event: PointerEvent): void {
    keyboard.drop();
    // One pointer at a time, its main button only.
    if (press || event.button !== 0 || !(event.target instanceof Element)) return;
    const what = pressed(event.target);
    if (!what) return;
    const { item } = what;
    const { clientX: x, clientY: y, pointerId } = event;
    press = { ...what, pointerId, x, y, ...unselectable(item) };
    // Captured from the press, so the release comes back here even outside `root`; the browser
    // releases it at the release, `end()` before it.
    try {
      item.setPointerCapture(event.pointerId);
    } catch {
      // An inactive pointer (synthetic events): the root listeners still see bubbling events.
    }
    root.addEventListener("pointermove", onPointerMove);
    root.addEventListener("pointerup", onPointerEnd);
    root.addEventListener("pointercancel", onPointerEnd);
  }

  function onPointerMove(event: PointerEvent): void {
    if (!press || event.pointerId !== press.pointerId) return;
    pointerAt = { x: event.clientX, y: event.clientY };
    if (!active) {
      if (Math.hypot(pointerAt.x - press.x, pointerAt.y - press.y) <= THRESHOLD) return;
      // Removed since the press (`mount` follows the Board until a drag starts): nothing to drag.
      if (!press.item.isConnected) {
        end();
        return;
      }
      active = start(press.kind, press.item);
      dragged = true;
      // A drag's press activates nothing, even if no click follows to clear it (Chrome sends none).
      pressedOn = undefined;
      // No renderer of ours follows the Board here: the engine does, during the drag.
      if (!moveElements) unfollow = board.on("change", cancelIfGone);
      // Only during a drag (AGENTS: no document listener outside one).
      document.addEventListener("keydown", onKeyDown, true);
      // Last: a user's message that throws leaves a drag Esc still cancels.
      announcer.say("pickUp", name(press.kind), press.item);
    }
    // Only store the pointer here; the DOM is written once per frame (no layout thrashing).
    frame ??= requestAnimationFrame(update);
  }

  /**
   * Once per frame: reads what is under the pointer, then writes (no layout read after a write):
   * the Clone moves by the pointer's offset from the press, the Placeholder to the drop target.
   */
  function update(): void {
    frame = undefined;
    if (!press || !active) return;
    const under = document.elementFromPoint(pointerAt.x, pointerAt.y);
    const target = dropTarget(active, under);
    const steps = scrollSteps(under);
    // Asked before any write, so a rule that reads layout forces none.
    const ok = target !== undefined && allowed(active, target);
    // The `translate` property, not `transform`: it applies before an author's `rotate` or
    // `scale`, which would otherwise turn the offset too and pull the Clone off the pointer.
    active.clone.style.translate = `${pointerAt.x - press.x}px ${pointerAt.y - press.y}px`;
    if (target && ok) place(active, target);
    // After the Placeholder: written before, it would be undone by scroll anchoring (GOTCHAS).
    for (const { element, left, top } of steps) {
      if (left !== undefined) element.scrollLeft = left;
      if (top !== undefined) element.scrollTop = top;
    }
    // Keep scrolling while the pointer rests near an edge; the Placeholder retargets each frame.
    if (steps.length > 0) frame = requestAnimationFrame(update);
  }

  /**
   * For each scrollable container around the pointer (from the element under it up to `root`), how
   * far to scroll this frame: within EDGE px of an edge, faster closer to it. Read in the frame's
   * read phase; an axis already at its limit stays put, so the frames stop.
   */
  function scrollSteps(under: Element | null): ScrollStep[] {
    if (!under || !root.contains(under)) return [];
    const steps: ScrollStep[] = [];
    for (let el: Element | null = under; el; el = el === root ? null : el.parentElement) {
      if (!(el instanceof HTMLElement)) continue;
      const style = getComputedStyle(el);
      const canY = SCROLLS.test(style.overflowY) && el.scrollHeight > el.clientHeight;
      const canX = SCROLLS.test(style.overflowX) && el.scrollWidth > el.clientWidth;
      if (!canX && !canY) continue;
      // Only the visible part counts: a list cut off by the window scrolls at the window's edge.
      const rect = el.getBoundingClientRect();
      const top = Math.max(rect.top, 0);
      const bottom = Math.min(rect.bottom, window.innerHeight);
      const left = Math.max(rect.left, 0);
      const right = Math.min(rect.right, window.innerWidth);
      const dy = canY ? speed(bottom - pointerAt.y) - speed(pointerAt.y - top) : 0;
      const dx = canX ? speed(right - pointerAt.x) - speed(pointerAt.x - left) : 0;
      const step: { element: HTMLElement; left?: number; top?: number } = { element: el };
      // 1 px short of the far end counts as there: zoomed pages have fractional offsets.
      if (
        dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : dy < 0 && el.scrollTop > 0
      ) {
        step.top = el.scrollTop + dy;
      }
      if (
        dx > 0 ? el.scrollLeft + el.clientWidth < el.scrollWidth - 1 : dx < 0 && el.scrollLeft > 0
      ) {
        step.left = el.scrollLeft + dx;
      }
      if (step.top !== undefined || step.left !== undefined) steps.push(step);
    }
    return steps;
  }

  /**
   * Where the Placeholder belongs: among the items of its container (for a card, the list
   * container under the pointer, directly or through a card or the Placeholder, else the list
   * `column` finds; for a list, its own parent), before the first item whose middle (vertical for
   * cards, horizontal for lists) is past the pointer, or at the end. Gaps between items follow the
   * same rule, so the Placeholder never jumps while crossing them. `undefined` outside: it stays.
   */
  function dropTarget(drag: Active, under: Element | null): Target | undefined {
    if (!under || !root.contains(under)) return undefined;
    const over = under.closest<HTMLElement>("[data-lp-cards]");
    const container = drag.kind === LIST ? drag.placeholder.parentElement : (over ?? column(under));
    if (!container || !root.contains(container)) return undefined;
    // A list the Board no longer holds, still shown while `mount` waits for the drag to end.
    if (drag.kind === CARD && !board.getList(container.getAttribute("data-lp-cards") ?? "")) {
      return undefined;
    }
    // Below a list (not over its cards): its end, even past a card its scrolling cuts off.
    if (drag.kind === CARD && !over && pointerAt.y > container.getBoundingClientRect().bottom) {
      return { container, before: null };
    }
    const { attribute, horizontal } = drag.kind;
    for (const item of container.querySelectorAll<HTMLElement>(`:scope > [${attribute}]`)) {
      if (item === drag.item) continue;
      const rect = item.getBoundingClientRect();
      const middle = horizontal ? rect.left + rect.width / 2 : rect.top + rect.height / 2;
      if ((horizontal ? pointerAt.x : pointerAt.y) < middle) return { container, before: item };
    }
    return { container, before: null };
  }

  /** `canMove`'s answer; if it throws, the drag ends first, so no drag outlives the error. */
  function ask(move: ProposedMove): boolean {
    try {
      return canMove?.(move) ?? true;
    } catch (error) {
      cancel();
      throw error;
    }
  }

  /** Whether `canMove` lets the dragged item go to `target` (its origin always may). */
  function allowed({ kind, item, origin }: Active, { container, before }: Target): boolean {
    if (!canMove || (container === origin.container && before === origin.before)) return true;
    return ask({
      kind: name(kind),
      id: item.getAttribute(kind.attribute) ?? "",
      toListId: kind === LIST ? null : container.getAttribute("data-lp-cards"),
      beforeId: before?.getAttribute(kind.attribute) ?? null,
    });
  }

  /**
   * Off every list container: the list under the pointer (over its header), else the nearest list
   * above the pointer in its column (below a short list, on the board's background), so stacked
   * or wrapped lists pick the right one.
   */
  function column(under: Element): HTMLElement | null {
    const own = under.closest("[data-lp-list]")?.querySelector<HTMLElement>("[data-lp-cards]");
    if (own && root.contains(own)) return own;
    let nearest: { container: HTMLElement; top: number } | undefined;
    for (const container of root.querySelectorAll<HTMLElement>("[data-lp-cards]")) {
      const { left, right, top } = (
        container.closest("[data-lp-list]") ?? container
      ).getBoundingClientRect();
      const inColumn = pointerAt.x >= left && pointerAt.x <= right && top <= pointerAt.y;
      if (inColumn && (!nearest || top > nearest.top)) nearest = { container, top };
    }
    return nearest?.container ?? null;
  }

  /** Moves the Placeholder to `target`, writing the DOM only when its place changes. */
  function place({ placeholder, item, clone }: Active, { container, before }: Target): void {
    // The hidden card and the Clone may sit next to it in the DOM: look through them.
    let next = placeholder.nextElementSibling;
    while (next === item || next === clone) next = next.nextElementSibling;
    if (placeholder.parentElement === container && next === before) return;
    if (before) before.before(placeholder);
    else container.append(placeholder);
  }

  /** Reads the item's box once, then shows its Clone and holds its place (DEC-33). */
  function start(kind: Kind, item: HTMLElement): Active {
    const rect = item.getBoundingClientRect();
    const { margin } = getComputedStyle(item);

    const clone = item.cloneNode(true) as HTMLElement;
    clone.removeAttribute("id");
    for (const withId of clone.querySelectorAll("[id]")) withId.removeAttribute("id");
    // Its controls nameless, out of the item's groups and forms: a checked radio button would
    // uncheck the item's, an open `<details>` would close itself, a named control would send twice.
    // An icon that draws by its `name` keeps it. No form owner either (`form` naming no form): a
    // form-associated element whose value is a FormData sends it whatever its `name`.
    for (const copy of [clone, ...clone.querySelectorAll("*")]) {
      if (!control(copy)) continue;
      copy.removeAttribute("name");
      copy.setAttribute("form", "");
    }
    clone.removeAttribute(kind.attribute);
    clone.setAttribute("data-lp-clone", "");
    // A picture of the item, which is hidden meanwhile: its copied controls are not reachable.
    clone.inert = true;
    clone.setAttribute("aria-hidden", "true");
    Object.assign(clone.style, {
      position: "fixed",
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      margin: "0",
      boxSizing: "border-box",
      // Or `elementFromPoint` finds the Clone instead of what is under it.
      pointerEvents: "none",
    });

    const placeholder = document.createElement(item.tagName);
    placeholder.setAttribute("data-lp-placeholder", "");
    // An empty place: never focused nor announced, even when its tag is a control's.
    placeholder.inert = true;
    placeholder.setAttribute("aria-hidden", "true");
    // Inert still counts in a form: no submit button (its default, for Enter) nor a text field.
    if (placeholder instanceof HTMLButtonElement || placeholder instanceof HTMLInputElement) {
      placeholder.type = "button";
    }
    // A form-associated element may set its value as it is made: the Placeholder has no form
    // owner either.
    if (control(placeholder)) placeholder.setAttribute("form", "");
    Object.assign(placeholder.style, {
      // A card's: its height, and the width of the list it is in, like any card there (a list
      // with a scrollbar is narrower), stretched even in a flex column that doesn't stretch its
      // items. A list's: its width and height.
      width: kind.horizontal ? `${rect.width}px` : "",
      alignSelf: kind.horizontal ? "" : "stretch",
      height: `${rect.height}px`,
      margin,
      boxSizing: "border-box",
      flex: "none",
    });

    const display = item.style.display;
    const focused = document.activeElement;
    const focus = focused instanceof HTMLElement && item.contains(focused) ? focused : undefined;
    let after = item.nextElementSibling;
    while (after && !after.hasAttribute(kind.attribute)) after = after.nextElementSibling;
    const origin = {
      container: item.parentElement as HTMLElement,
      before: after as HTMLElement | null,
    };
    item.before(placeholder);
    // Inline, so it wins over the author's `display` rules; restored at the end.
    item.style.display = "none";
    item.setAttribute("data-lp-dragging", "");
    // Inside `root`, so the author's descendant selectors still style it.
    root.append(clone);
    return { kind, item, clone, placeholder, display, origin, focus };
  }

  /**
   * Esc abandons the drag: everything goes back, nothing moves. Caught in the capture phase and
   * stopped there, so no other Esc handler of the page (a dialog's) also runs. The item gets back
   * the focus its hiding took, so the repeats of Esc held down come to `root`, which keeps them
   * too (this listener ends with the drag).
   */
  function onKeyDown(event: KeyboardEvent): void {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    event.preventDefault();
    const item = active?.item;
    const focus = active?.focus;
    keyboard.escaped();
    try {
      cancel();
    } finally {
      // Only what the hiding took: the focus on `body`, or still in the item (WebKit).
      const now = document.activeElement;
      if (now === document.body || (now && item?.contains(now)))
        focus?.focus({ preventScroll: true });
    }
  }

  /** Ends the press or drag without a move, announcing an abandoned drag. */
  function cancel(): void {
    const ended = active;
    end();
    if (ended) announcer.say("cancel", name(ended.kind), ended.item);
  }

  /** The release drops; a cancelled pointer (`pointercancel`) abandons the drag like Esc. */
  function onPointerEnd(event: PointerEvent): void {
    if (!press || event.pointerId !== press.pointerId) return;
    if (event.type !== "pointerup" || !active) {
      cancel();
      return;
    }
    // A move whose frame has not run yet (a quick flick; WebKit can fire the moves and the
    // release in one frame) still counts: run that frame now, then drop where it points.
    if (frame !== undefined) {
      cancelAnimationFrame(frame);
      update();
    }
    drop(active);
  }

  /**
   * Applies the drop (DEC-38): the item goes before the Placeholder's next item, or last (a card
   * into the Placeholder's list), then takes the Placeholder's place in the DOM (unless
   * `moveElements: false`). If the Board refuses the move, the item stays where it was; either way
   * an error is rethrown.
   */
  function drop({ kind, item, placeholder }: Active): void {
    // Missing attributes become "", which the Board refuses like any unknown id.
    const id = item.getAttribute(kind.attribute) ?? "";
    const listId = placeholder.parentElement?.getAttribute("data-lp-cards") ?? "";
    let next = placeholder.nextElementSibling;
    // Past the Clone, and what the Board does not hold there: the DOM may lag behind a change made
    // during the drag. The item itself may come next (dropped where it was): the Board then
    // moves nothing.
    while (next && !holds(kind, next, listId)) next = next.nextElementSibling;
    const beforeId = next?.getAttribute(kind.attribute) ?? null;
    // Asked again with what is applied: the Board or the rule may have changed since it was shown.
    const toListId = kind === LIST ? null : listId;
    if (canMove && !ask({ kind: name(kind), id, toListId, beforeId })) {
      cancel();
      return;
    }
    landing = { listId, beforeId };
    try {
      if (kind === LIST) board.moveList(id, beforeId);
      else board.moveCard(id, listId, beforeId);
    } catch (error) {
      // A listener may throw after the Board has moved the item: `end()` keeps the DOM in step.
      const moved = landed(board, name(kind), id, listId, beforeId);
      end();
      announcer.say(moved ? "drop" : "cancel", name(kind), item);
      throw error;
    }
    end();
    announcer.say("drop", name(kind), item);
  }

  /** `moveElements: false`: a drag whose item, or whose Placeholder's list, left the Board ends. */
  function cancelIfGone(): void {
    if (!active) return;
    const { kind, item, placeholder } = active;
    const id = item.getAttribute(kind.attribute) ?? "";
    const listId = placeholder.parentElement?.getAttribute("data-lp-cards") ?? "";
    const there =
      kind === LIST
        ? board.getList(id) !== undefined
        : board.getCard(id) !== undefined && board.getList(listId) !== undefined;
    if (!there) cancel();
  }

  /** Whether `element` is an item the Board holds (for a card, in list `listId`). */
  function holds(kind: Kind, element: Element, listId: string): boolean {
    const id = element.getAttribute(kind.attribute) ?? "";
    return kind === LIST ? board.getList(id) !== undefined : board.listOf(id)?.id === listId;
  }

  /** Ends the press or drag: removes the Clone and the Placeholder, shows the item as it was. */
  function end(): void {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    root.removeEventListener("pointermove", onPointerMove);
    root.removeEventListener("pointerup", onPointerEnd);
    root.removeEventListener("pointercancel", onPointerEnd);
    if (active) {
      unfollow?.();
      unfollow = undefined;
      document.removeEventListener("keydown", onKeyDown, true);
      const { kind, item, clone, placeholder } = active;
      clone.remove();
      // A drop the Board took puts the item in its place, even after a listener's `destroy()`.
      const id = item.getAttribute(kind.attribute) ?? "";
      const moved = landing && landed(board, name(kind), id, landing.listId, landing.beforeId);
      if (moved && moveElements) placeholder.replaceWith(item);
      else placeholder.remove();
      item.style.display = active.display;
      item.removeAttribute("data-lp-dragging");
    }
    // Esc and `destroy()` end it before the release, which would give the capture back.
    if (press?.item.hasPointerCapture(press.pointerId)) {
      press.item.releasePointerCapture(press.pointerId);
    }
    if (press) selectable(press.item, press);
    const ended = active;
    press = undefined;
    active = undefined;
    landing = undefined;
    if (ended) onEnd();
  }

  /**
   * Every press in `root`, even one a control stops from bubbling: a click after it is its own,
   * not the one ending the last drag.
   */
  function onPressCapture(event: PointerEvent): void {
    dragged = false;
    pressedOn = event.target instanceof Element ? pressed(event.target) : undefined;
  }

  /**
   * A key in `root` with no press under way: the next click is the key's, not the one ending the
   * last drag (Firefox's click from Enter on a link has `detail` 1, as a pointer's).
   */
  function onKeyCapture(): void {
    if (!press) dragged = false;
  }

  /** First of every click in `root` (capture): the one ending a drag goes no further (GOTCHAS). */
  function onClickCapture(event: MouseEvent): void {
    // A keyboard's click (`detail` 0 on a control in Chrome and WebKit) never ends a drag.
    if (!dragged || event.detail === 0) return;
    dragged = false;
    event.stopPropagation();
    event.preventDefault();
  }

  /** Calls the options' `onActivate`, read now: whether there was one. */
  function activate(kind: "card" | "list", id: string): boolean {
    const { onActivate } = options;
    if (!onActivate) return false; // a plain-JS caller's `null` too
    onActivate({ kind, id });
    return true;
  }

  /** A click on a card or a list's handle (not on its controls) activates it. */
  function onClick(event: MouseEvent): void {
    if (!(event.target instanceof Element)) return;
    // A list pressed by its handle holds the pointer capture, so the click comes to the list.
    const what =
      pressed(event.target) ?? (pressedOn?.item === event.target ? pressedOn : undefined);
    pressedOn = undefined; // one click per press
    if (what) {
      activate(name(what.kind), what.item.getAttribute(what.kind.attribute) ?? "");
    }
  }

  /** Firefox starts its own drag of a link or an image under a press: never one of ours. */
  function onDragStart(event: DragEvent): void {
    if (press) event.preventDefault();
  }

  root.addEventListener("pointerdown", onPressCapture, true);
  root.addEventListener("pointerdown", onPointerDown);
  root.addEventListener("keydown", onKeyCapture, true);
  root.addEventListener("click", onClickCapture, true);
  root.addEventListener("click", onClick);
  root.addEventListener("dragstart", onDragStart);
  return {
    destroy() {
      end();
      keyboard.destroy();
      announcer.destroy();
      root.removeEventListener("pointerdown", onPressCapture, true);
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("keydown", onKeyCapture, true);
      root.removeEventListener("click", onClickCapture, true);
      root.removeEventListener("click", onClick);
      root.removeEventListener("dragstart", onDragStart);
    },
    dragged: () => active?.item,
    cancel,
    keep: keyboard.keep,
    replace(current, next) {
      keyboard.replace(current, next);
      // A press not yet a drag (`mount` writes until one starts) goes on from the new element.
      if (press?.item !== current) return;
      selectable(current, press);
      press = { ...press, item: next, ...unselectable(next) };
      try {
        next.setPointerCapture(press.pointerId);
      } catch {
        // An inactive pointer (synthetic events), as at the press.
      }
    },
  };
}
