import { expect, type Page, test } from "@playwright/test";
import { dropped, moveOver, pickUp } from "./helpers.ts";

test.beforeEach(async ({ page }) => {
  await page.goto("/e2e/board.html");
});

/** The ids of a list's children, "_" for the Placeholder, the hidden card skipped. */
async function order(page: Page, listId: string) {
  return page
    .locator(`[data-lp-cards="${listId}"] > :not([data-lp-dragging])`)
    .evaluateAll((all) => all.map((element) => element.getAttribute("data-lp-card") ?? "_"));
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
  test.skip(browserName === "firefox", "headless Firefox's scrollbars take no room (GOTCHAS)");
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

test("a checked radio button in a card is still checked after its drag", async ({ page }) => {
  // The Clone copies it checked: in the same group, its insertion would uncheck the card's.
  await page.evaluate(() => {
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "pick";
    radio.checked = true;
    document.querySelector('[data-lp-card="a"]')?.append(radio);
  });
  await pickUp(page, "a", 30, 30);
  await expect(page.locator("[data-lp-clone] input")).toBeChecked();
  await page.mouse.up();
  await expect(page.locator('[data-lp-card="a"] input')).toBeChecked();
});

test("a form around the board reads a dragged card's named controls once", async ({ page }) => {
  await page.evaluate(() => {
    const root = document.getElementById("root") as HTMLElement;
    const form = document.createElement("form");
    root.before(form);
    form.append(root);
    // A form-associated custom element: each copy sets its value as it is made.
    customElements.define(
      "x-field",
      class extends HTMLElement {
        static formAssociated = true;
        constructor() {
          super();
          this.attachInternals().setFormValue("v");
        }
      },
    );
    // One whose value is a FormData: its entries go in a form whatever its `name`.
    customElements.define(
      "x-entries",
      class extends HTMLElement {
        static formAssociated = true;
        constructor() {
          super();
          const entries = new FormData();
          entries.append("entry", "w");
          this.attachInternals().setFormValue(entries);
        }
      },
    );
    document.querySelector('[data-lp-card="a"]')?.insertAdjacentHTML(
      "beforeend",
      `<input name="title" value="x"><textarea name="notes">y</textarea>
       <select name="tag"><option value="t" selected>t</option></select>
       <input type="checkbox" name="done" checked><input type="file" name="file">
       <x-field name="field"></x-field><x-entries></x-entries>
       <details name="more" open><summary>more</summary>z</details>
       <output name="sum">1</output><fieldset name="group"></fieldset><object name="thing"></object>`,
    );
  });
  const data = () =>
    page.evaluate(() =>
      [...new FormData(document.querySelector("form") as HTMLFormElement).entries()].map(
        ([key, value]) => `${key}=${typeof value === "string" ? value : "file"}`,
      ),
    );
  // The listed elements, which send nothing but are counted in `form.elements` by name.
  const listed = () =>
    page.evaluate(() => (document.querySelector("form") as HTMLFormElement).elements.length);
  const elements = await listed();
  const before = await data();
  expect(before).toEqual([
    "title=x",
    "notes=y",
    "tag=t",
    "done=on",
    "file=file",
    "field=v",
    "entry=w",
  ]);
  // Pressed at its top left, on its letter: its controls fill its middle.
  const box = await page.locator('[data-lp-card="a"]').boundingBox();
  if (!box) throw new Error("card a is not shown");
  await page.mouse.move(box.x + 12, box.y + 14);
  await page.mouse.down();
  await page.mouse.move(box.x + 42, box.y + 44, { steps: 4 });
  await expect(page.locator("[data-lp-clone]")).toHaveCount(1);
  expect(await data()).toEqual(before);
  expect(await listed()).toBe(elements);
  // Out of the form, not disabled: the copies look as the card's controls do.
  await expect(page.locator("[data-lp-clone] :disabled")).toHaveCount(0);
  // An open `<details>` copied into its exclusive group would close as it is inserted.
  await expect(page.locator("[data-lp-clone] details")).toHaveAttribute("open", "");
  await page.mouse.up();
});

test("a form around the board reads a card that is itself form-associated once", async ({
  page,
}) => {
  // Its Placeholder is a new element of its tag, inside the form, which sets its value as it is
  // made.
  await page.goto("/e2e/board.html?cards=entries");
  const data = await page.evaluate(() => {
    const root = document.getElementById("root") as HTMLElement;
    const form = document.createElement("form");
    root.before(form);
    form.append(root);
    return new FormData(form).getAll("entry");
  });
  expect(data).toHaveLength(7); // one per card
  await pickUp(page, "a", 30, 30);
  await expect(page.locator("[data-lp-placeholder]")).toHaveCount(1);
  expect(
    await page.evaluate(() =>
      new FormData(document.querySelector("form") as HTMLFormElement).getAll("entry"),
    ),
  ).toEqual(data);
  await page.mouse.up();
});

test("a card that is itself a checked radio button is still checked after its drag", async ({
  page,
}) => {
  await page.goto("/e2e/board.html?cards=radio");
  await pickUp(page, "a", 0, 40);
  await expect(page.locator("[data-lp-clone]")).toHaveCount(1);
  await expect(page.locator("[data-lp-clone]")).not.toHaveAttribute("name");
  await page.mouse.up();
  await expect(page.locator('[data-lp-card="a"]')).toBeChecked();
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

test("the Placeholder follows the pointer into another list, before a card or at its end", async ({
  page,
}) => {
  await pickUp(page, "a");
  await moveOver(page, '[data-lp-card="d"]', 0.25);
  await expect.poll(() => order(page, "doing")).toEqual(["_", "d"]);
  await moveOver(page, '[data-lp-card="d"]', 0.75);
  await expect.poll(() => order(page, "doing")).toEqual(["d", "_"]);
  await moveOver(page, '[data-lp-cards="done"]');
  await expect.poll(() => order(page, "done")).toEqual(["_"]);
  expect(await order(page, "doing")).toEqual(["d"]);
  await page.mouse.up();
});

test("a card from Doing, over To do, takes the width inside To do", async ({ page }) => {
  const list = page.locator('[data-lp-cards="todo"]');
  const inside = await list.evaluate((element) => element.clientWidth - 16);
  await pickUp(page, "d");
  await moveOver(page, '[data-lp-card="b"]', 0.25);
  const placeholder = list.locator("[data-lp-placeholder]");
  await expect(placeholder).toHaveCount(1);
  // Not card d's width (Doing has no scrollbar), nor b's (To do's cards are as wide as their text).
  expect((await placeholder.boundingBox())?.width).toBeCloseTo(inside, 0);
  await page.mouse.up();
});

test("drops a card below another in its own list", async ({ page }) => {
  await pickUp(page, "a");
  await moveOver(page, '[data-lp-card="b"]', 0.75);
  await page.mouse.up();
  expect(await dropped(page, "todo")).toEqual(["b", "a", "c", "e", "f", "g"]);
});

test("drops a card in another list, before its card", async ({ page }) => {
  await pickUp(page, "a");
  await moveOver(page, '[data-lp-card="d"]', 0.25);
  await page.mouse.up();
  expect(await dropped(page, "doing")).toEqual(["a", "d"]);
});

test("drops a card into an empty list", async ({ page }) => {
  await pickUp(page, "a");
  await moveOver(page, '[data-lp-cards="done"]');
  await page.mouse.up();
  expect(await dropped(page, "done")).toEqual(["a"]);
});

test("drops a card below a short list, in its column, at its end", async ({ page }) => {
  const doing = await page.locator('[data-lp-cards="doing"]').boundingBox();
  if (!doing) throw new Error("Doing is not shown");
  await pickUp(page, "a");
  // On the board's background, under Doing.
  await page.mouse.move(doing.x + doing.width / 2, doing.y + doing.height + 40, { steps: 8 });
  await page.mouse.up();
  expect(await dropped(page, "doing")).toEqual(["d", "a"]);
});

test("a release outside the board still ends the drag", async ({ page }) => {
  await pickUp(page, "a");
  // Off `root`, at the page's corner: the captured pointer still brings the release back.
  await page.mouse.move(4, 4, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator("[data-lp-clone], [data-lp-placeholder]")).toHaveCount(0);
  await expect(page.locator('[data-lp-card="a"]')).toBeVisible();
  expect(await dropped(page, "todo")).toEqual(["a", "b", "c", "e", "f", "g"]);
});

test("a click that moves 4 px or less changes nothing", async ({ page }) => {
  const before = await page.locator("#root").innerHTML();
  const box = await page.locator('[data-lp-card="a"]').boundingBox();
  if (!box) throw new Error("card a is not shown");
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 12, box.y + 12);
  await page.mouse.up();
  expect(await page.locator("#root").innerHTML()).toBe(before);
  expect(await dropped(page, "todo")).toEqual(["a", "b", "c", "e", "f", "g"]);
});

test("Esc during a drag puts everything back, and the release then drops nothing", async ({
  page,
}) => {
  await pickUp(page, "a");
  await moveOver(page, '[data-lp-card="d"]', 0.25);
  await expect.poll(() => order(page, "doing")).toEqual(["_", "d"]);
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-lp-clone], [data-lp-placeholder]")).toHaveCount(0);
  // The capture is given back at once: the page's other elements get the pointer again.
  const card = page.locator('[data-lp-card="a"]');
  expect(await card.evaluate((element) => element.hasPointerCapture(1))).toBe(false);
  await page.mouse.up();
  expect(await dropped(page, "doing")).toEqual(["d"]);
  expect(await dropped(page, "todo")).toEqual(["a", "b", "c", "e", "f", "g"]);
});

test("a press on a control inside a card starts no drag", async ({ page }) => {
  const button = await page.getByRole("button", { name: "remove a" }).boundingBox();
  if (!button) throw new Error("the button is not shown");
  await page.mouse.move(button.x + 5, button.y + 5);
  await page.mouse.down();
  await page.mouse.move(button.x + 60, button.y + 40, { steps: 6 });
  await expect(page.locator("[data-lp-clone]")).toHaveCount(0);
  await page.mouse.up();
});

test("auto-scrolls a tall list to drop a card at its end", async ({ page }) => {
  const todo = page.locator('[data-lp-cards="todo"]');
  const box = await todo.boundingBox();
  if (!box) throw new Error("To do is not shown");
  await pickUp(page, "d");
  // Rest the pointer just inside the list's bottom edge until it has scrolled to the end.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 8, { steps: 12 });
  await expect
    .poll(() => todo.evaluate((el) => el.scrollTop + el.clientHeight >= el.scrollHeight - 1))
    .toBe(true);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 6);
  await page.mouse.up();
  expect((await dropped(page, "todo"))?.at(-1)).toBe("d");
});

