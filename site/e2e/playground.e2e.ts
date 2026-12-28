// The playground: one Board drawn by `mount` in the site's own look, its cards and lists moved by
// pointer and keyboard, a tall Backlog that scrolls when a drag nears its edge, and the Board on
// `window.board` for the console; each `move` event logged as it comes, the `change` events
// counted; Doing holds 3 cards (`canMove`); forms that add, move and remove through the Board's
// API, its errors shown; a click or Enter renames a card in a dialog, a list in place
// (`onActivate`). No page error, no warning.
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

test("the forms add, move and remove through the Board, and show its errors", async ({ page }) => {
  const addList = page.getByRole("form", { name: "Add list" });
  await addList.getByRole("textbox", { name: "list id" }).fill("Review");
  await addList.getByRole("combobox", { name: "before" }).selectOption("Done");
  await addList.getByRole("button", { name: "Add" }).click();
  expect(Object.keys(await lists(page))).toEqual(["To do", "Doing", "Review", "Done", "Backlog"]);
  await expect(page.locator("#status")).toHaveText("addList Review, before Done");

  const addCard = page.getByRole("form", { name: "Add card" });
  await addCard.getByRole("textbox", { name: "card id" }).fill("Check it");
  await addCard.getByRole("combobox", { name: "to" }).selectOption("Review");
  await addCard.getByRole("button", { name: "Add" }).click();
  await expect(card(page, "Check it")).toBeVisible();

  const move = page.getByRole("form", { name: "Move card" });
  await move.getByRole("combobox", { name: "card" }).selectOption("Linked list");
  await move.getByRole("combobox", { name: "to" }).selectOption("Review");
  await move.getByRole("combobox", { name: "before" }).selectOption("Check it");
  await move.getByRole("button", { name: "Move" }).click();
  expect((await lists(page)).Review).toEqual(["Linked list", "Check it"]);
  await expect(page.getByRole("list", { name: "Events" }).getByRole("listitem")).toHaveCount(1);

  const remove = page.getByRole("form", { name: "Remove" });
  await remove.getByRole("combobox", { name: "list or card" }).selectOption("Idea 1");
  await remove.getByRole("button", { name: "Remove" }).click();
  await expect(card(page, "Idea 1")).toHaveCount(0);

  await addList.getByRole("textbox", { name: "list id" }).fill("Done");
  await addList.getByRole("button", { name: "Add" }).click();
  await expect(page.getByRole("alert")).toHaveText('list-picker: duplicate id "Done"');
});

test("Enter on a card renames it in a dialog, and the card keeps its focus", async ({ page }) => {
  await card(page, "Linked list").focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("textbox", { name: "Name" }).fill("Doubly linked list");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(card(page, "Linked list")).toHaveAccessibleName("Doubly linked list");
  await expect(card(page, "Linked list")).toBeFocused();
});

test("Enter on a list's name edits it in place", async ({ page }) => {
  const handle = page.locator('#board [data-lp-list="Done"] [data-lp-list-handle]');
  await handle.focus();
  await page.keyboard.press("Enter");
  const name = page.getByRole("textbox", { name: "Name of list Done" });
  await name.fill("Shipped");
  await name.press("Enter");
  await expect(handle.locator("h2")).toHaveText("Shipped");
});

// A key held down repeats: the first Enter opens the editor or the dialog, and its repeats go to
// what took the focus there (GOTCHAS: Playwright's `keyboard.down` of a key already down repeats).
test("Enter held on a list's name opens its editor, which stays open", async ({ page }) => {
  const handle = page.locator('#board [data-lp-list="Done"] [data-lp-list-handle]');
  await handle.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(page.getByRole("textbox", { name: "Name of list Done" })).toBeFocused();
});

test("Enter held on a card opens its dialog, which stays open", async ({ page }) => {
  await card(page, "Linked list").focus();
  for (let i = 0; i < 3; i++) await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("the forms refuse a blank id, keep a card apart from a list of its id, and say an error each time", async ({
  page,
}) => {
  const addList = page.getByRole("form", { name: "Add list" });
  await addList.getByRole("textbox", { name: "list id" }).fill("   ");
  await addList.getByRole("button", { name: "Add" }).click();
  expect(Object.keys(await lists(page))).toEqual(["To do", "Doing", "Done", "Backlog"]);

  await push(page, "To do", "Done"); // a card may share a list's id
  const remove = page.getByRole("form", { name: "Remove" });
  await remove.getByRole("combobox", { name: "list or card" }).selectOption("card:Done");
  await remove.getByRole("button", { name: "Remove" }).click();
  await expect(card(page, "Done")).toHaveCount(0);
  expect(Object.keys(await lists(page))).toContain("Done");

  // The alert empties before each error, so the same error twice is announced twice.
  await page.evaluate(() => {
    const alert = document.getElementById("error") as HTMLElement;
    const cleared = { count: 0 };
    Object.assign(window, { cleared });
    new MutationObserver(() => {
      if (alert.textContent === "") cleared.count++;
    }).observe(alert, { childList: true });
  });
  for (let i = 0; i < 2; i++) {
    await addList.getByRole("textbox", { name: "list id" }).fill("Done");
    await addList.getByRole("button", { name: "Add" }).click();
    await expect(page.getByRole("alert")).toHaveText('list-picker: duplicate id "Done"');
  }
  expect(
    await page.evaluate(() => (window as unknown as { cleared: { count: number } }).cleared.count),
  ).toBe(1);
});

test("a list's name edit gives way to a change from the Board, and leaving it keeps the focus where it went", async ({
  page,
}) => {
  const handle = page.locator('#board [data-lp-list="Done"] [data-lp-list-handle]');
  await handle.focus();
  await page.keyboard.press("Enter");
  const name = page.getByRole("textbox", { name: "Name of list Done" });
  await name.fill("Mine");
  await page.evaluate(() =>
    (window as unknown as { board: { updateList(l: object): void } }).board.updateList({
      id: "Done",
      name: "Server",
    }),
  );
  await expect(handle.locator("h2")).toHaveText("Server");
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { board: { getList(id: string): { name: string } } }).board.getList(
          "Done",
        ).name,
    ),
  ).toBe("Server");

  await handle.focus();
  await page.keyboard.press("Enter"); // unchanged, then left for another field
  const listId = page.getByRole("textbox", { name: "list id" });
  await listId.click();
  await expect(listId).toBeFocused();
});

test("a long card id keeps the forms within a phone's width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await push(page, "To do", "Write the integration tests");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("the forms' placeholders and selects read as such", async ({ page }) => {
  const id = page.getByRole("textbox", { name: "list id" });
  // The muted text's colour (AA), not the browser's lighter default.
  const muted = await page.evaluate(() =>
    getComputedStyle(document.body).getPropertyValue("--muted").trim(),
  );
  const placeholder = await id.evaluate((input) => getComputedStyle(input, "::placeholder").color);
  expect(placeholder).not.toBe("rgb(117, 117, 117)");
  expect(muted).not.toBe("");
  const select = page.getByRole("form", { name: "Add list" }).getByRole("combobox");
  await expect(select).not.toHaveCSS("background-image", "none"); // its arrow
});
