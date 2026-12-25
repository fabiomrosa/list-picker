// The site compiles Angular ahead of time, on the build and on astro dev: on the test page (kept
// out of the deploy), a tiny board Angular draws through @list-picker/angular shows its cards, and
// one steps with the keyboard. No page error, no warning.
import { expect, test } from "@playwright/test";
import config from "../astro.config.mjs";

test("an Angular board draws, and a card steps with the keyboard", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) problems.push(message.text());
  });
  await page.goto(`${config.base}test/angular/`);
  const cards = page.locator("[data-lp-card]");
  await expect(cards).toHaveText(["a", "b"]);
  await cards.first().focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowDown");
  // Angular draws the step before the drop, as it does between a person's keys.
  await expect(cards).toHaveText(["b", "a"]);
  await page.keyboard.press("Space");
  await expect(page.locator('[data-lp-card="a"]')).not.toHaveAttribute("data-lp-grabbed");
  await expect(page.locator('[data-lp-card="a"]')).toBeFocused();
  expect(problems).toEqual([]);
});
