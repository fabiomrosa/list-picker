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

test("React draws a card dropped into an empty list, then dragged back", async ({
  page,
  browserName,
}) => {
  test.fixme(browserName === "firefox", "the drag back doesn't land in Firefox (L11.2)");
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

test("a card stepped across lists keeps the focus and the pick-up on React's new element", async ({
  page,
}) => {
  const card = page.locator('[data-lp-card="b"]');
  await card.focus();
  await page.keyboard.press(" ");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => dropped(page, "doing")).toEqual(["d", "b"]);
  await expect(card).toBeFocused();
  await expect(card).toHaveAttribute("data-lp-grabbed", "");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => dropped(page, "done")).toEqual(["b"]);
  await expect(card).toBeFocused();
  await page.keyboard.press(" ");
  await expect(card).not.toHaveAttribute("data-lp-grabbed");
  await expect(card).toBeFocused();
});

test("Esc puts a stepped card back, and the focus on it", async ({ page }) => {
  const card = page.locator('[data-lp-card="b"]');
  await card.focus();
  await page.keyboard.press(" ");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => dropped(page, "doing")).toEqual(["d", "b"]);
  await page.keyboard.press("Escape");
  await expect.poll(() => dropped(page, "todo")).toEqual(["a", "b", "c", "e", "f", "g"]);
  await expect(card).toBeFocused();
  await expect(card).not.toHaveAttribute("data-lp-grabbed");
});

test("a list moves with the keyboard by its title, and back with Esc", async ({ page }) => {
  const title = page.locator('[data-lp-list="todo"] [data-lp-list-handle]');
  await title.focus();
  await page.keyboard.press(" ");
  await page.keyboard.press("ArrowRight");
  const moved = ["doing", "todo", "done"];
  await expect.poll(() => lists(page)).toEqual({ dom: moved, board: moved });
  await expect(title).toBeFocused();
  await expect(page.locator('[data-lp-list="todo"]')).toHaveAttribute("data-lp-grabbed", "");
  await page.keyboard.press("Escape");
  const back = ["todo", "doing", "done"];
  await expect.poll(() => lists(page)).toEqual({ dom: back, board: back });
  await expect(title).toBeFocused();
});

test("a picked-up card React moves for an outside change keeps the focus and the pick-up", async ({
  page,
}) => {
  const card = page.locator('[data-lp-card="b"]');
  await card.focus();
  await page.keyboard.press(" ");
  // An app putting back a failed save's order: a Board change the engine did not make.
  await page.evaluate(() => window.board.moveCard("b", "doing", null));
  await expect.poll(() => dropped(page, "doing")).toEqual(["d", "b"]);
  await expect(card).toBeFocused();
  await expect(card).toHaveAttribute("data-lp-grabbed", "");
  await page.keyboard.press("ArrowUp");
  await expect.poll(() => dropped(page, "doing")).toEqual(["b", "d"]);
  await expect(card).toBeFocused();
});

test("Enter activates a focused card, and a list by its title", async ({ page }) => {
  await page.locator('[data-lp-card="b"]').focus();
  await page.keyboard.press("Enter");
  await page.locator('[data-lp-list="doing"] [data-lp-list-handle]').focus();
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.activated)).toEqual(["card:b", "list:doing"]);
});

test("the Clone keeps the card's look: its own class, white on the React page", async ({
  page,
}) => {
  await pickUp(page, "a", 30, 30);
  const clone = page.locator("[data-lp-clone]");
  await expect(clone).toHaveClass("card");
  await expect(clone).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.mouse.up();
});
