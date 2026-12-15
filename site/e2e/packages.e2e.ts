// A package's page: its index marks the section being read, as the page scrolls.
import { expect, test } from "@playwright/test";
import config from "../astro.config.mjs";
import { site } from "../src/site.config.ts";

test("the index marks the section being read", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 400 });
  await page.goto(`${config.base}${site.packages[0]}/`);
  const links = page.locator(".toc a");
  test.skip((await links.count()) < 3, "the first package's README has fewer than 3 sections");
  const marked = page.locator('.toc a[aria-current="location"]');
  await expect(marked).toHaveCount(1);
  await expect(links.first()).toHaveAttribute("aria-current", "location");
  await links.nth(1).click(); // its heading scrolls to the top: that section is marked
  await expect(links.nth(1)).toHaveAttribute("aria-current", "location");
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(links.last()).toHaveAttribute("aria-current", "location");
  await expect(marked).toHaveCount(1);
});
