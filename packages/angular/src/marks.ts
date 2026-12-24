import { Directive, HostAttributeToken, inject, input } from "@angular/core";

/** The element's own `tabindex`, or 0: the engine moves only what the keyboard can focus. */
const tabindex = () => inject(new HostAttributeToken("tabindex"), { optional: true }) ?? "0";

/** Marks a list's element for the engine: `<section [lpList]="list.id">`. */
@Directive({ selector: "[lpList]", host: { "[attr.data-lp-list]": "lpList()" } })
export class ListPickerList {
  readonly lpList = input.required<string>();
}

/** Marks the element a list is dragged by, focusable unless the template sets its `tabindex`. */
@Directive({
  selector: "[lpListHandle]",
  host: { "[attr.data-lp-list-handle]": "lpListHandle()", "[attr.tabindex]": "tabindex" },
})
export class ListPickerListHandle {
  readonly lpListHandle = input.required<string>();
  protected readonly tabindex = tabindex();
}

/** Marks the element holding a list's cards: `<ul [lpCards]="list.id">`. */
@Directive({ selector: "[lpCards]", host: { "[attr.data-lp-cards]": "lpCards()" } })
export class ListPickerCards {
  readonly lpCards = input.required<string>();
}

/** Marks a card's element, focusable unless the template sets its `tabindex`. */
@Directive({
  selector: "[lpCard]",
  host: { "[attr.data-lp-card]": "lpCard()", "[attr.tabindex]": "tabindex" },
})
export class ListPickerCard {
  readonly lpCard = input.required<string>();
  protected readonly tabindex = tabindex();
}
