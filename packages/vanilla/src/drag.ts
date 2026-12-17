import type { Board } from "@list-picker/core";

/** A running drag engine; `destroy()` removes every listener it added. */
export interface Drag {
  destroy(): void;
}

/** How far (px) the pointer must move after a press before the press becomes a drag. */
const THRESHOLD = 4;

/** A press on a card, not yet a drag while `display` is undefined. */
interface Press {
  readonly item: HTMLElement;
  readonly pointerId: number;
  readonly x: number;
  readonly y: number;
  /** Once dragging: the card's own inline `display`, restored at the end. */
  display?: string;
}

/**
 * Makes the cards under `root` draggable (DEC-33, DEC-35, DEC-38), in the user's own markup:
 * `[data-lp-card]` elements inside `[data-lp-cards]` list containers. A press moved past the
 * threshold picks the card up: it is hidden and marked `data-lp-dragging` until the release.
 */
export function createDrag<L extends { id: string }, C extends { id: string }>(
  root: HTMLElement,
  // biome-ignore lint/correctness/noUnusedFunctionParameters: the drop moves the card on it (L8.6)
  board: Board<L, C>,
): Drag {
  let press: Press | undefined;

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
    if (!press || event.pointerId !== press.pointerId || press.display !== undefined) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) <= THRESHOLD) return;
    press.display = press.item.style.display;
    // Inline, so it wins over the author's `display` rules; restored at the end.
    press.item.style.display = "none";
    press.item.setAttribute("data-lp-dragging", "");
  }

  function onPointerEnd(event: PointerEvent): void {
    if (press && event.pointerId === press.pointerId) end();
  }

  /** Ends the press or drag: shows the card again, as it was. */
  function end(): void {
    root.removeEventListener("pointermove", onPointerMove);
    root.removeEventListener("pointerup", onPointerEnd);
    if (press?.display !== undefined) {
      press.item.style.display = press.display;
      press.item.removeAttribute("data-lp-dragging");
    }
    press = undefined;
  }

  root.addEventListener("pointerdown", onPointerDown);
  return {
    destroy() {
      end();
      root.removeEventListener("pointerdown", onPointerDown);
    },
  };
}
