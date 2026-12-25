// The Board demo, in Angular: `injectBoard` gives the Board as a signal, `[lpBoard]` runs the
// engine on the template the directives mark; the same board as the other demos, in the same skins
// (its handle is a list's title, not its whole header). Doing holds 3 cards (`canMove`), a click or
// Enter opens a card or a list (`onActivate`). `keepSaved` (saving.ts) loads the Board from a
// server and saves each move; the panel shows the requests.
import { Component, DestroyRef, inject, signal } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import {
  injectBoard,
  ListPickerBoard,
  ListPickerCard,
  ListPickerCards,
  ListPickerList,
  ListPickerListHandle,
  type ListPickerOptions,
} from "@list-picker/angular";
import { Board } from "@list-picker/core";
import type { Answered } from "../fake-server.ts";
import { type Card, keepSaved, type List, server } from "../saving.ts";

const LIMIT = 3;
const STATUS: Record<number, string> = {
  200: "200 OK",
  409: "409 Conflict",
  500: "500 Server error",
};
const board = new Board<List, Card>();
const saving = keepSaved(board);
const opening = saving.open(); // the board as the server has it: drawn when it comes

@Component({
  selector: "[data-angular-board]",
  imports: [ListPickerBoard, ListPickerList, ListPickerListHandle, ListPickerCards, ListPickerCard],
  template: `
    <section class="showcase" aria-label="A live board">
      <div class="skins">
        <span id="skins-label">Same board, your look:</span>
        <div class="chooser" role="radiogroup" aria-labelledby="skins-label">
          @for (name of skins; track name) {
            <label>
              <input
                type="radio"
                name="skin"
                [value]="name.toLowerCase()"
                [checked]="skin() === name.toLowerCase()"
                (change)="skin.set(name.toLowerCase())"
              />{{ name }}
            </label>
          }
        </div>
      </div>
      <div id="board" [attr.data-skin]="skin()" [lpBoard]="board" [lpOptions]="options">
        @for (column of snapshot().lists; track column.list.id) {
          <div [lpList]="column.list.id">
            <header class="hb-head">
              <!-- The title is the handle: its text, not the count beside it, names the list. -->
              <h3 class="hb-title" [lpListHandle]="column.list.id">{{ column.list.title }}</h3>
              <span class="hb-count">{{
                column.list.id === "doing" ? column.cards.length + "/" + limit : column.cards.length
              }}</span>
            </header>
            <div [lpCards]="column.list.id">
              @for (card of column.cards; track card.id) {
                <article class="hb-card" [attr.aria-label]="card.text" [lpCard]="card.id">
                  <span class="hb-tag">{{ card.tag }}</span>
                  <p class="hb-text">{{ card.text }}</p>
                </article>
              }
            </div>
          </div>
        }
      </div>
      <p class="hint">
        Drag a card or a list title. Or focus a card, press <kbd>Space</kbd>, move it with the
        arrows and press <kbd>Space</kbd> again. Doing holds 3 cards; a click or <kbd>Enter</kbd>
        opens a card or a list.
      </p>
      <p class="hint" id="board-status" role="status">{{ status() }}</p>
    </section>
    <section class="server" aria-labelledby="server-title">
      <h2 id="server-title">Saved on a server</h2>
      <p>
        A pretend backend in this page: it keeps the board in your browser's storage and answers
        after 400&nbsp;ms. Each move is shown at once and saved; reload, and the order stays. A
        failed save puts the server's order back.
      </p>
      <p class="server-actions">
        <label>
          <input #box type="checkbox" [checked]="failNext()" (change)="failNextSave(box.checked)" />
          Fail the next save
        </label>
        <button type="button" (click)="reset()">Reset the data</button>
      </p>
      <ol class="requests" aria-label="Requests, newest first">
        @for (request of requests(); track $index) {
          <li [attr.data-failed]="request.status !== 200 ? '' : null">{{ shown(request) }}</li>
        }
      </ol>
    </section>
  `,
})
class Kanban {
  readonly board = board;
  readonly snapshot = injectBoard(board);
  readonly limit = LIMIT;
  readonly skins = ["Cards", "Terminal", "Pop"];
  readonly skin = signal("cards");
  readonly status = signal("Loading the board…");
  /** The requests as answered, newest first (the last six). */
  readonly requests = signal<Answered[]>([]);
  readonly failNext = signal(false);
  readonly options: ListPickerOptions = {
    // Doing holds 3 cards: a fourth is never shown there, nor dropped.
    canMove: ({ kind, id, toListId }) =>
      kind === "list" ||
      toListId !== "doing" ||
      board.listOf(id)?.id === "doing" ||
      [...board.cards("doing")].length < LIMIT,
    onActivate: ({ kind, id }) =>
      this.status.set(
        `Opened: ${kind === "card" ? board.getCard(id)?.text : board.getList(id)?.title}.`,
      ),
  };

  constructor() {
    opening.then(() => this.status.set(""));
    const destroyed = inject(DestroyRef);
    destroyed.onDestroy(
      saving.onNotSaved(() =>
        this.status.set(
          "Not saved: the server answered an error, so the board goes back to its order.",
        ),
      ),
    );
    // A failed save unticks the box.
    destroyed.onDestroy(
      server.onRequest((request) => {
        this.requests.update((shown) => [request, ...shown].slice(0, 6));
        if (request.status === 500) this.failNext.set(false);
      }),
    );
  }

  failNextSave(on: boolean): void {
    this.failNext.set(on);
    server.failNextSave(on);
  }

  async reset(): Promise<void> {
    await saving.reset();
    this.status.set("Reset: the starting board.");
  }

  shown({ method, path, body, status }: Answered): string {
    return `${method} ${path}${body ? ` ${JSON.stringify(body)}` : ""} → ${STATUS[status]}`;
  }
}

bootstrapApplication(Kanban).catch(console.error);
