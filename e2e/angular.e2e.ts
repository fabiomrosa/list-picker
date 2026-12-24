import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { dropped, inStep, moveOver, pickUp } from "./helpers.ts";

test.describe("the Angular page", () => {
  /** The page's errors and Angular's warnings, collected for each test, which must see none. */
  let errors: string[];

  test.beforeEach(async ({ page }) => {
    errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error" || message.type() === "warning") errors.push(message.text());
    });
    await page.goto("/e2e/angular.html");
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

  /**
   * Angular drew the Board: it redraws after the event that changed it (React within it), so the
   * DOM lags the Board for a moment, and `dropped`'s check would throw, which `expect.poll` won't
   * retry.
   */
  async function redrawn(page: Page) {
    await expect
      .poll(async () => (await inStep(page)).every(({ dom, board }) => `${dom}` === `${board}`))
      .toBe(true);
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

  test("Angular draws a card dropped in another list, before its card", async ({ page }) => {
    await pickUp(page, "a");
    await moveOver(page, '[data-lp-card="d"]', 0.25);
    await page.mouse.up();
    await redrawn(page);
    expect(await dropped(page, "doing")).toEqual(["a", "d"]);
    expect(await dropped(page, "todo")).toEqual(["b", "c", "e", "f", "g"]);
    await ended(page, '[data-lp-card="a"]');
  });

  test("Angular draws a card dropped into an empty list, then dragged back", async ({ page }) => {
    await pickUp(page, "a");
    await moveOver(page, '[data-lp-cards="done"]');
    await page.mouse.up();
    await redrawn(page);
    expect(await dropped(page, "done")).toEqual(["a"]);
    await ended(page, '[data-lp-card="a"]');
    await pickUp(page, "a");
    await moveOver(page, '[data-lp-card="b"]', 0.25);
    await page.mouse.up();
    await redrawn(page);
    expect(await dropped(page, "todo")).toEqual(["a", "b", "c", "e", "f", "g"]);
    await ended(page, '[data-lp-card="a"]');
  });

  test("Angular draws a list dragged by its title to after the next list", async ({ page }) => {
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
    await page.goto("/e2e/angular.html?refuse=doing");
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
});

test("the page's bundle was compiled ahead of time, without vanilla's mount", async () => {
  const bundle = await readFile(new URL("dist/angular-board.js", import.meta.url), "utf8");
  // Angular's compiler, and a partial declaration left unlinked (esbuild writes its `ɵ` escaped,
  // so the ASCII part), would be there otherwise.
  expect(bundle).not.toContain("CompilerFacadeImpl");
  expect(bundle).not.toContain("ngDeclare");
  expect(bundle).not.toContain("function mount(");
});