test("auto-scrolls a tall list upward, steadily, to drop a card at its top", async ({ page }) => {
  const todo = page.locator('[data-lp-cards="todo"]');
  await todo.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  const box = await todo.boundingBox();
  if (!box) throw new Error("To do is not shown");
  await pickUp(page, "d");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
  // Record the list's scroll offset every frame while the pointer rests near its top edge.
  await todo.evaluate((el) => {
    const offsets: number[] = [];
    (window as unknown as { offsets: number[] }).offsets = offsets;
    const record = () => {
      offsets.push(el.scrollTop);
      if (el.scrollTop > 0) requestAnimationFrame(record);
    };
    requestAnimationFrame(record);
  });
  await page.mouse.move(box.x + box.width / 2, box.y + 8, { steps: 4 });
  await expect.poll(() => todo.evaluate((el) => el.scrollTop)).toBe(0);
  const offsets = await page.evaluate(() => (window as unknown as { offsets: number[] }).offsets);
  // Never pushed back down (scroll anchoring does that when the scroll is written first).
  expect(offsets.every((top, i) => i === 0 || top <= (offsets[i - 1] as number))).toBe(true);
  await page.mouse.move(box.x + box.width / 2, box.y + 6);
  await page.mouse.up();
  expect((await dropped(page, "todo"))?.[0]).toBe("d");
});

