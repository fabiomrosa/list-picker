// The Player demo, in Angular: the vanilla one written with `@list-picker/angular`, in the same
// markup. The playing track, the clock and the ticks are signals; the order is the Board's
// (`injectBoard`), and `[lpBoard]` moves the tracks. The play is pretend: ten times faster, no
// sound.
import { Component, computed, effect, signal } from "@angular/core";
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

type Playlist = { id: string; name: string };
type Track = { id: string; title: string; time: string };

const TRACKS: [string, string][] = [
  ["Don't Panic", "2:17"],
  ["Shiver", "5:04"],
  ["Spies", "5:18"],
  ["Sparks", "3:47"],
  ["Yellow", "4:29"],
  ["Trouble", "4:30"],
  ["Parachutes", "0:46"],
  ["High Speed", "4:14"],
  ["We Never Change", "4:09"],
  ["Everything's Not Lost", "7:15"],
];

const board = new Board<Playlist, Track>();
board.addList({ id: "playlist", name: "Parachutes" }, null);
for (const [i, [title, time]] of TRACKS.entries()) {
  board.addCard("playlist", { id: `t${i + 1}`, title, time }, null);
}

/** A pretend play: no sound, the clock ten times faster than real time. */
const SPEED = 10;
const STEP = 0.25; // seconds of real time between clock ticks
const seconds = (time: string) => {
  const [m, s] = time.split(":").map(Number);
  return (m ?? 0) * 60 + (s ?? 0);
};
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const title = (id: string) => board.getCard(id)?.title;
/** What the status line says of a track, playing or paused. */
const saying = (id: string, on: boolean) => (on ? `Playing ${title(id)}` : `Paused: ${title(id)}`);

@Component({
  selector: "[data-angular-player]",
  imports: [ListPickerBoard, ListPickerList, ListPickerListHandle, ListPickerCards, ListPickerCard],
  template: `
    <section class="player" aria-label="Music player" [attr.data-running]="running() ? '' : null">
      <header class="now">
        <div class="cover" aria-hidden="true"></div>
        <div class="now-text">
          <p class="artist">Coldplay</p>
          <p class="now-title" id="now-title">{{ track()?.title }}</p>
          <div class="progress">
            <div
              class="progress-bar"
              id="progress"
              role="progressbar"
              aria-label="Played"
              aria-valuemin="0"
              [attr.aria-valuemax]="total()"
              [attr.aria-valuenow]="played()"
              [attr.aria-valuetext]="time() + ' of ' + track()?.time"
            >
              <!-- Back to the start at once (a new track), sliding only while it plays. -->
              <span
                id="progress-fill"
                [style.transform]="'scaleX(' + shown() / total() + ')'"
                [style.transition]="elapsed() === 0 ? 'none' : null"
              ></span>
            </div>
            <span id="now-time">{{ time() }} / {{ track()?.time }}</span>
          </div>
        </div>
        <div class="controls">
          <button
            type="button"
            id="prev"
            aria-label="Previous track"
            [disabled]="!around().prev"
            (click)="playNeighbour(around().prev)"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M11 17 5 12l6-5M19 17l-6-5 6-5" />
            </svg>
          </button>
          <button
            type="button"
            id="toggle"
            [attr.aria-label]="running() ? 'Pause' : 'Play'"
            (click)="toggle()"
          >
            <svg class="icon-play" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
            <svg class="icon-pause" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5v14M16 5v14" />
            </svg>
          </button>
          <button
            type="button"
            id="next"
            aria-label="Next track"
            [disabled]="!around().next"
            (click)="playNeighbour(around().next)"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m13 17 6-5-6-5M5 17l6-5-6-5" />
            </svg>
          </button>
        </div>
      </header>
      <div id="playlist" [lpBoard]="board" [lpOptions]="options">
        @for (column of snapshot().lists; track column.list.id) {
          <div [lpList]="column.list.id">
            <!-- One playlist, so its name moves nowhere: out of the Tab order. -->
            <h2 class="playlist-name" [lpListHandle]="column.list.id" tabindex="-1">
              {{ column.list.name }}
            </h2>
            <div [lpCards]="column.list.id">
              <!-- A named group (its checkbox inside): read as "Shiver, group" when focused; a
                   div as the vanilla player's row (a fieldset lays out its legend and grid its own
                   way). The playing track is marked for screen readers too. -->
              @for (t of column.cards; track t.id; let i = $index) {
                <div
                  class="track"
                  role="group"
                  [attr.aria-label]="t.title"
                  [attr.data-playing]="t.id === playing() ? '' : null"
                  [attr.aria-current]="t.id === playing() ? 'true' : null"
                  [lpCard]="t.id"
                >
                  <input
                    #box
                    type="checkbox"
                    [attr.aria-label]="'Pick ' + t.title + ' to swap'"
                    [checked]="picked() === t.id"
                    (change)="tick(t.id, box)"
                  />
                  <span class="track-number">{{ i + 1 }}.</span>
                  <span class="track-title">{{ t.title }}</span>
                  <!-- The playing track's equaliser (moving while it plays; decorative). -->
                  <span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>
                  <span class="track-time">{{ t.time }}</span>
                </div>
              }
            </div>
          </div>
        }
      </div>
      <p class="hint">
        Drag a track. Or focus one, press <kbd>Space</kbd>, move it with the arrows and press
        <kbd>Space</kbd> again. A click or <kbd>Enter</kbd> plays it; tick two to swap them.
      </p>
      <p class="hint" id="player-status" role="status">{{ status() }}</p>
    </section>
  `,
})
class Player {
  readonly board = board;
  readonly snapshot = injectBoard(board);
  readonly playing = signal("t1"); // shown, paused, until a track is played
  readonly elapsed = signal(0);
  readonly running = signal(false);
  /** The track ticked first, waiting for a second tick to swap with. */
  readonly picked = signal<string | undefined>(undefined);
  readonly status = signal("");
  readonly track = computed(() => board.getCard(this.playing()));
  readonly total = computed(() => seconds(this.track()?.time ?? "0:00"));
  /** The tracks before and after the one shown, in the playlist's order. */
  readonly around = computed(() => {
    this.snapshot(); // a move changes them
    return board.neighbours(this.playing());
  });
  // The clock never shows past the track's end (a tick can overshoot it until the effect moves on).
  readonly shown = computed(() => Math.min(this.elapsed(), this.total()));
  /** The time shown, as a clock, and in whole seconds. */
  readonly time = computed(() => clock(this.shown()));
  readonly played = computed(() => Math.floor(this.shown()));
  readonly options: ListPickerOptions = {
    onActivate: ({ kind, id }) => {
      if (kind !== "card") return;
      this.play(id, true);
      this.running.set(true);
    },
  };

