import { expect, type Page, test } from "@playwright/test";
import { dropped, moveOver, pickUp } from "./helpers.ts";

/** The page's errors and React's warnings, collected for each test, which must see none. */
let errors: string[];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") errors.push(message.text());
  });
  await page.goto("/e2e/react.html");
  await expect(page.locator("[data-lp-card]")).toHaveCount(7);
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

/** The drag ended: the item is shown again, and the Clone and the Placeholder are gone. */
async function ended(page: Page, item: string) {
  await expect(page.locator(item)).toBeVisible();
  await expect(
    page.locator("[data-lp-dragging], [data-lp-placeholder], [data-lp-clone]"),
  ).toHaveCount(0);
}

/** The lists' ids, in the DOM and on the Board. */
async function lists(page: Page) {
  return page.evaluate(() => ({
    dom: [...document.querySelectorAll("#root > [data-lp-list]")].map((list) =>
      list.getAttribute("data-lp-list"),
    ),
    board: [...window.board.lists()].map((list) => list.id),
  }));
}

test("React draws a card dropped in another list, before its card", async ({ page }) => {
  await pickUp(page, "a");
  await moveOver(page, '[data-lp-card="d"]', 0.25);
  await page.mouse.up();
  await expect.poll(() => dropped(page, "doing")).toEqual(["a", "d"]);
  expect(await dropped(page, "todo")).toEqual(["b", "c", "e", "f", "g"]);
  await ended(page, '[data-lp-card="a"]');
});

test("React draws a card dropped into an empty list, then dragged back", async ({ page }) => {
  await pickUp(page, "a");
  await moveOver(page, '[data-lp-cards="done"]');
  await page.mouse.up();
  await expect.poll(() => dropped(page, "done")).toEqual(["a"]);
  await ended(page, '[data-lp-card="a"]');
  await pickUp(page, "a");
  await moveOver(page, '[data-lp-card="b"]', 0.25);
  await page.mouse.up();
  await expect.poll(() => dropped(page, "todo")).toEqual(["a", "b", "c", "e", "f", "g"]);
  await ended(page, '[data-lp-card="a"]');
});

test("React draws a list dragged by its title to after the next list", async ({ page }) => {
  const title = await page.locator('[data-lp-list="todo"] [data-lp-list-handle]').boundingBox();
  const doing = await page.locator('[data-lp-list="doing"]').boundingBox();
  if (!title || !doing) throw new Error("the lists are not shown");
  await page.mouse.move(title.x + 10, title.y + title.height / 2);
  await page.mouse.down();
  await page.mouse.move(doing.x + doing.width * 0.75, title.y + title.height / 2, { steps: 10 });
  await page.mouse.up();
  const order = ["doing", "todo", "done"];
  await expect.poll(() => lists(page)).toEqual({ dom: order, board: order });
  expect(await dropped(page, "todo")).toEqual(["a", "b", "c", "e", "f", "g"]);
  await ended(page, '[data-lp-list="todo"]');
});

test("a drop canMove refuses moves nothing", async ({ page }) => {
  await page.goto("/e2e/react.html?refuse=doing");
  await expect(page.locator("[data-lp-card]")).toHaveCount(7);
  await pickUp(page, "a");
  await moveOver(page, '[data-lp-cards="doing"]', 0.9);
  // A drag is on, its Placeholder kept out of Doing.
  await expect(page.locator("[data-lp-clone]")).toHaveCount(1);
  await expect(page.locator('[data-lp-cards="doing"] [data-lp-placeholder]')).toHaveCount(0);
  await page.mouse.up();
  expect(await dropped(page, "doing")).toEqual(["d"]);
  await ended(page, '[data-lp-card="a"]');
});
