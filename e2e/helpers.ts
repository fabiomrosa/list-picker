// What the browser tests share: a press and a move of the pointer, the Board against the DOM.
import { expect, type Page } from "@playwright/test";

/** Presses card `id` on its text (not its button), then moves the pointer by (dx, dy). */
export async function pickUp(page: Page, id: string, dx = 20, dy = 0) {
  const box = await page.locator(`[data-lp-card="${id}"]`).boundingBox();
  if (!box) throw new Error(`card ${id} is not shown`);
  await page.mouse.move(box.x + 10, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 10 + dx, box.y + box.height / 2 + dy, { steps: 4 });
}

/** Moves the pressed pointer over `selector`'s box, at `fraction` of its height. */
export async function moveOver(page: Page, selector: string, fraction = 0.5) {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`${selector} is not shown`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * fraction, { steps: 8 });
}

/** Each list's card ids, in the DOM and on the Board: equal after every drop. */
export async function inStep(page: Page) {
  return page.evaluate(() => {
    const { board } = window as unknown as {
      board: { lists(): Iterable<{ id: string }>; cards(id: string): Iterable<{ id: string }> };
    };
    const ids = (cards: Iterable<{ id: string }>) => [...cards].map((card) => card.id);
    const dom = (id: string) =>
      [...document.querySelectorAll(`[data-lp-cards="${id}"] > [data-lp-card]`)].map(
        (card) => card.getAttribute("data-lp-card") ?? "",
      );
    return [...board.lists()].map(({ id }) => ({ id, board: ids(board.cards(id)), dom: dom(id) }));
  });
}

/** The Board's card ids in list `id`, checked against the DOM. */
export async function dropped(page: Page, id: string) {
  const lists = await inStep(page);
  for (const list of lists) expect(list.dom).toEqual(list.board);
  return lists.find((list) => list.id === id)?.board;
}
