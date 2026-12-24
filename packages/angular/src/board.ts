import {
  afterRenderEffect,
  computed,
  Directive,
  ElementRef,
  inject,
  input,
  NgZone,
  untracked,
} from "@angular/core";
import type { Board } from "@list-picker/core";
import { createDrag, type DragOptions, type Messages } from "@list-picker/vanilla";

/** `[lpBoard]`'s options: vanilla's, except `moveElements`: Angular draws every move (DEC-45). */
export type ListPickerOptions = Omit<DragOptions, "moveElements">;

/** Each message's name, checked against `Messages`. */
const MESSAGES = Object.keys({ pickUp: 0, move: 0, drop: 0, cancel: 0 } satisfies Record<
  keyof Messages,
  0
>) as (keyof Messages)[];

/**
 * The latest options' messages, read per announcement. Getters, since one may be `undefined` (the
 * default then speaks), which `Partial<Messages>` doesn't allow under `exactOptionalPropertyTypes`.
 */
function latestMessages(options: () => ListPickerOptions): Partial<Messages> {
  const messages: Partial<Messages> = {};
  for (const name of MESSAGES) {
    Object.defineProperty(messages, name, { get: () => options().messages?.[name] });
  }
  return messages;
}

/**
 * Drags and moves with the keyboard the lists and cards a template draws from `[lpBoard]`'s
 * Snapshot (DEC-45), marked by `[lpList]`, `[lpListHandle]`, `[lpCards]` and `[lpCard]`: the engine
 * runs on this element once it is rendered, outside Angular's zone, with `moveElements: false`, so
 * a drop or a keyboard step changes only the Board and Angular draws it. It calls the latest
 * `[lpOptions]`' `onActivate`, `canMove` and `messages`. The engine stops with the view, and
 * restarts on another Board, or when `onActivate` is given or removed: it decides at its start
 * whether a click and Enter activate (a drag in progress then ends).
 */
@Directive({ selector: "[lpBoard]" })
export class ListPickerBoard<L extends { id: string }, C extends { id: string }> {
  readonly lpBoard = input.required<Board<L, C>>();
  readonly lpOptions = input<ListPickerOptions>({});

  constructor() {
    const root: HTMLElement = inject(ElementRef).nativeElement;
    const zone = inject(NgZone);
    // `!= null`: a plain-JS caller's `null` gives no `onActivate` either.
    const activates = computed(() => this.lpOptions().onActivate != null);
    afterRenderEffect((onCleanup) => {
      const board = this.lpBoard();
      const options = () => untracked(this.lpOptions);
      const drag = zone.runOutsideAngular(() =>
        createDrag(root, board, {
          moveElements: false,
          messages: latestMessages(options),
          ...(activates() && { onActivate: (item) => options().onActivate?.(item) }),
          // Always: a `canMove` allowing every move is the engine's own default.
          canMove: (move) => options().canMove?.(move) ?? true,
        }),
      );
      onCleanup(() => drag.destroy());
    });
  }
}
