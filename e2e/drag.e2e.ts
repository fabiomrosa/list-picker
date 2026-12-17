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
