// The Player demo, in vanilla, React and Angular, each the same: a playlist whose tracks move by
// drag and keyboard, numbered in their order; a click or Enter plays one (`onActivate`), and the
// pretend play (ten times faster) goes on to the track now below it, as next and previous do
// (`board.neighbours`); two ticked tracks swap (`board.swapCards`); the equaliser moves while it
// plays, unless motion is reduced. No page error, no warning.
import { expect, type Page, test } from "@playwright/test";
import config from "../astro.config.mjs";

const track = (page: Page, title: string) =>
  page.locator("#playlist [data-lp-card]").filter({ has: page.getByText(title, { exact: true }) });
/** The playlist's titles, in order. */
const titles = (page: Page) => page.locator("#playlist .track-title").allTextContents();
const status = (page: Page) => page.locator('#player-status[role="status"]');

/** Picks up the track by keyboard, steps it with each key, and drops it. */
async function step(page: Page, title: string, ...keys: string[]) {
  await track(page, title).focus();
  for (const key of ["Space", ...keys, "Space"]) await page.keyboard.press(key);
}

for (const framework of ["vanilla", "react", "angular"])
  test.describe(framework, () => {
    let problems: string[] = [];
    test.beforeEach(async ({ page }) => {
      problems = [];
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("console", (message) => {
        if (["error", "warning"].includes(message.type())) problems.push(message.text());
      });
      await page.goto(`${config.base}demos/player/${framework}/`);
    });
    test.afterEach(() => expect(problems).toEqual([]));

    test("a track moves by keyboard and by drag; the numbers follow", async ({ page }) => {
      await expect // React and Angular draw the playlist a moment after the page loads
        .poll(async () => (await titles(page)).slice(0, 3))
        .toEqual(["Don't Panic", "Shiver", "Spies"]);
      await track(page, "Don't Panic").focus();
      // The player's focus, inside the track's border (not the site's, outside it); thicker
      // picked up.
      await expect(track(page, "Don't Panic")).toHaveCSS("outline-offset", "-2px");
      await page.keyboard.press("Space");
      await expect(track(page, "Don't Panic")).toHaveCSS("outline-width", "3px");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Space");
      await expect
        .poll(async () => (await titles(page)).slice(0, 3))
        .toEqual(["Shiver", "Don't Panic", "Spies"]);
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
      await step(page, "Everything's Not Lost", "ArrowUp", "ArrowUp"); // the last, under Parachutes
      await track(page, "Parachutes").focus(); // 0:46, so 4.6 s at ten times
      await page.keyboard.press("Enter");
      await expect(status(page)).toHaveText("Playing Everything's Not Lost", { timeout: 8000 });
    });

    test("after the last track, play stops and says so", async ({ page }) => {
      await step(page, "Parachutes", "ArrowDown", "ArrowDown", "ArrowDown"); // now the last
      await track(page, "Parachutes").click();
      await expect(status(page)).toHaveText("End of the playlist.", { timeout: 8000 });
      await page.getByRole("button", { name: "Play", exact: true }).click(); // starts it over
      await expect(status(page)).toHaveText("Playing Parachutes");
      await expect(page.locator("#now-time")).toHaveText(/^0:0\d \/ 0:46$/);
    });

    test("the playlist's name is no tab stop, and a press on it drags nothing", async ({
      page,
    }) => {
      const name = page.locator("#playlist .playlist-name");
      await expect(name).toHaveAttribute("tabindex", "-1");
      const box = await name.boundingBox();
      if (!box) throw new Error("not on screen");
      await page.mouse.move(box.x + 10, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + 10, box.y + 200, { steps: 8 });
      await expect(page.locator("[data-lp-clone]")).toHaveCount(0);
      await page.mouse.up();
    });

    test("previous and next follow the playlist's order after a move", async ({ page }) => {
      const prev = page.getByRole("button", { name: "Previous track" });
      const next = page.getByRole("button", { name: "Next track" });
      await expect(page.locator("#now-title")).toHaveText("Don't Panic"); // the first, paused
      await expect(prev).toBeDisabled();
      await step(page, "Yellow", "ArrowUp", "ArrowUp", "ArrowUp"); // now second
      await next.click(); // paused: it shows the track, and says so
      await expect(status(page)).toHaveText("Paused: Yellow");
      await expect(page.locator("#now-title")).toHaveText("Yellow");
      await expect(page.getByRole("progressbar", { name: "Played" })).toHaveAttribute(
        "aria-valuetext",
        "0:00 of 4:29",
      );
      await prev.click();
      await expect(status(page)).toHaveText("Paused: Don't Panic");
      await expect(prev).toBeDisabled();
    });

    test("play and pause run the clock", async ({ page }) => {
      const toggle = page.getByRole("button", { name: "Play", exact: true });
      await toggle.click();
      await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
      await expect(page.getByRole("progressbar", { name: "Played" })).not.toHaveAttribute(
        "aria-valuenow",
        "0",
      );
      await expect(status(page)).toHaveText("Playing Don't Panic");
      await page.getByRole("button", { name: "Pause", exact: true }).click();
      await expect(status(page)).toHaveText("Paused: Don't Panic");
      const time = await page.locator("#now-time").textContent();
      await page.waitForTimeout(600); // two ticks' worth: paused, the clock stands
      await expect(page.locator("#now-time")).toHaveText(time ?? "");
    });

    test("two ticked tracks swap places", async ({ page }) => {
      await page.getByRole("checkbox", { name: "Pick Shiver to swap" }).check();
      await expect(status(page)).toHaveText("Picked Shiver: tick another track to swap them");
      await page.getByRole("checkbox", { name: "Pick Yellow to swap" }).click(); // unticked by the swap
      await expect(status(page)).toHaveText("Swapped Shiver and Yellow");
      expect((await titles(page)).slice(0, 5)).toEqual([
        "Don't Panic",
        "Yellow",
        "Spies",
        "Sparks",
        "Shiver",
      ]);
      await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(0);
    });

    test("the times line up, the playing track's as the others'", async ({ page }) => {
      await track(page, "Shiver").click();
      const right = (title: string) =>
        track(page, title)
          .locator(".track-time")
          .evaluate((time) => Math.round(time.getBoundingClientRect().right));
      expect(await right("Shiver")).toBe(await right("Spies"));
    });

    test("the equaliser moves while playing, and stands still with reduced motion", async ({
      page,
    }) => {
      const bar = track(page, "Don't Panic").locator(".eq i").first();
      await page.getByRole("button", { name: "Play", exact: true }).click();
      await expect(bar).toHaveCSS("animation-name", "player-eq-a");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(bar).toHaveCSS("animation-name", "none");
    });
  });
