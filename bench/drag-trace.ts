// `npm run trace`: drags cards and a list on the browser tests' demo page in Chrome with a
// performance trace on, then counts the layouts and style recalculations JavaScript forced, by
// where they ran: inside a `pointermove` dispatch (the claim is zero) or inside an animation-frame
// callback. Method and results: docs/decisions/0002-drag-layout-trace.md.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { type Browser, chromium, type Page } from "@playwright/test";

const PORT = 5182;
const STEPS = 60;
const TYPES: Record<string, string> = { ".html": "text/html", ".js": "text/javascript" };

type TraceEvent = {
  name: string;
  ph: string;
  ts: number;
  dur?: number;
  pid: number;
  tid: number;
  args?: { name?: string; data?: { type?: string } };
};

/** Presses `from`'s top-left area, moves to `to` in `STEPS` steps, rests `restMs`, releases. */
async function drag(page: Page, from: string, to: string, at = 0.5, restMs = 0): Promise<void> {
  const a = await page.locator(from).boundingBox();
  const b = await page.locator(to).boundingBox();
  if (!a || !b) throw new Error(`not visible: ${from} or ${to}`);
  await page.mouse.move(a.x + 10, a.y + 5);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height * at, { steps: STEPS });
  // Small moves while resting, as a hand does: auto-scroll keeps running between them.
  for (let i = 0; i < restMs / 50; i++) {
    await page.mouse.move(b.x + b.width / 2 + (i % 2), b.y + b.height * at);
    await page.waitForTimeout(50);
  }
  await page.mouse.up();
  await page.waitForTimeout(100);
}

/** Throws unless the Board is `expected` ("list:cards …"): a drag that pressed no card did nothing. */
async function landed(page: Page, expected: string): Promise<void> {
  const actual = await page.evaluate(() => {
    const { board } = window as unknown as {
      board: { snapshot(): { lists: { list: { id: string }; cards: { id: string }[] }[] } };
    };
    return board
      .snapshot()
      .lists.map(({ list, cards }) => `${list.id}:${cards.map((card) => card.id).join("")}`)
      .join(" ");
  });
  if (actual !== expected) throw new Error(`the Board is "${actual}", not "${expected}"`);
}

async function record(browser: Browser): Promise<TraceEvent[]> {
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  await page.goto(`http://127.0.0.1:${PORT}/e2e/board.html`);
  await page.waitForSelector("[data-lp-card]");
  await browser.startTracing(page, { categories: ["devtools.timeline"] });
  // Within To do's visible part: a drag past its edge would scroll it, and the next presses miss.
  await drag(page, '[data-lp-card="a"]', '[data-lp-card="c"]', 0.6);
  await landed(page, "todo:bcaefg doing:d done:");
  await drag(page, '[data-lp-card="b"]', '[data-lp-card="d"]', 0.1); // into Doing
  await landed(page, "todo:caefg doing:bd done:");
  await drag(page, '[data-lp-card="c"]', '[data-lp-cards="done"]'); // into the empty Done
  await landed(page, "todo:aefg doing:bd done:c");
  // Rest near To do's bottom edge: auto-scroll runs while the pointer barely moves.
  await drag(page, '[data-lp-card="d"]', '[data-lp-cards="todo"]', 0.97, 1500);
  await landed(page, "todo:aefgd doing:b done:c");
  await drag(page, '[data-lp-list="todo"] [data-lp-list-handle]', '[data-lp-list="doing"]', 0.2);
  await landed(page, "doing:b todo:aefgd done:c");
  const buffer = await browser.stopTracing();
  await page.close();
  return (JSON.parse(buffer.toString()) as { traceEvents: TraceEvent[] }).traceEvents;
}

/** How many `name` events on the main thread fall inside one of `parents`. */
function inside(events: TraceEvent[], parents: TraceEvent[], name: string): number {
  return events.filter(
    (e) =>
      e.name === name &&
      parents.some((p) => e.ts >= p.ts && e.ts < p.ts + (p.dur ?? 0) && e.tid === p.tid),
  ).length;
}

// The repository's root, served as the browser tests serve it (the page imports the built dist).
const root = join(import.meta.dirname, "..");
const server = createServer(async (request, response) => {
  const path = normalize(join(root, new URL(request.url ?? "/", "http://x").pathname));
  try {
    if (!path.startsWith(root)) throw new Error("outside the repository");
    const body = await readFile(path);
    response.writeHead(200, { "Content-Type": TYPES[extname(path)] ?? "text/plain" }).end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise<void>((resolve) => server.listen(PORT, "127.0.0.1", resolve));
// Real scrollbars, as users see them (headless Chrome hides them by default).
const browser = await chromium.launch({
  channel: "chrome",
  ignoreDefaultArgs: ["--hide-scrollbars"],
});
try {
  const all = await record(browser);
  const main = all.find((e) => e.name === "thread_name" && e.args?.name === "CrRendererMain");
  const events = all.filter((e) => e.ph === "X" && e.pid === main?.pid && e.tid === main?.tid);
  const moves = events.filter(
    (e) => e.name === "EventDispatch" && e.args?.data?.type === "pointermove",
  );
  const frames = events.filter((e) => e.name === "FireAnimationFrame");
  // A wrong thread, or events Chrome emits in another shape, would otherwise print "0 forced".
  if (moves.length === 0 || frames.length === 0) {
    throw new Error("no pointermove dispatch or animation frame found on the main thread");
  }
  const row = (where: string, parents: TraceEvent[]) =>
    `| ${where} | ${parents.length} | ${inside(events, parents, "Layout")} | ${inside(events, parents, "UpdateLayoutTree")} |`;
  console.log("| Inside | Count | Forced layouts | Forced style recalcs |");
  console.log("|---|---|---|---|");
  console.log(row("`pointermove` dispatch", moves));
  console.log(row("animation-frame callback", frames));
  const layouts = events.filter((e) => e.name === "Layout").length;
  console.log(`\nAll layouts on the main thread: ${layouts}.`);
} finally {
  await browser.close();
  server.close();
}