test("drags a list by its title to after the next list", async ({ page }) => {
  const title = await page.locator('[data-lp-list="todo"] [data-lp-list-handle]').boundingBox();
  const doing = await page.locator('[data-lp-list="doing"]').boundingBox();
  if (!title || !doing) throw new Error("the lists are not shown");
  await page.mouse.move(title.x + 10, title.y + title.height / 2);
  await page.mouse.down();
  // Past Doing's middle.
  await page.mouse.move(doing.x + doing.width * 0.75, title.y + title.height / 2, { steps: 10 });
  await expect(page.locator('[data-lp-list="todo"]')).toHaveAttribute("data-lp-dragging", "");
  await page.mouse.up();
  const lists = (selector: string) =>
    page
      .locator(selector)
      .evaluateAll((all) => all.map((list) => list.getAttribute("data-lp-list")));
  await expect.poll(() => lists("#root > [data-lp-list]")).toEqual(["doing", "todo", "done"]);
  const fromBoard = await page.evaluate(() =>
    [...(window as unknown as { board: { lists(): Iterable<{ id: string }> } }).board.lists()].map(
      (list) => list.id,
    ),
  );
  expect(fromBoard).toEqual(["doing", "todo", "done"]);
  // Its cards went with it.
  expect(await dropped(page, "todo")).toEqual(["a", "b", "c", "e", "f", "g"]);
});

