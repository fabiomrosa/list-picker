// The home's idea in three cards, each with its picture, ending in "Read more about it"; the about
// page, which tells the root README's "The lab's question" (one source with GitHub's front page),
// with record 0001's numbers.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import config from "../astro.config.mjs";

const home = config.base ?? "/";

test("the idea is three cards with a picture each, then a link to the about page", async ({
  page,
}) => {
  await page.goto(home);
  const cards = page.locator(".idea");
  await expect(cards.locator("h3")).toHaveText(["Headless", "Every input", "Linked lists"]);
  for (const card of await cards.all())
    await expect(card.locator(".idea-picture[aria-hidden=true] > *")).not.toHaveCount(0);
  await page.getByRole("link", { name: "Read more about it" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Linked lists for a board");
});

test("the about page tells the README's question, its numbers and its links", async ({ page }) => {
  await page.goto(`${home}about/`);
  // Record 0001's numbers, not the README's (the page is built from the README: they must agree).
  const record0001 = readFileSync(
    new URL("../../docs/decisions/0001-linked-lists-vs-arrays.md", import.meta.url),
    "utf8",
  );
  const [, numbers = ""] = /\| 20 × 500 \|[^|]*\|[^|]*\| ([^|]+) \|/.exec(record0001) ?? [];
  expect(numbers.trim()).not.toBe("");
  await expect(page.locator("article")).toContainText(numbers.trim());
  // The README's links to the repository's files go to them on GitHub.
  const record = page.getByRole("link", { name: "decision 0001" });
  await expect(record).toHaveAttribute("href", /^https:\/\/github\.com\/.+\/blob\/main\/docs\//);
  // The header marks it as the page shown; the footer links it too.
  await expect(
    page.locator(".site-header").getByRole("link", { name: "about", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.locator(".site-footer").getByRole("link", { name: "About", exact: true }),
  ).toHaveAttribute("href", `${home}about/`);
});
