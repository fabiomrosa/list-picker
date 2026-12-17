import type { Board } from "@list-picker/core";

/** A running drag engine; `destroy()` removes every listener it added. */
export interface Drag {
  destroy(): void;
}

/** How far (px) the pointer must move after a press before the press becomes a drag. */
const THRESHOLD = 4;

/** A press on a card, which becomes a drag past the threshold. */
interface Press {
  readonly item: HTMLElement;
  readonly pointerId: number;
  readonly x: number;
  readonly y: number;
}

/** A drag: the picked-up card, its Clone and its Placeholder. */
interface Active {
  readonly item: HTMLElement;
  readonly clone: HTMLElement;
  readonly placeholder: HTMLElement;
  /** The card's own inline `display`, restored at the end. */
  readonly display: string;
}

/**
 * Makes the cards under `root` draggable (DEC-33, DEC-35, DEC-38), in the user's own markup:
 * `[data-lp-card]` elements inside `[data-lp-cards]` list containers. A press moved past the
 * threshold picks the card up until the release: it is hidden and marked `data-lp-dragging`, its
 * Clone shows over it and a Placeholder holds its place.
 */
export function createDrag<L extends { id: string }, C extends { id: string }>(
  root: HTMLElement,
  // biome-ignore lint/correctness/noUnusedFunctionParameters: the drop moves the card on it (L8.6)
  board: Board<L, C>,
): Drag {
  let press: Press | undefined;
  let active: Active | undefined;

  function onPointerDown(event: PointerEvent): void {
    if (press || !(event.target instanceof Element)) return;
    const item = event.target.closest<HTMLElement>("[data-lp-card]");
    if (!item || !root.contains(item)) return;
    press = { item, pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    // Captured from the press, so the release comes back here even outside `root`; the browser
    // releases it at the release.
    try {
      item.setPointerCapture(event.pointerId);
    } catch {
      // An inactive pointer (synthetic events): the root listeners still see bubbling events.
    }
    root.addEventListener("pointermove", onPointerMove);
    root.addEventListener("pointerup", onPointerEnd);
  }

  function onPointerMove(event: PointerEvent): void {
    if (!press || event.pointerId !== press.pointerId || active) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) <= THRESHOLD) return;
    active = start(press.item);
  }

  /** Reads the card's box once, then shows its Clone and holds its place (DEC-33). */
  function start(item: HTMLElement): Active {
    const rect = item.getBoundingClientRect();
    const { margin } = getComputedStyle(item);

    const clone = item.cloneNode(true) as HTMLElement;
    clone.removeAttribute("id");
    for (const withId of clone.querySelectorAll("[id]")) withId.removeAttribute("id");
    clone.removeAttribute("data-lp-card");
    clone.setAttribute("data-lp-clone", "");
    // A picture of the card, which is hidden meanwhile: its copied controls are not reachable.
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
    Object.assign(placeholder.style, {
      // The card's height, and the width of the list it is in, like any card there (a list with
      // a scrollbar is narrower); stretched even in a flex column that doesn't stretch its items.
      alignSelf: "stretch",
      height: `${rect.height}px`,
      margin,
      boxSizing: "border-box",
      flex: "none",
    });

    const display = item.style.display;
    item.before(placeholder);
    // Inline, so it wins over the author's `display` rules; restored at the end.
    item.style.display = "none";
    item.setAttribute("data-lp-dragging", "");
    // Inside `root`, so the author's descendant selectors still style it.
    root.append(clone);
    return { item, clone, placeholder, display };
  }

  function onPointerEnd(event: PointerEvent): void {
    if (press && event.pointerId === press.pointerId) end();
  }

  /** Ends the press or drag: removes the Clone and the Placeholder and shows the card, as it was. */
  function end(): void {
    root.removeEventListener("pointermove", onPointerMove);
    root.removeEventListener("pointerup", onPointerEnd);
    if (active) {
      active.clone.remove();
      active.placeholder.remove();
      active.item.style.display = active.display;
      active.item.removeAttribute("data-lp-dragging");
    }
    press = undefined;
    active = undefined;
  }

  root.addEventListener("pointerdown", onPointerDown);
  return {
    destroy() {
      end();
      root.removeEventListener("pointerdown", onPointerDown);
    },
  };
}