test("moves a focused card with the keyboard: it keeps the focus, and Space scrolls nothing", async ({
  page,
}) => {
  const focused = () =>
    page.evaluate(() => document.activeElement?.getAttribute("data-lp-card") ?? null);
  // The browser's scroll, which no wait sees for sure: Chrome's starts after the key (GOTCHAS).
  // So each Space that reaches the page with its default action still to come: none may.
  await page.evaluate(() => {
    const spaces: string[] = [];
    (window as unknown as { spaces: string[] }).spaces = spaces;
    addEventListener("keydown", (event) => {
      if (event.key === " " && !event.defaultPrevented) spaces.push(event.key);
    });
  });
  const spaces = () => page.evaluate(() => (window as unknown as { spaces: string[] }).spaces);
  await page.locator('[data-lp-card="b"]').focus();
  await page.keyboard.press(" ");
  await expect(page.locator('[data-lp-card="b"]')).toHaveAttribute("data-lp-grabbed", "");
  await page.keyboard.press("ArrowDown");
  expect(await focused()).toBe("b");
  await page.keyboard.press("ArrowDown");
  expect(await focused()).toBe("b");
  // Space drops it: neither the page nor To do (which scrolls) moves.
  const scrolled = () =>
    page.evaluate(() => [
      window.scrollY,
      document.querySelector('[data-lp-cards="todo"]')?.scrollTop,
    ]);
  const before = await scrolled();
  await page.keyboard.press(" ");
  expect(await focused()).toBe("b");
  expect(await spaces()).toEqual([]);
  await page.waitForTimeout(500); // a smooth scroll has started by then
  expect(await scrolled()).toEqual(before);
  expect(await dropped(page, "todo")).toEqual(["a", "c", "e", "b", "f", "g"]);
});

test("moves a picked-up card across lists with the arrows, and back with Esc", async ({ page }) => {
  const card = page.locator('[data-lp-card="b"]');
  await card.focus();
  await page.keyboard.press(" ");
  await page.keyboard.press("ArrowRight");
  expect(await dropped(page, "doing")).toEqual(["d", "b"]);
  await page.keyboard.press("ArrowRight");
  expect(await dropped(page, "done")).toEqual(["b"]);
  await expect(card).toBeFocused();
  await page.keyboard.press("Escape");
  expect(await dropped(page, "todo")).toEqual(["a", "b", "c", "e", "f", "g"]);
  await expect(card).toBeFocused();
  await expect(card).not.toHaveAttribute("data-lp-grabbed");
});

test("the focus leaving a picked-up card drops it where it is", async ({ page }) => {
  const card = page.locator('[data-lp-card="b"]');
  await card.focus();
  await page.keyboard.press(" ");
  await page.keyboard.press("ArrowRight");
  await page.locator('[data-lp-card="a"]').focus();
  await expect(card).not.toHaveAttribute("data-lp-grabbed");
  expect(await dropped(page, "doing")).toEqual(["d", "b"]);
});

test("moves a list with the keyboard by its title, then back with Esc", async ({ page }) => {
  const lists = () =>
    page
      .locator("#root > [data-lp-list]")
      .evaluateAll((all) => all.map((list) => list.getAttribute("data-lp-list")));
  const title = page.locator('[data-lp-list="todo"] [data-lp-list-handle]');
  await title.focus();
  await page.keyboard.press(" ");
  await expect(page.locator('[data-lp-list="todo"]')).toHaveAttribute("data-lp-grabbed", "");
  await page.keyboard.press("ArrowRight");
  expect(await lists()).toEqual(["doing", "todo", "done"]);
  await expect(title).toBeFocused();
  await page.keyboard.press("Escape");
  expect(await lists()).toEqual(["todo", "doing", "done"]);
  await expect(title).toBeFocused();
  expect(await dropped(page, "todo")).toEqual(["a", "b", "c", "e", "f", "g"]);
});

