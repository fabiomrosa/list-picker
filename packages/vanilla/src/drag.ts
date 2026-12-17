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
  /** The latest pointer position, read once per animation frame. */
  let pointerAt = { x: 0, y: 0 };
  let frame: number | undefined;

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
    if (!press || event.pointerId !== press.pointerId) return;
    pointerAt = { x: event.clientX, y: event.clientY };
    if (!active) {
      if (Math.hypot(pointerAt.x - press.x, pointerAt.y - press.y) <= THRESHOLD) return;
      active = start(press.item);
    }
    // Only store the pointer here; the DOM is written once per frame (no layout thrashing).
    frame ??= requestAnimationFrame(update);
  }

  /** Once per frame: moves the Clone by the pointer's offset from the press. */
  function update(): void {
    frame = undefined;
    if (!press || !active) return;
    // The `translate` property, not `transform`: it applies before an author's `rotate` or
    // `scale`, which would otherwise turn the offset too and pull the Clone off the pointer.
    active.clone.style.translate = `${pointerAt.x - press.x}px ${pointerAt.y - press.y}px`;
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
    if (!press || event.pointerId !== press.pointerId) return;
    // A move whose frame has not run yet (a quick flick; WebKit can fire the moves and the
    // release in one frame) still counts: run that frame now.
    if (frame !== undefined) {
      cancelAnimationFrame(frame);
      update();
    }
    end();
  }

  /** Ends the press or drag: removes the Clone and the Placeholder and shows the card, as it was. */
  function end(): void {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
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