  constructor() {
    // The clock, while playing.
    effect((onCleanup) => {
      if (!this.running()) return;
      const timer = setInterval(() => this.elapsed.update((e) => e + STEP * SPEED), STEP * 1000);
      onCleanup(() => clearInterval(timer));
    });
    // At a track's end while playing, the next one in the playlist's current order, or a stop (a
    // reorder while stopped at the end leaves it there).
    effect(() => {
      if (!this.running() || this.elapsed() < this.total()) return;
      const { next } = board.neighbours(this.playing());
      if (next) this.play(next.id);
      else {
        this.elapsed.set(this.total());
        this.running.set(false);
        this.status.set("End of the playlist.");
      }
    });
  }

  /** Makes `id` the track shown, from its start, playing or paused as `on` says. */
  play(id: string, on = this.running()): void {
    this.playing.set(id);
    this.elapsed.set(0);
    this.status.set(saying(id, on));
  }

  playNeighbour(track: Track | null): void {
    if (track) this.play(track.id);
  }

  toggle(): void {
    const on = !this.running();
    // At the end of the last track, play starts it over.
    if (on && this.elapsed() >= this.total()) this.elapsed.set(0);
    this.status.set(saying(this.playing(), on));
    this.running.set(on);
  }

  /** A tick picks a track; a tick on another swaps the two; a tick on the same one unpicks it. */
  tick(id: string, box: HTMLInputElement): void {
    const picked = this.picked();
    this.picked.set(undefined);
    if (picked === undefined) {
      this.picked.set(id);
      this.status.set(`Picked ${title(id)}: tick another track to swap them`);
    } else if (picked === id) this.status.set("");
    else {
      board.swapCards(picked, id);
      this.status.set(`Swapped ${title(picked)} and ${title(id)}`);
    }
    // The box ticked last: unticked by a swap, though its binding stays false.
    box.checked = this.picked() === id;
  }
}

bootstrapApplication(Player).catch(console.error);