test("a card removed with its × during a drag leaves the page and the Board in step", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await pickUp(page, "a", 30, 30);
  await expect(page.locator("[data-lp-clone]")).toHaveCount(1);
  // The × by keyboard: the pointer is busy dragging.
  await page.getByRole("button", { name: "remove c" }).press("Enter");
  // Off the Board, still shown: `mount` writes nothing until the drag ends.
  await expect(page.locator('[data-lp-card="c"]')).toHaveCount(1);
  // Before the stale c: the drop skips it and goes before e, the next card the Board holds.
  await moveOver(page, '[data-lp-card="c"]', 0.25);
  await page.mouse.up();
  await expect(page.locator("[data-lp-clone], [data-lp-placeholder]")).toHaveCount(0);
  await expect(page.locator('[data-lp-card="c"]')).toHaveCount(0);
  expect(await dropped(page, "todo")).toEqual(["b", "a", "e", "f", "g"]);
  expect(errors).toEqual([]);
});

test("a renamed, picked-up card keeps the focus and the pick-up on its new element", async ({
  page,
}) => {
  await page.locator('[data-lp-card="b"]').focus();
  await page.keyboard.press(" ");
  await page.evaluate(() => {
    document.querySelector('[data-lp-card="b"]')?.setAttribute("data-old", "");
    const { board } = window as unknown as {
      board: { updateCard(card: { id: string; title: string }): void };
    };
    board.updateCard({ id: "b", title: "renamed" });
  });
  const card = page.locator('[data-lp-card="b"]');
  // The Renderer's new element took the old one's place (the page draws a card from its id).
  await expect(card).toHaveCount(1);
  await expect(card).not.toHaveAttribute("data-old");
  await expect(card).toBeFocused();
  await expect(card).toHaveAttribute("data-lp-grabbed", "");
  await page.keyboard.press("ArrowDown");
  expect(await dropped(page, "todo")).toEqual(["a", "c", "b", "e", "f", "g"]);
  await expect(card).toBeFocused();
});

test("a pointer drag's drop is announced in the live region", async ({ page }) => {
  await pickUp(page, "a");
  await expect(page.locator("[data-lp-live]")).toContainText("Picked up");
  await moveOver(page, '[data-lp-card="d"]', 0.25);
  await page.mouse.up();
  await expect(page.locator("[data-lp-live]")).toContainText("doing, position 1 of 2.");
  await expect(page.locator("[data-lp-live]")).toContainText("Dropped");
});

test("a click on a list's title activates the list; the click after a drag cancelled with Esc, nothing", async ({
  page,
}) => {
  const activated = () =>
    page.evaluate(() => (window as unknown as { activated: string[] }).activated);
  // The pointer is captured on the list, so Chrome sends the click to the list, not its title.
  await page.locator('[data-lp-list="todo"] [data-lp-list-handle]').click();
  expect(await activated()).toEqual(["list:todo"]);
  // Chrome fires no click after a drop, but does after a drag abandoned with Esc and released over
  // the card: the engine swallows it.
  const box = await page.locator('[data-lp-card="a"]').boundingBox();
  if (!box) throw new Error("card a is not shown");
  await pickUp(page, "a");
  await page.keyboard.press("Escape");
  await page.mouse.move(box.x + 10, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  expect(await activated()).toEqual(["list:todo"]);
});

// A list pressed by its handle holds the pointer capture, so a click on a button handle goes to
// the list: it activates and submits nothing, and so does Enter, with or without `onActivate`.
// An `<input>` card of type `submit`, `image` or `reset` submits or resets; of type `button`, only
// its click.
for (const [query, item, follows, activates, clicks] of [
  ["cards=link", "[data-lp-card]", 1, 1, 1],
  ["cards=button", "[data-lp-card]", 1, 1, 1],
  ["cards=input-submit", "[data-lp-card]", 1, 1, 1],
  ["cards=input-image", "[data-lp-card]", 1, 1, 1],
  ["cards=input-reset", "[data-lp-card]", 1, 1, 1],
  ["cards=input-button", "[data-lp-card]", 0, 1, 1],
  ["handles=button", "[data-lp-list-handle]", 0, 1, 0],
  ["handles=button&activate=false", "[data-lp-list-handle]", 0, 0, 0],
] as const) {
  test(`Enter on ${query} does what its pointer click does, once`, async ({ page }) => {
    await page.goto(`/e2e/board.html?${query}`);
    // A link is followed (its hash), a submit button submits the form around the board.
    await page.evaluate(() => {
      const done: string[] = [];
      (window as unknown as { done: string[] }).done = done;
      addEventListener("hashchange", () => done.push(location.hash));
      const root = document.getElementById("root") as HTMLElement;
      const form = document.createElement("form");
      root.before(form);
      form.append(root);
      for (const button of form.querySelectorAll("button")) button.type = "submit";
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        done.push(`submit ${event.submitter?.textContent}`);
      });
      form.addEventListener("reset", () => done.push("reset"));
      // The clicks that reach an item itself (a handle's pointer click goes to its list).
      const clicked: Element[] = [];
      (window as unknown as { clicked: Element[] }).clicked = clicked;
      addEventListener("click", (event) => {
        const target = event.target as Element;
        if (target.matches("[data-lp-card], [data-lp-list-handle]")) clicked.push(target);
      });
    });
    // What the last action did: its activations, how many links followed or forms submitted or
    // reset, and the clicks on the item.
    const did = () =>
      page.evaluate(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50)); // a hashchange fires later
        const { activated, done, clicked } = window as unknown as {
          activated: string[];
          done: string[];
          clicked: Element[];
        };
        return {
          activated: activated.splice(0).length,
          done: done.splice(0).length,
          clicked: clicked.splice(0).length,
        };
      });
    const expected = { activated: activates, done: follows, clicked: clicks };
    const items = page.locator(item);
    await items.nth(0).click();
    expect(await did()).toEqual(expected);
    await items.nth(1).focus();
    await page.keyboard.press("Enter");
    expect(await did()).toEqual(expected);
    // Held down: once too (L15.3).
    await items.nth(2).focus();
    for (let i = 0; i < 3; i++) await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    expect(await did()).toEqual(expected);
  });
}

