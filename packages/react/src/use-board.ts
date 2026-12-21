import type { Board, Snapshot } from "@list-picker/core";
import { useCallback, useSyncExternalStore } from "react";

/**
 * The Board's Snapshot as React state: the component renders again after each change of `board`
 * (the Snapshot is the same object until then), and a server render draws the current one.
 */
export function useBoard<L extends { id: string }, C extends { id: string }>(
  board: Board<L, C>,
): Snapshot<L, C> {
  const subscribe = useCallback((changed: () => void) => board.on("change", changed), [board]);
  const snapshot = () => board.snapshot();
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
