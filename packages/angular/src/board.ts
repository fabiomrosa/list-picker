import {
  afterRenderEffect,
  Directive,
  ElementRef,
  inject,
  input,
  NgZone,
  untracked,
} from "@angular/core";
import type { Board } from "@list-picker/core";
import { createDrag, type DragOptions } from "@list-picker/vanilla";

/** `[lpBoard]`'s options: vanilla's, except `moveElements`: Angular draws every move (DEC-45). */
export type ListPickerOptions = Omit<DragOptions, "moveElements">;

/**
 * Drags and moves with the keyboard the lists and cards a template draws from `[lpBoard]`'s
 * Snapshot (DEC-45), marked by `[lpList]`, `[lpListHandle]`, `[lpCards]` and `[lpCard]`: the engine
 * runs on this element once it is rendered, outside Angular's zone, with `moveElements: false`, so
 * a drop or a keyboard step changes only the Board and Angular draws it. It calls the latest
 * `[lpOptions]`' `onActivate` and `canMove`; whether a click and Enter activate is decided when the
 * engine starts. The engine stops with the view, and restarts on another Board.
 */
@Directive({ selector: "[lpBoard]" })
export class ListPickerBoard<L extends { id: string }, C extends { id: string }> {
  readonly lpBoard = input.required<Board<L, C>>();
  readonly lpOptions = input<ListPickerOptions>({});

  constructor() {
    const root: HTMLElement = inject(ElementRef).nativeElement;
    const zone = inject(NgZone);
    afterRenderEffect((onCleanup) => {
      const board = this.lpBoard();
      const options = () => untracked(this.lpOptions);
      const activates = options().onActivate != null;
      const drag = zone.runOutsideAngular(() =>
        createDrag(root, board, {
          moveElements: false,
          ...(activates && { onActivate: (item) => options().onActivate?.(item) }),
          // Always: a `canMove` allowing every move is the engine's own default.
          canMove: (move) => options().canMove?.(move) ?? true,
        }),
      );
      onCleanup(() => drag.destroy());
    });
  }
}