test("Enter on a link card after a drag released outside the board activates it and follows it", async ({
  page,
}) => {
  // Firefox's click from Enter on a link has `detail` 1, as a pointer's: not a drag's end.
  await page.goto("/e2e/board.html?cards=link");
  await pickUp(page, "a", 30, 30);
  await page.keyboard.press("Escape");
  await page.mouse.move(5, 700, { steps: 4 });
  await page.mouse.up();
  await page.locator('[data-lp-card="b"]').focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#b$/);
  expect(await activatedOn(page)).toEqual(["card:b"]);
});

test("a card that is itself a button drags, and activates on a click, not on Space", async ({
  page,
}) => {
  await page.goto("/e2e/board.html?cards=button");
  const activated = () =>
    page.evaluate(() => (window as unknown as { activated: string[] }).activated);
  await pickUp(page, "a");
  await moveOver(page, '[data-lp-card="c"]', 0.75);
  await page.mouse.up();
  expect(await dropped(page, "todo")).toEqual(["b", "c", "a", "e", "f", "g"]);
  await page.locator('[data-lp-card="b"]').click();
  expect(await activated()).toEqual(["card:b"]);
  // A button clicks on Space's keyup: picked up and dropped, it is not activated.
  await page.locator('[data-lp-card="e"]').focus();
  for (const key of ["Space", "ArrowDown", "Space"]) await page.keyboard.press(key);
  expect(await dropped(page, "todo")).toEqual(["b", "c", "a", "f", "e", "g"]);
  expect(await activated()).toEqual(["card:b"]);
});

/** Counts the clicks that reach `window` with their default (a link followed, a form submitted). */
async function countClicks(page: Page) {
  await page.evaluate(() => {
    const clicks: string[] = [];
    (window as unknown as { clicks: string[] }).clicks = clicks;
    addEventListener("click", (event) => {
      if (!event.defaultPrevented) clicks.push((event.target as Element).outerHTML);
    });
  });
  return () => page.evaluate(() => (window as unknown as { clicks: string[] }).clicks.splice(0));
}

const activatedOn = (page: Page) =>
  page.evaluate(() => (window as unknown as { activated: string[] }).activated.splice(0));

for (const [query, selector, what] of [
  ["cards=button", '[data-lp-card="b"]', "card:b"],
  ["cards=link", '[data-lp-card="b"]', "card:b"],
  ["handles=button", '[data-lp-list="doing"] > [data-lp-list-handle]', "list:doing"],
] as const) {
  test(`Enter held on ${query} activates once, and its default runs at most once`, async ({
    page,
  }) => {
    await page.goto(`/e2e/board.html?${query}`);
    const clicks = await countClicks(page);
    // The repeats whose default goes on: Chrome follows a link once, so its clicks alone don't
    // show them there.
    await page.evaluate(() => {
      const repeats: string[] = [];
      (window as unknown as { repeats: string[] }).repeats = repeats;
      addEventListener("keydown", (event) => {
        if (event.repeat && !event.defaultPrevented) repeats.push(event.key);
      });
    });
    await page.locator(selector).focus();
    // A key already down sends a repeat (GOTCHAS).
    for (let i = 0; i < 3; i++) await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    expect(await activatedOn(page)).toEqual([what]);
    expect((await clicks()).length).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => (window as unknown as { repeats: string[] }).repeats)).toEqual(
      [],
    );
  });
}

