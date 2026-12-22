// The home's hero: a live board drawn by `mount`, in three skins chosen above it, its Doing list
// capped at 3 (`canMove`); and the install command, whose package names never break at a phone's
// width.
import { expect, type Locator, type Page, test } from "@playwright/test";
import config from "../astro.config.mjs";

/** The hero board's lists, as the page shows them: list id → card ids. */
async function lists(page: Page): Promise<Record<string, string[]>> {
  return page
    .locator("#hero-board [data-lp-list]")
    .evaluateAll((all) =>
      Object.fromEntries(
        all.map((list) => [
          list.getAttribute("data-lp-list"),
          [...list.querySelectorAll("[data-lp-card]")].map((c) => c.getAttribute("data-lp-card")),
        ]),
      ),
    );
}

const card = (page: Page, id: string) => page.locator(`#hero-board [data-lp-card="${id}"]`);
const cardsOf = (page: Page, id: string) => page.locator(`#hero-board [data-lp-cards="${id}"]`);

/** Presses `from`, moves to the bottom of `to` and holds there; returns the release. */
async function dragTo(page: Page, from: Locator, to: Locator) {
  await page.locator("#hero-board").scrollIntoViewIfNeeded(); // the engine drops at the pointer
  const a = await from.boundingBox();
  const b = await to.boundingBox();
  if (!a || !b) throw new Error("not on screen");
  await page.mouse.move(a.x + 20, a.y + 10);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height - 6, { steps: 12 });
  // One frame for the Placeholder to reach the last place before the release.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
  return () => page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  await page.goto(config.base ?? "/");
});

test("the hero's board moves a card by pointer and by keyboard, in the skin's look", async ({
  page,
}) => {
  const release = await dragTo(page, card(page, "a"), cardsOf(page, "done"));
  // The engine's Clone and Placeholder take the skin's look: the Clone by its class (#219).
  await expect(page.locator("#hero-board [data-lp-placeholder]")).toHaveCSS(
    "background-color",
    "rgb(212, 219, 227)",
  );
  const clone = page.locator("#hero-board [data-lp-clone]");
  await expect(clone).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(clone).toHaveCSS("rotate", "2deg");
  await release();
  await expect.poll(() => lists(page)).toMatchObject({ todo: ["b", "c"], done: ["f", "a"] });

  await card(page, "b").focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight"); // to the next list, at the same place
  await page.keyboard.press("Space");
  expect(await lists(page)).toMatchObject({ todo: ["c"], doing: ["b", "d", "e"] });
});

test("Doing holds 3 cards, and the focus shows", async ({ page }) => {
  await card(page, "c").focus();
  await expect(card(page, "c")).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Space");
  await card(page, "b").focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight"); // Doing is full: the step goes past it, to Done
  await page.keyboard.press("Space");
  expect(await lists(page)).toMatchObject({
    todo: ["a"],
    doing: ["d", "e", "c"],
    done: ["f", "b"],
  });
});

test("the install command keeps each package's name on one line at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const names = page.locator(".install-for:not([hidden]) .pkg");
  await expect(names).not.toHaveCount(0);
  for (const name of await names.all())
    expect(await name.evaluate((element) => element.getClientRects().length)).toBe(1);
});

test("the skin chooser restyles the same board, by keyboard too", async ({ page }) => {
  const chooser = page.getByRole("radiogroup", { name: "Same board, your look:" });
  const board = page.locator("#hero-board");
  await chooser.getByRole("radio", { name: "Cards" }).focus();
  await page.keyboard.press("ArrowRight"); // a radio group moves with the arrows
  await expect(chooser.getByRole("radio", { name: "Terminal" })).toBeChecked();
  await expect(board).toHaveAttribute("data-skin", "terminal");
  await expect(board).toHaveCSS("background-color", "rgb(13, 15, 13)");
  await card(page, "c").focus(); // Terminal inverts a focused card
  await expect(card(page, "c")).toHaveCSS("background-color", "rgb(184, 245, 176)");
  const prompt = await card(page, "c")
    .locator(".hb-text")
    .evaluate((text) => getComputedStyle(text, "::before").color);
  expect(prompt).toBe("rgb(13, 15, 13)"); // its "> " inverted too, not yellow on green
  let release = await dragTo(page, card(page, "a"), cardsOf(page, "done"));
  await expect(page.locator("#hero-board [data-lp-clone]")).toHaveCSS(
    "background-color",
    "rgb(24, 33, 24)",
  );
  await release();

  await chooser.getByRole("radio", { name: "Pop" }).check();
  await expect(board).toHaveCSS("background-color", "rgb(255, 225, 77)");
  await page.keyboard.press("Shift"); // after the mouse's drag, a key makes the focus show
  await card(page, "c").focus(); // Pop outlines it
  await expect(card(page, "c")).toHaveCSS("outline-style", "solid");
  release = await dragTo(page, card(page, "b"), cardsOf(page, "done"));
  await expect(page.locator("#hero-board [data-lp-clone]")).toHaveCSS("rotate", "-3deg");
  await release();
  // The Board and its elements stayed: only the look changed.
  await expect.poll(() => lists(page)).toMatchObject({ todo: ["c"], done: ["f", "a", "b"] });
});

test("the radios the browser restores on coming back are the page's", async ({ page }) => {
  await page.getByRole("radio", { name: "Pop" }).check();
  await page.getByRole("radio", { name: "yarn" }).check();
  await page.getByRole("link", { name: "core", exact: true }).first().click();
  await page.goBack(); // the browser restores the radios after the page's scripts ran
  await expect(page.getByRole("radio", { name: "Pop" })).toBeChecked();
  await expect(page.locator("#hero-board")).toHaveAttribute("data-skin", "pop");
  await expect(page.locator(".install-for:not([hidden]) code")).toContainText(/^yarn add /);
});
