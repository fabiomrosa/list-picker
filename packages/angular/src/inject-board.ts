import { DestroyRef, inject, type Signal, signal } from "@angular/core";
import type { Board, Snapshot } from "@list-picker/core";

/**
 * The Board's Snapshot as a signal: set again after each change of `board` (the Snapshot is the
 * same object until then), and unsubscribed when the injector it was called in is destroyed. Call
 * it in an injection context, as `inject` (a field initializer or a constructor).
 */
export function injectBoard<L extends { id: string }, C extends { id: string }>(
  board: Board<L, C>,
): Signal<Snapshot<L, C>> {
  const snapshot = signal(board.snapshot());
  inject(DestroyRef).onDestroy(board.on("change", () => snapshot.set(board.snapshot())));
  return snapshot.asReadonly();
}
