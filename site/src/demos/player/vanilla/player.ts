// The Player demo, in vanilla: a playlist is one list, drawn by `mount`. A drag or the keyboard
// moves a track; a click or Enter plays it (`onActivate`), and play goes on to the track below it
// in the playlist's current order (`board.neighbours`). The play is pretend: ten times faster, no
// sound.
import { Board } from "@list-picker/core";
import { mount } from "@list-picker/vanilla";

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

const root = document.getElementById("playlist") as HTMLElement;
const status = document.getElementById("player-status") as HTMLElement;

/** An element of the given tag and class, with its text. */
function element(tag: string, className: string, text = ""): HTMLElement {
  const made = document.createElement(tag);
  made.className = className;
  made.textContent = text;
  return made;
}

let playing: string | undefined;

/** A pretend play: no sound, the clock ten times faster than real time. */
const SPEED = 10;
const STEP = 0.25; // seconds of real time between clock ticks
let elapsed = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const seconds = (time: string) => {
  const [m, s] = time.split(":").map(Number);
  return (m ?? 0) * 60 + (s ?? 0);
};

/** Numbers the tracks in their order and marks the playing one. */
function show(): void {
  [...board.cards("playlist")].forEach((t, i) => {
    const row = root.querySelector(`[data-lp-card="${CSS.escape(t.id)}"]`);
    if (!row) return;
    (row.querySelector(".track-number") as HTMLElement).textContent = `${i + 1}.`;
    row.toggleAttribute("data-playing", t.id === playing);
    // The playing track, for screen readers too, not only by its look.
    if (t.id === playing) row.setAttribute("aria-current", "true");
    else row.removeAttribute("aria-current");
  });
}

/** One clock tick; at the track's end, the next one in the playlist's order, or a stop. */
function advance(): void {
  const track = playing && board.getCard(playing);
  if (!track) return;
  elapsed += STEP * SPEED;
  if (elapsed < seconds(track.time)) return;
  const { next } = board.neighbours(track.id);
  if (next) {
    play(next.id);
    return;
  }
  clearInterval(timer);
  timer = undefined;
  status.textContent = "End of the playlist.";
}

function play(id: string): void {
  playing = id;
  elapsed = 0;
  clearInterval(timer);
  timer = setInterval(advance, STEP * 1000);
  status.textContent = `Playing ${board.getCard(id)?.title}`;
  show();
}

mount(
  root,
  board,
  {
    renderList(list) {
      // One playlist, so its name moves nowhere: out of the Tab order (`mount` keeps a tabindex).
      const name = element("h2", "playlist-name", list.name);
      name.tabIndex = -1;
      return name;
    },
    renderCard(track) {
      const row = element("div", "track");
      // A named group: read as "Shiver, group" when focused.
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", track.title);
      row.append(
        element("span", "track-number"),
        element("span", "track-title", track.title),
        element("span", "track-time", track.time),
      );
      return row;
    },
  },
  {
    onActivate: ({ kind, id }) => {
      if (kind === "card") play(id);
    },
  },
);

// After every change (a drop): the numbers follow the Board (rows are found by id, so it does not
// matter whether `mount` has moved them yet).
let queued = false;
board.on("change", () => {
  if (queued) return;
  queued = true;
  queueMicrotask(() => {
    queued = false;
    show();
  });
});
show();
