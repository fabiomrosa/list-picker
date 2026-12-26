import type { Board } from "@list-picker/core";
import { createDrag, type DragOptions, type Messages } from "@list-picker/vanilla";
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

/** Each message's name, checked against `Messages`. */
const MESSAGES = Object.keys({ pickUp: 0, move: 0, drop: 0, cancel: 0 } satisfies Record<
  keyof Messages,
  0
>) as (keyof Messages)[];

/**
 * The messages of the latest render, read per announcement. Getters, since one may be `undefined`
 * (the default then speaks), which `Partial<Messages>` doesn't allow under
 * `exactOptionalPropertyTypes`.
 */
function latestMessages(latest: { readonly current: ListPickerOptions }): Partial<Messages> {
  const messages: Partial<Messages> = {};
  for (const name of MESSAGES) {
    Object.defineProperty(messages, name, { get: () => latest.current.messages?.[name] });
  }
  return messages;
}

/**
 * Drags and moves with the keyboard the lists and cards a component draws from `board`'s Snapshot
 * (DEC-43): the engine runs on the element given to `ref`, with `moveElements: false`, so a drop or
 * a keyboard step changes only the Board and React draws it. Its callbacks and messages are the
 * latest render's, `onActivate` given or removed included. The engine stops on unmount, and
 * restarts when the root or the Board changes.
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
    const engine: DragOptions = {
      moveElements: false,
      messages: latestMessages(latest),
      // Always: a `canMove` allowing every move is the engine's own default.
      canMove: (move) => latest.current.canMove?.(move) ?? true,
    };
    // A getter: the engine reads it at each click and Enter, so it may come or go between renders.
    Object.defineProperty(engine, "onActivate", { get: () => latest.current.onActivate });
    const drag = createDrag(root, board, engine);
    return () => drag.destroy();
  }, [root, board]);
  return { ref, ...getters };
}
