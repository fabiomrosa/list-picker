import { expect, type Page, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/e2e/board.html");
});

/** The middle of the element `selector` matches, in the page's coordinates. */
async function middle(page: Page, selector: string) {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`${selector} is not shown`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test("a card pressed and moved is hidden, and shown again at the release", async ({ page }) => {
  const card = page.locator('[data-lp-card="a"]');
  const { x, y } = await middle(page, '[data-lp-card="a"]');
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y, { steps: 4 });
  await expect(card).toBeHidden();
  await expect(card).toHaveAttribute("data-lp-dragging", "");
  await page.mouse.up();
  await expect(card).toBeVisible();
  await expect(card).not.toHaveAttribute("data-lp-dragging");
});

/** Presses card `id` on its text, then moves the pointer by (dx, dy). */
async function pickUp(page: Page, id: string, dx = 20, dy = 0) {
  const box = await page.locator(`[data-lp-card="${id}"]`).boundingBox();
  if (!box) throw new Error(`card ${id} is not shown`);
  await page.mouse.move(box.x + 10, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 10 + dx, box.y + box.height / 2 + dy, { steps: 4 });
}

test("the Placeholder takes the width of the list it is in, scrollbar or not", async ({
  page,
  browserName,
}) => {
  // Overlay scrollbars (WebKit on macOS) take no room: no narrower list to test there (GOTCHAS).
  test.skip(browserName === "webkit", "overlay scrollbars");
  const inScrolling = await page.locator('[data-lp-card="b"]').boundingBox();
  const inPlain = await page.locator('[data-lp-card="d"]').boundingBox();
  // To do scrolls: its cards are narrower than Doing's, by its scrollbar.
  expect(inScrolling?.width).toBeLessThan(inPlain?.width ?? 0);
  await pickUp(page, "a");
  const placeholder = page.locator('[data-lp-cards="todo"] [data-lp-placeholder]');
  await expect(placeholder).toHaveCount(1);
  expect((await placeholder.boundingBox())?.width).toBeCloseTo(inScrolling?.width ?? 0, 0);
  await page.mouse.up();
  await expect(page.locator("[data-lp-placeholder], [data-lp-clone]")).toHaveCount(0);
});

test("the Clone's copied controls are neither announced nor reachable", async ({ page }) => {
  await pickUp(page, "a", 30, 30);
  await expect(page.locator("[data-lp-clone]")).toHaveCount(1);
  // The card is hidden and its picture exposes nothing: no "remove a" button at all.
  await expect(page.getByRole("button", { name: "remove a" })).toHaveCount(0);
  const reachable = await page
    .locator("[data-lp-clone] button")
    .evaluateAll((all) => all.filter((button) => button.matches(":not([inert] *)")).length);
  await page.mouse.up();
  expect(reachable).toBe(0);
});
