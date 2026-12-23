// The Player demo in vanilla: a playlist, one list drawn by `mount`, whose tracks move by drag and
// keyboard, numbered in their order; a click or Enter plays one (`onActivate`), and the pretend
// play (ten times faster) goes on to the track now below it.
import { expect, type Page, test } from "@playwright/test";
import config from "../astro.config.mjs";

const track = (page: Page, title: string) =>
  page.locator("#playlist [data-lp-card]").filter({ has: page.getByText(title, { exact: true }) });
/** The playlist's titles, in order. */
const titles = (page: Page) => page.locator("#playlist .track-title").allTextContents();
const status = (page: Page) => page.locator('#player-status[role="status"]');

test.beforeEach(async ({ page }) => {
  await page.goto(`${config.base}demos/player/vanilla/`);
});

test("a track moves by keyboard and by drag; the numbers follow", async ({ page }) => {
  expect((await titles(page)).slice(0, 3)).toEqual(["Don't Panic", "Shiver", "Spies"]);
  await track(page, "Don't Panic").focus();
  await expect(track(page, "Don't Panic")).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Space");
  expect((await titles(page)).slice(0, 3)).toEqual(["Shiver", "Don't Panic", "Spies"]);
  await expect(track(page, "Shiver").locator(".track-number")).toHaveText("1.");

  const from = await track(page, "Spies").boundingBox();
  const to = await track(page, "Shiver").boundingBox();
  if (!from || !to) throw new Error("not on screen");
  await page.mouse.move(from.x + 40, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + 40, to.y + 4, { steps: 12 });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
  await page.mouse.up();
  await expect
    .poll(async () => (await titles(page)).slice(0, 3))
    .toEqual(["Spies", "Shiver", "Don't Panic"]);
});

test("a click or Enter plays a track, marked for screen readers too", async ({ page }) => {
  await track(page, "Yellow").click();
  await expect(status(page)).toHaveText("Playing Yellow");
  await expect(track(page, "Yellow")).toHaveAttribute("aria-current", "true");
  await track(page, "Sparks").focus();
  await page.keyboard.press("Enter");
  await expect(status(page)).toHaveText("Playing Sparks");
  await expect(track(page, "Yellow")).not.toHaveAttribute("aria-current");
});

test("play goes on to the track now below, in the playlist's new order", async ({ page }) => {
  await track(page, "Everything's Not Lost").focus(); // the last, moved under Parachutes
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Space");
  await track(page, "Parachutes").focus(); // 0:46, so 4.6 s at ten times
  await page.keyboard.press("Enter");
  await expect(status(page)).toHaveText("Playing Everything's Not Lost", { timeout: 8000 });
});
