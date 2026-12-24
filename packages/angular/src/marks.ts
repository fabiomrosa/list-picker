import { Directive, input } from "@angular/core";

/** Marks a list's element for the engine: `<section [lpList]="list.id">`. */
@Directive({ selector: "[lpList]", host: { "[attr.data-lp-list]": "lpList()" } })
export class ListPickerList {
  readonly lpList = input.required<string>();
}

/**
 * Marks the element a list is dragged by, focusable (`tabindex="0"`, the engine moves only what the
 * keyboard can focus) unless the template sets or binds its `tabindex`.
 */
@Directive({
  selector: "[lpListHandle]",
  host: { "[attr.data-lp-list-handle]": "lpListHandle()", tabindex: "0" },
})
export class ListPickerListHandle {
  readonly lpListHandle = input.required<string>();
}

/** Marks the element holding a list's cards: `<ul [lpCards]="list.id">`. */
@Directive({ selector: "[lpCards]", host: { "[attr.data-lp-cards]": "lpCards()" } })
export class ListPickerCards {
  readonly lpCards = input.required<string>();
}

/** Marks a card's element, focusable unless the template sets or binds its `tabindex`. */
@Directive({ selector: "[lpCard]", host: { "[attr.data-lp-card]": "lpCard()", tabindex: "0" } })
export class ListPickerCard {
  readonly lpCard = input.required<string>();
}