for (const cards of ["button", "link"]) {
  test(`Enter on a picked-up ${cards} card activates nothing and clicks nothing`, async ({
    page,
  }) => {
    await page.goto(`/e2e/board.html?cards=${cards}`);
    const clicks = await countClicks(page);
    await page.locator('[data-lp-card="b"]').focus();
    await page.keyboard.press("Space");
    await expect(page.locator('[data-lp-card="b"]')).toHaveAttribute("data-lp-grabbed", "");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    expect(await activatedOn(page)).toEqual([]);
    expect(await clicks()).toEqual([]);
  });
}

for (const [cards, name] of [
  ["", "a plain"],
  ["button", "a button"],
  ["input-submit", "an <input type=submit>"],
]) {
  test(`Space held on ${name} card picks it up, scrolls nothing, activates and clicks nothing`, async ({
    page,
  }) => {
    await page.goto(`/e2e/board.html?cards=${cards}`);
    const clicks = await countClicks(page);
    await page.locator('[data-lp-card="b"]').focus();
    for (let i = 0; i < 4; i++) await page.keyboard.down(" ");
    await page.keyboard.up(" ");
    await expect(page.locator('[data-lp-card="b"]')).toHaveAttribute("data-lp-grabbed", "");
    // Chrome scrolls smoothly, after the key: a page that didn't scroll is seen only by waiting.
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(await activatedOn(page)).toEqual([]);
    expect(await clicks()).toEqual([]);
  });
}

test("a button card's Placeholder is neither reachable, nor announced, nor a form's button", async ({
  page,
}) => {
  await page.goto("/e2e/board.html?cards=button");
  // A form around the board, with two text fields: Enter in one submits only by a submit button.
  await page.evaluate(() => {
    const root = document.getElementById("root") as HTMLElement;
    const form = document.createElement("form");
    root.before(form);
    form.append(root);
    form.insertAdjacentHTML("beforeend", '<input id="one"><input id="two">');
    const submitters: string[] = [];
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      submitters.push(event.submitter?.outerHTML ?? "none");
    });
    (window as unknown as { submitters: string[] }).submitters = submitters;
  });
  await pickUp(page, "a");
  const placeholder = page.locator("[data-lp-placeholder]");
  await expect(placeholder).toHaveCount(1);
  // Cards b, c, e, f, g and d: the hidden card a and the Placeholder are no buttons to anyone.
  await expect(page.getByRole("button")).toHaveCount(6);
  expect(await placeholder.evaluate((element) => element.matches(":default"))).toBe(false);
  const focused = await placeholder.evaluate((element) => {
    (element as HTMLElement).focus();
    return document.activeElement === element;
  });
  expect(focused).toBe(false);
  await page.locator("#one").focus();
  await page.keyboard.press("Enter");
  await page.mouse.up();
  expect(
    await page.evaluate(() => (window as unknown as { submitters: string[] }).submitters),
  ).toEqual([]);
});

for (const cards of ["link", "image"]) {
  test(`a press on ${cards === "link" ? "a link card" : "a card's image"} drags the card, not the browser's own drag`, async ({
    page,
  }) => {
    await page.goto(`/e2e/board.html?cards=${cards}`);
    const pressed = cards === "link" ? '[data-lp-card="a"]' : '[data-lp-card="a"] img';
    const box = await page.locator(pressed).boundingBox();
    if (!box) throw new Error(`${pressed} is not shown`);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await moveOver(page, '[data-lp-card="c"]', 0.75);
    await page.mouse.up();
    expect(await dropped(page, "todo")).toEqual(["b", "c", "a", "e", "f", "g"]);
  });
}

test("the Placeholder never shows in a list canMove refuses, and a drop there moves nothing", async ({
  page,
}) => {
  await page.goto("/e2e/board.html?refuse=doing");
  await pickUp(page, "a");
  await moveOver(page, '[data-lp-card="d"]', 0.25);
  await moveOver(page, '[data-lp-cards="doing"]', 0.9);
  await expect(page.locator('[data-lp-cards="doing"] [data-lp-placeholder]')).toHaveCount(0);
  await page.mouse.up();
  expect(await dropped(page, "doing")).toEqual(["d"]);
});

