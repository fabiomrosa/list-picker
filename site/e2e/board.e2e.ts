// The Board demo in vanilla: a board drawn by `mount`, its cards and lists moved by pointer and
// keyboard, Doing holding 3 cards (`canMove`), a card or a list opened by a click or Enter
// (`onActivate`), in the home's skins.
import { expect, type Page, test } from "@playwright/test";
import config from "../astro.config.mjs";

/** The board's lists, as the page shows them, in order: list id → card ids. */
async function lists(page: Page): Promise<[string | null, (string | null)[]][]> {
  return page
    .locator("#board [data-lp-list]")
    .evaluateAll((all) =>
      all.map((list) => [
        list.getAttribute("data-lp-list"),
        [...list.querySelectorAll("[data-lp-card]")].map((c) => c.getAttribute("data-lp-card")),
      ]),
    );
}
const ids = async (page: Page) => Object.fromEntries(await lists(page));
const card = (page: Page, id: string) => page.locator(`#board [data-lp-card="${id}"]`);
/** The demo's status line, a live region (the page has another, for "Copied"). */
const status = (page: Page) => page.locator('#board-status[role="status"]');

test.beforeEach(async ({ page }) => {
  await page.goto(`${config.base}demos/board/vanilla/`);
});

test("the Board demo moves cards by pointer and keyboard; Doing refuses a fourth", async ({
  page,
}) => {
  await page.locator("#board").scrollIntoViewIfNeeded(); // the engine drops at the pointer
  const from = await card(page, "a").boundingBox();
  const to = await page.locator('#board [data-lp-cards="done"]').boundingBox();
  if (!from || !to) throw new Error("not on screen");
  await page.mouse.move(from.x + 20, from.y + 10);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height - 6, { steps: 12 });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
  await page.mouse.up();
  await expect.poll(() => ids(page)).toMatchObject({ todo: ["b", "c"], done: ["f", "a"] });

  await card(page, "b").focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight"); // Doing has 2: the third fits
  await page.keyboard.press("Space");
  await card(page, "c").focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight"); // Doing is full: the step goes past it, to Done's top
  await page.keyboard.press("Space");
  expect(await ids(page)).toMatchObject({
    todo: [],
    doing: ["b", "d", "e"],
    done: ["c", "f", "a"],
  });
  await expect(page.locator('#board [data-lp-list="doing"] .hb-count')).toHaveText("3/3");
});

test("the Board demo moves a list by its title, by keyboard", async ({ page }) => {
  await page.locator('#board [data-lp-list="todo"] [data-lp-list-handle]').focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Space");
  expect((await lists(page)).map(([id]) => id)).toEqual(["doing", "todo", "done"]);
});

test("a click or Enter opens a card or a list", async ({ page }) => {
  await card(page, "c").click();
  await expect(status(page)).toHaveText("Opened: Fix the date picker on Safari.");
  await page.locator('#board [data-lp-list="done"] [data-lp-list-handle]').focus();
  await page.keyboard.press("Enter");
  await expect(status(page)).toHaveText("Opened: Done.");
});

test("the skin chooser restyles the demo's board", async ({ page }) => {
  await page.getByRole("radio", { name: "Terminal" }).check();
  await expect(page.locator("#board")).toHaveAttribute("data-skin", "terminal");
  await expect(page.locator("#board")).toHaveCSS("background-color", "rgb(13, 15, 13)");
  // The board's layout, whatever the skin (skins.css's `[data-skin]`): lists side by side.
  await expect(page.locator("#board")).toHaveCSS("display", "flex");
  await expect(page.locator('#board [data-lp-cards="todo"]')).toHaveCSS("flex-direction", "column");
});
