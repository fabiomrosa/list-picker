import { Emitter } from "./emitter.ts";
import { LinkedList } from "./linked-list.ts";

type Entity = { id: string };

/** What a changing move did, in neighbours rather than indexes (DEC-36). */
export interface MoveEvent {
  readonly kind: "card" | "list";
  readonly id: string;
  /** The card's List before and after the move; `null` for a list move. */
  readonly fromListId: string | null;
  readonly toListId: string | null;
  /** The new neighbours (cards, or lists for a list move); `null` at an end. */
  readonly prevId: string | null;
  readonly nextId: string | null;
}

/** `move` for persistence; `change`, with no payload, after every change, for renderers. */
export interface BoardEvents extends Record<string, unknown> {
  move: MoveEvent;
  change: undefined;
}

/** A List on the Board: the user's list value and its linked list of cards. */
interface ListEntry<L, C extends Entity> {
  readonly id: string;
  readonly list: L;
  readonly cards: LinkedList<C>;
}

/**
 * Ordered Lists of ordered Cards (DEC-31): a linked list of Lists, each holding a linked list of
 * Cards, plus a card-to-list index so any card and its List are found in O(1).
 */
export class Board<L extends Entity, C extends Entity> {
  #lists = new LinkedList<ListEntry<L, C>>();
  #listOfCard = new Map<string, ListEntry<L, C>>();
  #events = new Emitter<BoardEvents>();

  /**
   * Subscribes to `move` or `change`; the returned function unsubscribes. Listeners run
   * synchronously after the model is consistent. A listener must not change the Board while it
   * runs: later listeners would receive the nested events before the outer one.
   */
  on<K extends keyof BoardEvents>(
    event: K,
    listener: (payload: BoardEvents[K]) => void,
  ): () => void {
    return this.#events.on(event, listener);
  }

  /** Adds `list`, with no cards, before the List with `beforeListId`, or at the end (`null`). */
  addList(list: L, beforeListId: string | null): void {
    this.#lists.insertBefore({ id: list.id, list, cards: new LinkedList<C>() }, beforeListId);
    this.#changed();
  }

  /** Adds `card` to the List with `listId`, before `beforeCardId` there, or at its end (`null`). */
  addCard(listId: string, card: C, beforeCardId: string | null): void {
    const entry = this.#entry(listId);
    if (this.#listOfCard.has(card.id)) {
      throw new Error(`list-picker: duplicate id "${card.id}"`);
    }
    entry.cards.insertBefore(card, beforeCardId);
    this.#listOfCard.set(card.id, entry);
    this.#changed();
  }

  /** Removes the card with `id` from its List and the Board, and returns it. */
  removeCard(id: string): C {
    const entry = this.#listOfCard.get(id);
    if (!entry) throw new Error(`list-picker: unknown id "${id}"`);
    const card = entry.cards.remove(id);
    this.#listOfCard.delete(id);
    this.#changed();
    return card;
  }

  /** Removes the List with `id` and all its cards from the Board, and returns the List. */
  removeList(id: string): L {
    const entry = this.#lists.remove(id);
    for (const card of entry.cards) this.#listOfCard.delete(card.id);
    this.#changed();
    return entry.list;
  }

  /**
   * Moves the card with `id` before `beforeCardId` in `toListId`, or to its end (`null`). Returns
   * whether the order changed. Everything is checked before the card is unlinked.
   */
  moveCard(id: string, toListId: string, beforeCardId: string | null): boolean {
    const from = this.#listOfCard.get(id);
    if (!from) throw new Error(`list-picker: unknown id "${id}"`);
    const to = this.#entry(toListId);
    if (beforeCardId !== null && !to.cards.has(beforeCardId)) {
      if (!this.#listOfCard.has(beforeCardId)) {
        throw new Error(`list-picker: unknown id "${beforeCardId}"`);
      }
      throw new Error(`list-picker: card "${beforeCardId}" is not in list "${toListId}"`);
    }
    if (from === to) {
      const next = from.cards.get(id)?.next?.value.id ?? null;
      if (beforeCardId === id || beforeCardId === next) return false;
    }
    to.cards.insertBefore(from.cards.remove(id), beforeCardId);
    this.#listOfCard.set(id, to);
    this.#emitMove("card", id, from.id, to.id, to.cards);
    return true;
  }

  /**
   * Moves the List with `id` (and its cards) before `beforeListId`, or to the end (`null`).
   * Returns whether the order changed. Everything is checked before the List is unlinked.
   */
  moveList(id: string, beforeListId: string | null): boolean {
    const node = this.#lists.get(id);
    if (!node) throw new Error(`list-picker: unknown id "${id}"`);
    if (beforeListId !== null && !this.#lists.has(beforeListId)) {
      throw new Error(`list-picker: unknown id "${beforeListId}"`);
    }
    if (beforeListId === id || beforeListId === (node.next?.value.id ?? null)) return false;
    this.#lists.insertBefore(this.#lists.remove(id), beforeListId);
    this.#emitMove("list", id, null, null, this.#lists);
    return true;
  }

  getList(id: string): L | undefined {
    return this.#lists.get(id)?.value.list;
  }

  getCard(id: string): C | undefined {
    return this.#listOfCard.get(id)?.cards.get(id)?.value;
  }

  listOf(cardId: string): L | undefined {
    return this.#listOfCard.get(cardId)?.list;
  }

  *lists(): Generator<L> {
    for (const entry of this.#lists) yield entry.list;
  }

  /** The cards of the List with `listId`, in order; an unknown List throws at once. */
  cards(listId: string): Iterable<C> {
    return this.#entry(listId).cards;
  }

  #changed(): void {
    this.#events.emit("change", undefined);
  }

  /**
   * Emits `move` with the node's new neighbours in `list`, then `change`. Both run even if a
   * listener of the first throws; the first error is rethrown after.
   */
  #emitMove(
    kind: MoveEvent["kind"],
    id: string,
    fromListId: string | null,
    toListId: string | null,
    list: LinkedList<Entity>,
  ): void {
    const node = list.get(id);
    const prevId = node?.prev?.value.id ?? null;
    const nextId = node?.next?.value.id ?? null;
    let failure: { error: unknown } | undefined;
    for (const emit of [
      () => this.#events.emit("move", { kind, id, fromListId, toListId, prevId, nextId }),
      () => this.#events.emit("change", undefined),
    ]) {
      try {
        emit();
      } catch (error) {
        failure ??= { error };
      }
    }
    if (failure) throw failure.error;
  }

  #entry(listId: string): ListEntry<L, C> {
    const node = this.#lists.get(listId);
    if (!node) throw new Error(`list-picker: unknown list "${listId}"`);
    return node.value;
  }
}
