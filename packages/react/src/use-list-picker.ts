import type { Board } from "@list-picker/core";
import { createDrag, type DragOptions } from "@list-picker/vanilla";
import { useEffect, useRef, useState } from "react";

/** `useListPicker`'s options: vanilla's, except `moveElements`: React draws every move (DEC-43). */
export type ListPickerOptions = Omit<DragOptions, "moveElements">;

/** The root's ref, and the attributes the engine finds each part by (DEC-38). */
export interface ListPicker {
  /** The callback ref of the element holding the lists. */
  ref(root: HTMLElement | null): void;
  list(id: string): { "data-lp-list": string };
  /** A list's handle, focusable: the list is dragged and moved with the keyboard by it. */
  listHandle(id: string): { "data-lp-list-handle": string; tabIndex: number };
  cards(listId: string): { "data-lp-cards": string };
  /** A card, focusable for the keyboard. */
  card(id: string): { "data-lp-card": string; tabIndex: number };
}

const getters: Omit<ListPicker, "ref"> = {
  list: (id) => ({ "data-lp-list": id }),
  listHandle: (id) => ({ "data-lp-list-handle": id, tabIndex: 0 }),
  cards: (listId) => ({ "data-lp-cards": listId }),
  card: (id) => ({ "data-lp-card": id, tabIndex: 0 }),
};

/**
 * Drags and moves with the keyboard the lists and cards a component draws from `board`'s Snapshot
 * (DEC-43): the engine runs on the element given to `ref`, with `moveElements: false`, so a drop or
 * a keyboard step changes only the Board and React draws it. The options are read at its start; an
 * `onActivate` or `canMove` given then is called as the latest render has it. The engine stops on
 * unmount, and restarts when the root or the Board changes.
 */
export function useListPicker<L extends { id: string }, C extends { id: string }>(
  board: Board<L, C>,
  options: ListPickerOptions = {},
): ListPicker {
  const [root, ref] = useState<HTMLElement | null>(null);
  const latest = useRef(options);
  // Written after the render commits, never during it; before the engine's effect below reads it.
  useEffect(() => {
    latest.current = options;
  });
  useEffect(() => {
    if (!root) return;
    const { messages, onActivate, canMove } = latest.current;
    const drag = createDrag(root, board, {
      moveElements: false,
      ...(messages && { messages }),
      ...(onActivate && { onActivate: (item) => latest.current.onActivate?.(item) }),
      ...(canMove && { canMove: (move) => latest.current.canMove?.(move) ?? true }),
    });
    return () => drag.destroy();
  }, [root, board]);
  return { ref, ...getters };
}