test("with mount moving the elements (moveElements: false), a pick-up keeps the focus", async ({
  page,
}) => {
  await page.goto("/e2e/board.html?moveElements=false");
  const card = page.locator('[data-lp-card="b"]');
  await card.focus();
  await page.keyboard.press(" ");
  // To another list: mount must move the focused card itself, Chrome blurs it, and the engine
  // takes the focus back once the move is drawn.
  await page.keyboard.press("ArrowRight");
  await expect(card).toBeFocused();
  await expect(card).toHaveAttribute("data-lp-grabbed", "");
  expect(await dropped(page, "doing")).toEqual(["d", "b"]);
  await page.keyboard.press("ArrowLeft");
  await expect(card).toBeFocused();
  await expect(card).toHaveAttribute("data-lp-grabbed", "");
  expect(await dropped(page, "todo")).toEqual(["a", "b", "c", "e", "f", "g"]);
});

test("with mount moving the elements (moveElements: false), Esc gives the focus back", async ({
  page,
}) => {
  await page.goto("/e2e/board.html?moveElements=false");
  const card = page.locator('[data-lp-card="b"]');
  await card.focus();
  await page.keyboard.press(" ");
  await page.keyboard.press("ArrowRight");
  expect(await dropped(page, "doing")).toEqual(["d", "b"]);
  // mount moves the card back, which blurs it (Chrome); the engine refocuses it once drawn.
  await page.keyboard.press("Escape");
  await expect(card).toBeFocused();
  await expect(card).not.toHaveAttribute("data-lp-grabbed");
  expect(await dropped(page, "todo")).toEqual(["a", "b", "c", "e", "f", "g"]);
});

test("a picked-up card that mount moves for an outside change keeps the focus and the pick-up", async ({
  page,
}) => {
  await page.goto("/e2e/board.html");
  const card = page.locator('[data-lp-card="b"]');
  await card.focus();
  await page.keyboard.press(" ");
  // An app putting back a failed save's order: a Board change the engine did not make.
  await page.evaluate(() => {
    const { board } = window as unknown as {
      board: { moveCard(id: string, listId: string, beforeId: string | null): void };
    };
    board.moveCard("b", "doing", null);
  });
  await expect(card).toBeFocused();
  await expect(card).toHaveAttribute("data-lp-grabbed", "");
  expect(await dropped(page, "doing")).toEqual(["d", "b"]);
  await page.keyboard.press("ArrowUp");
  expect(await dropped(page, "doing")).toEqual(["b", "d"]);
});

test("the drag's Esc reaches no Esc handler of the page; the next Esc does", async ({ page }) => {
  await page.evaluate(() => {
    const target = window as unknown as { escapes: number };
    target.escapes = 0;
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") target.escapes += 1;
    });
  });
  const escapes = () => page.evaluate(() => (window as unknown as { escapes: number }).escapes);
  await pickUp(page, "a");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  expect(await escapes()).toBe(0);
  await page.keyboard.press("Escape"); // no drag: the page's own
  expect(await escapes()).toBe(1);
});

test("Esc held down: its repeats, after it cancels a drag, reach no Esc handler either", async ({
  page,
}) => {
  await page.evaluate(() => {
    const target = window as unknown as { escapes: boolean[] };
    target.escapes = [];
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") target.escapes.push(event.repeat);
    });
  });
  const escapes = () => page.evaluate(() => (window as unknown as { escapes: boolean[] }).escapes);
  await pickUp(page, "a");
  // Playwright's `down` of a key already down is a repeat (`repeat: true`), as a held key's.
  for (let i = 0; i < 3; i++) await page.keyboard.down("Escape");
  await page.keyboard.up("Escape");
  // The press focused the card; hiding it took the focus (Chrome): Esc gives it back.
  await expect(page.locator('[data-lp-card="a"]')).toBeFocused();
  await page.mouse.up();
  expect(await escapes()).toEqual([]);
  await page.keyboard.down("Escape"); // pressed again: the page's own, repeats too
  await page.keyboard.down("Escape");
  await page.keyboard.up("Escape");
  expect(await escapes()).toEqual([false, true]);
});

test("the Clone keeps the card's look: its own class, white on the demo page", async ({ page }) => {
  await pickUp(page, "a", 30, 30);
  const clone = page.locator("[data-lp-clone]");
  await expect(clone).toHaveClass("card");
  await expect(clone).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.mouse.up();
});
