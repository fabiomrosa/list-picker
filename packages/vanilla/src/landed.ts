import type { Board } from "@list-picker/core";

/**
 * Whether `board` holds card `id` in list `listId`, right before `beforeId` (or last). After a
 * Board call throws, it tells whether the move happened anyway (a listener failed after it), so
 * the DOM can follow.
 */
export function landed<L extends { id: string }, C extends { id: string }>(
  board: Board<L, C>,
  id: string,
  listId: string,
  beforeId: string | null,
): boolean {
  if (board.listOf(id)?.id !== listId) return false;
  const ids = [...board.cards(listId)].map((card) => card.id);
  return (ids[ids.indexOf(id) + 1] ?? null) === beforeId;
}
