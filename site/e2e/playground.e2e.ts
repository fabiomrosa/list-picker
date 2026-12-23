// The playground: one Board drawn by `mount` in the site's own look, its cards and lists moved by
// pointer and keyboard, a tall Backlog that scrolls when a drag nears its edge, and the Board on
// `window.board` for the console; each `move` event logged as it comes, the `change` events
// counted; Doing holds 3 cards (`canMove`). No page error, no warning.
import { expect, type Page, test } from "@playwright/test";
import config from "../astro.config.mjs";

/** The playground's lists, in order: list id → card ids. */
async function lists(page: Page): Promise<Record<string, (string | null)[]>> {
  return page
    .locator("#board [data-lp-list]")
    .evaluateAll((all) =>
      Object.fromEntries(
        all.map((list) => [
          list.getAttribute("data-lp-list"),
          [...list.querySelectorAll("[data-lp-card]")].map((c) => c.getAttribute("data-lp-card")),
        ]),
      ),
    );
}
const card = (page: Page, id: string) => page.locator(`#board [data-lp-card="${id}"]`);
/** Adds a card from code, as the console or a server push would. */
const push = (page: Page, list: string, id: string) =>
  page.evaluate(
    ([list, id]) =>
      (
        window as unknown as { board: { addCard(l: string, c: object, b: null): void } }
      ).board.addCard(list, { id }, null),
    [list, id],
  );

let problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) problems.push(message.text());
  });
  await page.goto(`${config.base}playground/`);
});
test.afterEach(() => expect(problems).toEqual([]));

test("the playground moves cards by pointer and keyboard, and lists by their name", async ({
  page,
}) => {
  const from = await card(page, "Write the tests").boundingBox();
  const to = await page.locator('#board [data-lp-cards="Done"]').boundingBox();
  if (!from || !to) throw new Error("not on screen");
  await page.mouse.move(from.x + 20, from.y + 10);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
  await page.mouse.up();
  await expect.poll(() => lists(page)).toMatchObject({ Done: ["Write the tests"] });
  // Each card names its neighbours, as the Board has them now.
  await expect(card(page, "Design the model").locator(".neighbours")).toHaveText(
    "prev: null · next: null",
  );

  await card(page, "Design the model").focus();
  await page.keyboard.press("Space"); // picked up: thicker than focus
  await expect(card(page, "Design the model")).toHaveCSS("outline-width", "3px");
  for (const key of ["ArrowRight", "Space"]) await page.keyboard.press(key);
  expect(await lists(page)).toMatchObject({
    "To do": [],
    Doing: ["Design the model", "Linked list"],
  });

  const done = page.locator('#board [data-lp-list="Done"] [data-lp-list-handle]');
  await done.focus();
  await page.keyboard.press("Space");
  await expect(done).toHaveCSS("outline-width", "3px");
  for (const key of ["ArrowLeft", "Space"]) await page.keyboard.press(key);
  expect(Object.keys(await lists(page))).toEqual(["To do", "Done", "Doing", "Backlog"]);
  await expect(page.locator('#board [data-lp-list="Done"] .count')).toHaveText("1 card");
});

test("a drag near the tall Backlog's bottom edge scrolls it", async ({ page }) => {
  const backlog = page.locator('#board [data-lp-cards="Backlog"]');
  await backlog.scrollIntoViewIfNeeded();
  expect(await backlog.evaluate((list) => list.scrollHeight > list.clientHeight)).toBe(true);
  const from = await card(page, "Linked list").boundingBox();
  const edge = await backlog.boundingBox();
  if (!from || !edge) throw new Error("not on screen");
  await page.mouse.move(from.x + 20, from.y + 10);
  await page.mouse.down();
  await page.mouse.move(edge.x + edge.width / 2, edge.y + edge.height - 4, { steps: 12 });
  await expect.poll(() => backlog.evaluate((list) => list.scrollTop)).toBeGreaterThan(0);
  await page.mouse.up();
});

test("the Board is on window.board, and a change made there is drawn", async ({ page }) => {
  await push(page, "Done", "From the console");
  await expect(card(page, "From the console")).toBeVisible();
});

test("a card pushed to the Board during a drag shows its neighbours once the drag ends", async ({
  page,
}) => {
  const from = await card(page, "Linked list").boundingBox();
  if (!from) throw new Error("not on screen");
  await page.mouse.move(from.x + 20, from.y + 10);
  await page.mouse.down();
  await page.mouse.move(from.x + 20, from.y + 80, { steps: 6 }); // dragging: mount waits
  await push(page, "Doing", "Pushed");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(card(page, "Pushed").locator(".neighbours")).toHaveText(
    "prev: Linked list · next: null",
  );
});

test("each move is logged as the Board sends it, and the changes counted", async ({ page }) => {
  const log = page.getByRole("list", { name: "Events" });
  const empty = page.getByText("No moves yet: drag a card, or move one with the keyboard.");
  await expect(empty).toBeVisible();
  await card(page, "Write the tests").focus();
  for (const key of ["Space", "ArrowUp", "Space"]) await page.keyboard.press(key);
  await expect(empty).toBeHidden();
  await card(page, "Design the model").focus();
  for (const key of ["Space", "ArrowRight", "Space"]) await page.keyboard.press(key); // second: Doing's end
  await expect(log.getByRole("listitem")).toHaveCount(2);
  const event = log.getByRole("listitem").first(); // the newest
  await expect(event.locator(".event-id")).toHaveText("Design the model");
  await expect(event.locator(".event-fields")).toHaveText(
    "fromTo dotoDoingafterLinked listbefore(end)",
  );
  await expect(event.locator(".event-json")).toHaveText(
    '{"kind":"card", "id":"Design the model", "fromListId":"To do", "toListId":"Doing", "prevId":"Linked list", "nextId":null}',
  );
  await expect(page.locator("#changes")).toHaveText("· 2 change events");
});

test("Doing holds 3 cards: a fourth steps past it", async ({ page }) => {
  await push(page, "Doing", "Pushed 1");
  await push(page, "Doing", "Pushed 2"); // the console isn't held to the rule, the user is
  await expect(page.locator('#board [data-lp-list="Doing"] .count')).toHaveText("3 of 3 cards");
  await card(page, "Linked list").focus(); // a full Doing still reorders its own
  for (const key of ["Space", "ArrowDown", "Space"]) await page.keyboard.press(key);
  expect((await lists(page)).Doing).toEqual(["Pushed 1", "Linked list", "Pushed 2"]);
  await card(page, "Write the tests").focus();
  for (const key of ["Space", "ArrowRight", "Space"]) await page.keyboard.press(key);
  expect((await lists(page)).Done).toEqual(["Write the tests"]);
});
