# @list-picker/vanilla

Lets people reorder the cards of a
[`@list-picker/core`](https://github.com/fabiomrosa/list-picker/tree/main/packages/core) Board in
your own markup, by pointer (mouse, touch, pen) and keyboard. It is headless: you write each card
and list, and it ships no styles.

No framework, no runtime dependencies besides the core. What changed in each version is in the
[CHANGELOG](CHANGELOG.md).

## Install

```sh
npm install @list-picker/core @list-picker/vanilla
```

ES modules only; the types need TypeScript 5 or later.

## Example

```ts
import { Board } from "@list-picker/core";
import { mount, type Renderers } from "@list-picker/vanilla";

type List = { id: string; title: string };
type Card = { id: string; text: string };

const board = new Board<List, Card>();
board.addList({ id: "todo", title: "To do" }, null);
board.addCard("todo", { id: "a", text: "Write the README" }, null);
board.addCard("todo", { id: "b", text: "Publish" }, null);

const root = document.getElementById("board") as HTMLElement;
const renderers: Renderers<List, Card> = {
  renderList(list) {
    const header = document.createElement("h2");
    header.textContent = list.title;
    return header;
  },
  renderCard(card) {
    const element = document.createElement("div");
    element.className = "card";
    element.textContent = card.text;
    return element;
  },
};
const view = mount(root, board, renderers);
window.addEventListener("pagehide", () => view.destroy());
```

`mount` draws each list as a `[data-lp-list]` holding your header (marked `data-lp-list-handle`) and
a `[data-lp-cards]` container of your cards (each marked `data-lp-card`), and makes headers and
cards focusable. A Renderer returns a new element each time; your own markup can instead be dragged
with `createDrag(root, board, options?)`: cards are `[data-lp-card="<id>"]` children of a list
container `[data-lp-cards="<listId>"]`, and lists sibling `[data-lp-list="<id>"]` elements, with the
Board's ids; you give cards and handles a `tabindex`. A card pressed and moved past 4 px is dragged,
and dropped where its Placeholder shows; a list drags by a `[data-lp-list-handle]` inside its
`[data-lp-list]`; near an edge, a scrollable container under the pointer scrolls (never the page),
and the click that ends a drag never reaches the card; a focused card, or handle, moves with Space,
the arrows and Space (Esc puts it back).

## Markup and styling hooks

| Attribute | On |
|---|---|
| `data-lp-list="<id>"` | A list's element. |
| `data-lp-list-handle` | The element a list is dragged by (its header). |
| `data-lp-cards="<list id>"` | A list's container of cards. |
| `data-lp-card="<id>"` | A card. |
| `data-lp-clone` | The copy that follows the pointer during a drag (`position: fixed`, inside `root`; `inert` and `aria-hidden`: its copied controls are neither reachable nor announced; they have `form=""`, so no form counts them). |
| `data-lp-placeholder` | The empty slot where the item would drop (`inert` and `aria-hidden`, of the item's tag; a button's or an input's is `type="button"`); give it a look, e.g. a dashed outline. Inert, it takes no pointer: a `cursor` or `:hover` rule on it never applies. |
| `data-lp-dragging` | The item being dragged (hidden while the Clone stands in for it). |
| `data-lp-grabbed` | A card or list picked up with the keyboard. |
| `data-lp-live` | The live region (visually hidden, in `document.body`). |

`mount` writes the first four; with `createDrag` you write them. A press on a `button`, `input`,
`select`, `textarea`, link or `contenteditable` inside a card or a list header starts no drag; a
card or a list's handle that is itself a `button` or a link drags. Only what is inside `root`
moves: a `root` that is itself a `[data-lp-list]` never does, and its cards do.

## Styling a board

The package ships no styles: your Renderers' elements keep your classes, and the engine adds only
the attributes above, a `tabindex="0"` where your element has none, an inline `user-select: none` on
the pressed item until the release (so the press selects no text), and an inline `display: none` on
the item while it is dragged. A starting point:

```css
#board { display: flex; align-items: flex-start; gap: 1rem; }
[data-lp-list], [data-lp-clone]:has(> [data-lp-cards]) {
  width: 16rem; padding: 0.75rem; background: #eef1f4; border-radius: 10px;
}
[data-lp-cards] {
  display: flex; flex-direction: column; gap: 0.5rem; min-height: 3rem;
}
.card {
  padding: 0.6rem; background: #fff; border-radius: 8px; box-shadow: 0 1px 2px #0003;
}
[data-lp-card], [data-lp-list-handle] {
  touch-action: none; user-select: none; cursor: grab;
}
[data-lp-placeholder] { border: 2px dashed #9aa5b1; border-radius: 8px; }
[data-lp-clone] { rotate: 2deg; box-shadow: 0 10px 24px #0004; }
:is(.card, [data-lp-list-handle]):focus-visible {
  outline: 2px solid #0c66e4; outline-offset: -2px;
}
:is([data-lp-card], [data-lp-list])[data-lp-grabbed] {
  outline: 3px solid #e8590c; outline-offset: -3px;
}
```

The rules that are easy to miss:

1. **What is dragged needs `touch-action: none`** (cards and list headers), or the browser takes a
   touch for a scroll and cancels the drag.
2. **The Clone loses its `data-lp-card` or `data-lp-list`** (and every `id`, and its controls'
   `name`; they get `form=""`). It is a copy of the item with your classes, plus `data-lp-clone`:
   style a card's Clone by its class (`.card`), and a list's by what it holds
   (`[data-lp-clone]:has(> [data-lp-cards])`).
3. **The engine writes the Clone's position and size, and moves it with an inline `translate`:** a
   `translate` of yours is replaced. `rotate`, `scale` and `transform` are yours: they apply after
   the move, around the Clone's centre, so a tilted Clone stays under the pointer. The Clone has
   `pointer-events: none`, so a `cursor` on it never shows.
4. **During a drag the Placeholder and the hidden item are siblings of the other items,** and among
   the lists so is the Clone, so `:nth-child(…)` and `:last-child` shift. Count only the items:
   `[data-lp-list]:nth-child(odd of [data-lp-list])`.
5. **A keyboard pick-up of a list marks the whole list** with `data-lp-grabbed`, not its header.
   A picked-up card is also focused, so a focus style alone does not show the pick-up.
6. **A list that scrolls (`overflow: auto`) clips what is drawn outside a card:** draw outlines
   inside (a negative `outline-offset`), and give shadows room with the list's padding.
7. **The Clone is `position: fixed` inside your root:** an ancestor of the root with `transform`,
   `filter`, `will-change: transform`, `contain: layout` (or `paint`) or `container-type` becomes
   its frame, and the Clone lands off the pointer (or is clipped by that ancestor's `overflow:
   hidden`). Keep those off the board's ancestors.

## Keyboard

`mount` makes cards and list headers focusable. On a focused card or list header:

| Key | What it does |
|---|---|
| Space | Pick up; again to drop. |
| Enter | Activate it (`onActivate`), as a click does: a card that is itself a link or a button (an `<input>` one too) is also followed, submits or resets; a list's handle that is a button is not clicked, as its pointer click goes to the list. |
| ↑ ↓ | Move a card one place in its list. |
| ← → | Move a card to the same position (or the end) in the previous or next list; move a list one place. |
| Esc | Put it back where it was picked up. |

Moving the focus away drops it where it is. During a pointer drag, Esc cancels the drag. The Esc
that cancels a drag or a pick-up reaches no Esc handler of the page's on `document` or `window` (a
dialog's), unless it listens in the capture phase; nor do its repeats while Esc is held down. After
Esc cancels a pointer drag, the focus goes back to the card (or the control in it) that held it at
the press, unless the page moved it meanwhile. A press that focused nothing in the card leaves the
focus where the browser put it, and the repeats of Esc held down then reach the page.

## Options

`mount` and `createDrag` take the same options. `createDrag(root, board, { moveElements: false })`
leaves the drop to a renderer that draws from the Board's Snapshot: a pointer drop or a keyboard
step then only changes the Board, and the element stays where it was for the renderer to move; a
keyboard pick-up and its focus follow the item's id to the element the renderer draws. A Board
change that removes the dragged card or list, or the list it would drop into, then cancels the drag.
The default, `true`, moves the element itself.

`messages` replaces the announcements' texts: see [Announcements](#announcements).

`onActivate({ kind, id })` is called on a click on a card or a list's handle that started no
drag, and on Enter on a focused one, to open your own view of it; never on the controls inside
them. Enter never picks up or drops: Space does.

`canMove({ kind, id, toListId, beforeId })` lets your app refuse a place, such as a full list: a
pointer drag never shows its Placeholder there, and is asked again at the drop (a refused drop
cancels); a keyboard step skips to the next place it allows, or does nothing. `toListId` is `null`
for a list; `beforeId` is `null` for the end. Where the item was picked up is always shown as
allowed; a drop there is asked like any other (a refused one moves nothing either way). It is asked
often, so keep it synchronous and cheap.

## Announcements

Each pick-up, keyboard step, drop and cancel, by keyboard or pointer, is announced to screen readers
in a live region (`aria-live`) appended to `body`, in English: "Picked up Write the README. To do,
position 1 of 2." The item's label is its `aria-label`, else its text, else its id (a list's from
its handle): set an `aria-label` on a card or header whose text is long or holds controls.
`messages` replaces any of the four texts, for another language for example:

```ts
import { Board } from "@list-picker/core";
import { createDrag } from "@list-picker/vanilla";

const board = new Board<{ id: string }, { id: string }>();
const root = document.getElementById("board") as HTMLElement;
createDrag(root, board, {
  messages: {
    pickUp: ({ label, listLabel, position, count }) =>
      `${label} pris dans ${listLabel ?? "le tableau"}, ${position} sur ${count}.`,
  },
});
```

Each message (`pickUp`, `move`, `drop`, `cancel`) receives an `Announcement`:
`{ kind: "card" | "list", label, listLabel, position, count }`, where `listLabel` is a card's list
(`null` for a list) and `position` is 1-based among the cards of that list, or among the lists.

## Saving the order

The Board lives in the page; your backend keeps the order. Load the Board from it, then save each
`move` event: it names where the card (or list) went by its new neighbours, `prevId` and `nextId`,
so the backend can place it without indexes that shift. Show the move at once; if the save fails,
put the backend's order back. A focused card or list keeps its focus and a keyboard pick-up when
`mount` moves it back (a pointer drag ends first). With the example's `List`, `Card`, `root` and
`renderers`:

```ts
type Saved = { lists: { list: List; cards: Card[] }[] };
async function load(): Promise<Saved> {
  const response = await fetch("/api/board");
  if (!response.ok) throw new Error(`GET /api/board: ${response.status}`);
  return response.json();
}

const board = new Board<List, Card>();
for (const { list, cards } of (await load()).lists) {
  board.addList(list, null);
  for (const card of cards) board.addCard(list.id, card, null);
}
mount(root, board, renderers);

let restoring = false;
board.on("move", async ({ kind, id, toListId, prevId, nextId }) => {
  if (restoring) return; // putting the backend's order back: nothing to save
  const response = await fetch(`/api/${kind}s/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ toListId, prevId, nextId }),
  }).catch(() => undefined);
  if (response?.ok) return;
  // Not saved: the backend's order again, each list then each of its cards
  // moved to the end.
  try {
    const { lists } = await load();
    restoring = true; // after the await: a move made while loading is still saved
    for (const { list, cards } of lists) {
      board.moveList(list.id, null);
      for (const card of cards) board.moveCard(card.id, list.id, null);
    }
  } catch {
    // The backend can't be reached either: keep the page as it is, and tell
    // the user.
  } finally {
    restoring = false;
  }
});
```

A sketch: it assumes the page and the backend hold the same ids (`moveCard` throws on an unknown
one). A move made while the backend's order is being fetched can be lost on the page: wait until
no save is in flight before putting the order back, and load again if a move was made meanwhile.

## API

### `mount(root, board, renderers, options?)`

Draws `board` into `root` (its other children stay where they are) and makes it draggable. Returns a
`Mount`: its `destroy()` removes the containers, with your elements, and every listener.

- `renderers.renderList(list)` returns the list's header, people drag the list by it;
  `renderers.renderCard(card)` returns the card. Each returns a new `HTMLElement`, not in the
  document and not returned before; anything else is an error, thrown as a Renderer's own.
- A Renderer runs again for a list or card whose value is another object than the one it drew
  (`board.updateCard({ ...card, text })`): its new element takes the old one's place, with the focus
  and a keyboard pick-up. Changing the same object draws nothing. The swap blurs the old element
  and focuses the new one, so a focus or blur listener that saves must save only a real change:
  saving a new object each time draws again, without end.
- A Renderer's error is thrown from `mount` itself (which then adds nothing) or from the Board
  operation that needed it; after a failed change nothing is drawn until a later change renders
  every item.
- A list or card removed from the Board while it is dragged ends that drag.

### `createDrag(root, board, options?)`

The engine alone, for markup you draw yourself and keep in line with the Board:

```html
<div id="board">
  <section data-lp-list="todo">
    <h2 data-lp-list-handle tabindex="0">To do</h2>
    <ul data-lp-cards="todo">
      <li data-lp-card="a" tabindex="0">Write the README</li>
    </ul>
  </section>
</div>
```

Cards are direct children of their `[data-lp-cards]`, and lists direct children of one parent.
Returns a `Drag`: its `destroy()` removes every listener, the live region, and anything a press, a
drag or a keyboard pick-up in progress added. A drop moves the item on the Board, then its element
(unless `moveElements: false`).

Both take the [options](#options). The package also exports the types `Mount`, `Renderers`, `Drag`,
`DragOptions`, `Activation`, `ProposedMove`, `Messages` and `Announcement`.

## License

MIT
