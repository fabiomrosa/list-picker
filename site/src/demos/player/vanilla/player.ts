// The Player demo, in vanilla: a playlist is one list, drawn by `mount`. Previous and next follow
// the playlist's current order (`board.neighbours`); ticking two tracks swaps them
// (`board.swapCards`); a drag or the keyboard moves a track; a click or Enter plays it
// (`onActivate`). The play is pretend: ten times faster, no sound.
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

const byId = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
const root = byId("playlist");
const status = byId("player-status");
const nowTitle = byId("now-title");
const nowTime = byId("now-time");
const progress = byId("progress");
const fill = byId("progress-fill");
const prev = byId<HTMLButtonElement>("prev");
const toggle = byId<HTMLButtonElement>("toggle");
const next = byId<HTMLButtonElement>("next");
const player = root.closest(".player") as HTMLElement;

/** An element of the given tag and class, with its text. */
function element(tag: string, className: string, text = ""): HTMLElement {
  const made = document.createElement(tag);
  made.className = className;
  made.textContent = text;
  return made;
}

let playing = "t1"; // shown, paused, until a track is played

/** A pretend play: no sound, the clock ten times faster than real time. */
const SPEED = 10;
const STEP = 0.25; // seconds of real time between clock ticks
let elapsed = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const seconds = (time: string) => {
  const [m, s] = time.split(":").map(Number);
  return (m ?? 0) * 60 + (s ?? 0);
};
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** The track ticked first, waiting for a second tick to swap with. */
let picked: string | undefined;

/** Shows the playing track and which way previous and next can go; numbers the tracks. */
function show(): void {
  const track = board.getCard(playing);
  if (!track) return;
  nowTitle.textContent = track.title;
  showProgress();
  const { prev: before, next: after } = board.neighbours(playing);
  prev.disabled = !before;
  next.disabled = !after;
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

/** The bar and the time played, for the playing track. */
function showProgress(): void {
  const track = board.getCard(playing);
  if (!track) return;
  const total = seconds(track.time);
  // Back to the start at once (a new track), sliding only while it plays.
  fill.style.transition = elapsed === 0 ? "none" : "";
  fill.style.transform = `scaleX(${Math.min(elapsed, total) / total})`;
  progress.setAttribute("aria-valuemax", String(total));
  progress.setAttribute("aria-valuenow", String(Math.floor(elapsed)));
  progress.setAttribute("aria-valuetext", `${clock(elapsed)} of ${track.time}`);
  nowTime.textContent = `${clock(elapsed)} / ${track.time}`;
}

/** Starts or pauses the pretend play. */
function run(on: boolean): void {
  clearInterval(timer);
  timer = on ? setInterval(advance, STEP * 1000) : undefined;
  player.toggleAttribute("data-running", on);
  toggle.setAttribute("aria-label", on ? "Pause" : "Play");
}

/** One clock tick; at the track's end, the next one in the playlist's order, or a stop. */
function advance(): void {
  const track = board.getCard(playing);
  if (!track) return;
  elapsed += STEP * SPEED;
  if (elapsed < seconds(track.time)) {
    showProgress();
    return;
  }
  const { next: after } = board.neighbours(playing);
  if (after) {
    play(after.id);
    return;
  }
  elapsed = seconds(track.time);
  showProgress();
  run(false);
  status.textContent = "End of the playlist.";
}

/** Says what plays, or what is paused. */
function say(): void {
  const title = board.getCard(playing)?.title;
  status.textContent = timer === undefined ? `Paused: ${title}` : `Playing ${title}`;
}

/** Makes `id` the track shown, from its start, playing or paused as the player is. */
function play(id: string): void {
  playing = id;
  elapsed = 0;
  say();
  show();
}

toggle.addEventListener("click", () => {
  // At the end of the last track, play starts it over.
  const track = board.getCard(playing);
  if (timer === undefined && track && elapsed >= seconds(track.time)) {
    elapsed = 0;
    showProgress();
  }
  run(timer === undefined);
  say();
});
prev.addEventListener("click", () => {
  const { prev: before } = board.neighbours(playing);
  if (before) play(before.id);
});
next.addEventListener("click", () => {
  const { next: after } = board.neighbours(playing);
  if (after) play(after.id);
});

/** A tick picks a track; a tick on another swaps the two; a tick on the same one unpicks it. */
function tick(id: string, box: HTMLInputElement): void {
  if (picked === undefined) {
    picked = id;
    status.textContent = `Picked ${board.getCard(id)?.title}: tick another track to swap them`;
    return;
  }
  const first = picked;
  picked = undefined;
  box.checked = false;
  const firstBox = root.querySelector<HTMLInputElement>(
    `[data-lp-card="${CSS.escape(first)}"] input[type=checkbox]`,
  );
  if (firstBox) firstBox.checked = false;
  if (first === id) {
    status.textContent = "";
    return;
  }
  board.swapCards(first, id);
  status.textContent = `Swapped ${board.getCard(first)?.title} and ${board.getCard(id)?.title}`;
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
      // A named group (its checkbox inside): read as "Shiver, group" when focused.
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", track.title);
      const box = document.createElement("input");
      box.type = "checkbox";
      box.setAttribute("aria-label", `Pick ${track.title} to swap`);
      box.addEventListener("change", () => tick(track.id, box));
      // The playing track's equaliser (moving while it plays; decorative).
      const eq = element("span", "eq");
      eq.setAttribute("aria-hidden", "true");
      eq.append(element("i", ""), element("i", ""), element("i", ""));
      row.append(
        box,
        element("span", "track-number"),
        element("span", "track-title", track.title),
        eq,
        element("span", "track-time", track.time),
      );
      return row;
    },
  },
  {
    onActivate: ({ kind, id }) => {
      if (kind !== "card") return;
      run(true);
      play(id);
    },
  },
);

// After every change (a swap, a drop): numbers and previous / next follow the Board (rows are
// found by id, so it does not matter whether `mount` has moved them yet).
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
