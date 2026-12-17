import { expect, type Page, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/e2e/board.html");
});

/** Presses card `id` on its text (not its button), then moves the pointer by (dx, dy). */
async function pickUp(page: Page, id: string, dx = 20, dy = 0) {
  const box = await page.locator(`[data-lp-card="${id}"]`).boundingBox();
  if (!box) throw new Error(`card ${id} is not shown`);
  await page.mouse.move(box.x + 10, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 10 + dx, box.y + box.height / 2 + dy, { steps: 4 });
}

test("a card pressed and moved is hidden, and shown again at the release", async ({ page }) => {
  const card = page.locator('[data-lp-card="a"]');
  await pickUp(page, "a");
  await expect(card).toBeHidden();
  await expect(card).toHaveAttribute("data-lp-dragging", "");
  await page.mouse.up();
  await expect(card).toBeVisible();
  await expect(card).not.toHaveAttribute("data-lp-dragging");
});

test("the Placeholder takes the width inside its list, by the list's scrollbar", async ({
  page,
  browserName,
}) => {
  // Overlay scrollbars (WebKit on macOS) take no room: no narrower list to test there (GOTCHAS).
  test.skip(browserName === "webkit", "overlay scrollbars");
  const list = page.locator('[data-lp-cards="todo"]');
  // To do scrolls: inside, it is narrower than its box by its scrollbar (and its 8 px paddings).
  const { inside, outside } = await list.evaluate((element) => ({
    inside: element.clientWidth - 16,
    outside: element.getBoundingClientRect().width - 16,
  }));
  expect(inside).toBeLessThan(outside);
  await pickUp(page, "a");
  const placeholder = list.locator("[data-lp-placeholder]");
  await expect(placeholder).toHaveCount(1);
  // Not the card's width: To do's cards are only as wide as their text.
  expect((await placeholder.boundingBox())?.width).toBeCloseTo(inside, 0);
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

test("a tilted Clone stays under the pointer on a long drag", async ({ page }) => {
  const from = await page.locator('[data-lp-card="a"]').boundingBox();
  if (!from) throw new Error("card a is not shown");
  await pickUp(page, "a", 500, 250);
  const clone = page.locator("[data-lp-clone]");
  // Its middle moved by the pointer's offset: a `rotate` turns it around that point, not the offset.
  await expect
    .poll(async () => {
      const box = await clone.boundingBox();
      if (!box) return Number.POSITIVE_INFINITY;
      const dx = box.x + box.width / 2 - (from.x + from.width / 2 + 500);
      const dy = box.y + box.height / 2 - (from.y + from.height / 2 + 250);
      return Math.hypot(dx, dy);
    })
    .toBeLessThan(3);
  await page.mouse.up();
});
