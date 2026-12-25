// The Board demo, in vanilla, React and Angular, each the same: a board whose cards and lists move
// by pointer and keyboard, Doing holding 3 cards (`canMove`), a card or a list opened by a click or
// Enter (`onActivate`), in the home's skins; loaded from a pretend server that saves each move, its
// requests shown, a failed save putting the server's order back. No page error, no warning.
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

const requests = (page: Page) => page.getByRole("list", { name: "Requests, newest first" });

/**
 * The next frame: a framework that draws after the key (zoneless Angular) has drawn the step, as
 * it has between a person's keys.
 */
const drawn = (page: Page) =>
  page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));

/** Picks up `id` by keyboard and steps it once with `key`. */
async function step(page: Page, id: string, key: string) {
  await card(page, id).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press(key);
  await drawn(page);
  await page.keyboard.press("Space");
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
      await page.goto(`${config.base}demos/board/${framework}/`);
      await expect(card(page, "a")).toBeVisible(); // loaded from the server
    });
    test.afterEach(() => expect(problems).toEqual([]));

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

      await step(page, "b", "ArrowRight"); // Doing has 2: the third fits
      await step(page, "c", "ArrowRight"); // Doing is full: the step goes past it, to Done's top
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
      await drawn(page);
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
      await expect(page.locator('#board [data-lp-cards="todo"]')).toHaveCSS(
        "flex-direction",
        "column",
      );
    });

    test("each move is saved: its request shows, and a reload keeps the order", async ({
      page,
    }) => {
      await expect(requests(page).getByRole("listitem")).toHaveText(["GET /board → 200 OK"]);
      await step(page, "b", "ArrowRight"); // to Doing, at the same place: between d and e
      await expect(requests(page).getByRole("listitem").first()).toHaveText(
        'PATCH /cards/b {"toListId":"doing","prevId":"d","nextId":"e"} → 200 OK',
      );
      await page.reload();
      await expect(card(page, "a")).toBeVisible();
      expect(await ids(page)).toMatchObject({ todo: ["a", "c"], doing: ["d", "b", "e"] });

      await page.getByRole("button", { name: "Reset the data" }).click();
      await expect(status(page)).toHaveText("Reset: the starting board.");
      await expect
        .poll(() => ids(page))
        .toMatchObject({ todo: ["a", "b", "c"], doing: ["d", "e"] });
    });

    test("a failed save puts the server's order back, and says so", async ({ page }) => {
      const fail = page.getByRole("checkbox", { name: "Fail the next save" });
      await fail.check();
      await step(page, "a", "ArrowDown");
      expect(await ids(page)).toMatchObject({ todo: ["b", "a", "c"] }); // shown at once
      // Newest first: the server's order fetched again, after the failed save.
      await expect(requests(page).getByRole("listitem")).toHaveText([
        "GET /board → 200 OK",
        'PATCH /cards/a {"toListId":"todo","prevId":"b","nextId":"c"} → 500 Server error',
        "GET /board → 200 OK",
      ]);
      await expect(status(page)).toHaveText(
        "Not saved: the server answered an error, so the board goes back to its order.",
      );
      await expect.poll(() => ids(page)).toMatchObject({ todo: ["a", "b", "c"] });
      await expect(fail).not.toBeChecked(); // it failed once

      // Putting the order back saved nothing: the next request is the next move's.
      await step(page, "d", "ArrowLeft");
      await expect(requests(page).getByRole("listitem")).toHaveText([
        'PATCH /cards/d {"toListId":"todo","prevId":null,"nextId":"a"} → 200 OK',
        "GET /board → 200 OK",
        'PATCH /cards/a {"toListId":"todo","prevId":"b","nextId":"c"} → 500 Server error',
        "GET /board → 200 OK",
      ]);
    });

    test("a move made while the server's order is fetched is kept, then saved", async ({
      page,
    }) => {
      await page.getByRole("checkbox", { name: "Fail the next save" }).check();
      await step(page, "a", "ArrowDown");
      // The 500 is in: the server's order is now being fetched, for 400 ms. Seen at the next frame
      // (expect's own polling can take longer than that).
      await page.waitForFunction(
        () =>
          document
            .querySelector('[aria-label="Requests, newest first"] li')
            ?.textContent?.endsWith("500 Server error"),
        null,
        { polling: "raf" },
      );
      await step(page, "d", "ArrowLeft"); // during that fetch: the order isn't put back over it
      await expect(requests(page).getByRole("listitem")).toHaveText([
        "GET /board → 200 OK", // fetched again once d was saved, and put back
        'PATCH /cards/d {"toListId":"todo","prevId":null,"nextId":"b"} → 200 OK',
        "GET /board → 200 OK",
        'PATCH /cards/a {"toListId":"todo","prevId":"b","nextId":"c"} → 500 Server error',
        "GET /board → 200 OK",
      ]);
      const settled = { todo: ["a", "d", "b", "c"], doing: ["e"] };
      await expect.poll(() => ids(page)).toMatchObject(settled);
      await page.reload();
      await expect(card(page, "a")).toBeVisible();
      expect(await ids(page)).toMatchObject(settled); // the server's order, as the page shows it
    });

    test("the order is put back once no save is in flight, and fetched once", async ({ page }) => {
      await page.getByRole("checkbox", { name: "Fail the next save" }).check();
      await step(page, "a", "ArrowDown");
      await step(page, "d", "ArrowLeft"); // saved while a's save fails
      await expect
        .poll(() => ids(page))
        .toMatchObject({ todo: ["a", "d", "b", "c"], doing: ["e"] });
      await step(page, "e", "ArrowLeft");
      await expect(requests(page).getByRole("listitem")).toHaveText([
        'PATCH /cards/e {"toListId":"todo","prevId":null,"nextId":"a"} → 200 OK',
        "GET /board → 200 OK", // once d's save was in
        'PATCH /cards/d {"toListId":"todo","prevId":null,"nextId":"b"} → 200 OK',
        'PATCH /cards/a {"toListId":"todo","prevId":"b","nextId":"c"} → 500 Server error',
        "GET /board → 200 OK",
      ]);
    });

    test("the demo's code is the board, the saving and the server", async ({ page }) => {
      await expect(page.getByRole("radiogroup", { name: "Files" }).getByRole("radio")).toHaveCount(
        3,
      );
      for (const file of [
        framework === "react" ? "board.tsx" : "board.ts",
        "saving.ts",
        "fake-server.ts",
      ])
        await expect(page.getByRole("radio", { name: file, exact: true })).toBeAttached();
    });
  });

test("the switcher goes between the Board demo's three frameworks", async ({ page }) => {
  await page.goto(`${config.base}demos/board/vanilla/`);
  const frameworks = page.getByRole("list", { name: "Framework" });
  await frameworks.getByRole("link", { name: "React" }).click();
  await expect(page).toHaveURL(/\/demos\/board\/react\/$/);
  await expect(frameworks.getByRole("link", { name: "React" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await frameworks.getByRole("link", { name: "Angular" }).click();
  await expect(page).toHaveURL(/\/demos\/board\/angular\/$/);
  await frameworks.getByRole("link", { name: "Vanilla" }).click();
  await expect(page).toHaveURL(/\/demos\/board\/vanilla\/$/);
});
