// Every page of the site, found from the home by its links: each link inside the site answers, no
// page scrolls sideways from 320 to 1400px, none breaks WCAG A or AA (axe), the skip link, and the
// theme button.
import { createRequire } from "node:module";
import { expect, type Page, test } from "@playwright/test";
import config from "../astro.config.mjs";

const start = config.base ?? "/"; // where GitHub Pages serves the site
/** Every 40px, and each side of the layout's breakpoints (448px, 49rem). */
const STEPS = Array.from({ length: 28 }, (_, i) => 320 + i * 40);
const WIDTHS = [...STEPS, 375, 448, 449, 783, 784, 785];

/** The site's pages, from the home through every link that stays in the site. */
async function pages(page: Page): Promise<string[]> {
  const found = [start];
  for (let i = 0; i < found.length; i++) {
    await page.goto(found[i] as string);
    const origin = new URL(page.url()).origin;
    const hrefs = await page.$$eval("a[href]", (links) =>
      links.map((a) => (a as HTMLAnchorElement).href),
    );
    for (const href of hrefs) {
      const url = new URL(href);
      if (url.origin === origin && url.pathname.startsWith(start) && !found.includes(url.pathname))
        found.push(url.pathname);
    }
  }
  return found;
}

test("every link inside the site answers", async ({ page, request }) => {
  for (const path of await pages(page)) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
  }
});

test("no page scrolls sideways from 320 to 1400px", async ({ page }) => {
  for (const path of await pages(page)) {
    await page.goto(path);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      const wider = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(wider, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});

const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

// Each page in each look: both themes, both ends of the layout, every skin where they're chosen.
for (const colorScheme of ["light", "dark"] as const)
  for (const width of [320, 1280])
    test(`no page breaks WCAG A or AA (axe), ${colorScheme}, ${width}px`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width, height: 800 });
      const violations: string[] = [];
      for (const path of await pages(page)) {
        await page.goto(path);
        // Every skin, by the chooser's radios; a skinned board is checked once drawn (a demo's
        // comes from its pretend server).
        const skins = page.locator('input[type="radio"][name="skin"]');
        if (await skins.count()) await page.locator("[data-lp-card]").first().waitFor();
        for (const skin of (await skins.count()) ? await skins.all() : [undefined]) {
          await skin?.check();
          await page.addScriptTag({ path: AXE });
          const found = await page.evaluate(async () => {
            // @ts-expect-error: axe, added by the script tag
            const { violations } = await axe.run(document, {
              runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
            });
            return violations.map(
              (v: { id: string; nodes: { target: string[] }[] }) =>
                `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
            );
          });
          const look = skin ? ` (${await skin.getAttribute("value")})` : "";
          violations.push(...found.map((v: string) => `${path}${look} ${v}`));
        }
      }
      expect(violations).toEqual([]);
    });

test("the header is one sticky row from 49rem, static below", async ({ page }) => {
  await page.goto(start);
  const header = page.locator(".site-header");
  await page.setViewportSize({ width: 783, height: 800 });
  await expect(header).toHaveCSS("position", "static");
  await page.setViewportSize({ width: 784, height: 800 });
  await expect(header).toHaveCSS("position", "sticky");
  expect((await header.boundingBox())?.height ?? 0, "one row at 784px").toBeLessThan(80);
});

test("the first Tab reaches the skip link, which leads to the content", async ({ page }) => {
  await page.goto(start);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to the content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await skip.press("Enter");
  await expect(page).toHaveURL(/#content$/);
});

test("the theme button cycles auto, light, dark, and is remembered", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(start);
  const button = page.locator("button.theme");
  const root = page.locator("html");
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await background();
  await expect(button).toHaveAccessibleName("Theme: automatic (switch to light)");
  await button.click();
  await expect(root).toHaveAttribute("data-theme", "light");
  await button.click();
  await expect(root).toHaveAttribute("data-theme", "dark");
  expect(await background(), "the dark tokens apply").not.toBe(light);
  await page.reload();
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(button).toHaveAccessibleName("Theme: dark (switch to automatic)");
  await button.click();
  await page.reload();
  await expect(root).not.toHaveAttribute("data-theme", /./);
  await expect(button).toHaveAccessibleName("Theme: automatic (switch to light)");
  expect(await background(), "automatic follows the system").toBe(light);
});

test("the sticky header never hides what has the focus", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${start}demos/player/vanilla/`);
  const header = await page.locator(".site-header").boundingBox();
  const track = page.locator("#playlist [data-lp-card]").nth(3);
  // The track just below the top of the window, under the header, then focused.
  await track.evaluate((row) => scrollBy(0, row.getBoundingClientRect().top - 20));
  await track.focus();
  expect((await track.boundingBox())?.y).toBeGreaterThanOrEqual(header?.height ?? 0);
});

test("a table wider than the page scrolls by keyboard too", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`${start}core/`);
  const table = page.locator(".table-scroll").first();
  await expect(table).toHaveAttribute("tabindex", "0");
  await expect(table).toHaveAccessibleName(/./);
});

test("the old site's package pages lead to the new ones (npm's Homepage links)", async ({
  page,
}) => {
  for (const name of ["core", "vanilla", "react"]) {
    await page.goto(`${start}${name}.html`);
    await expect(page).toHaveURL(new RegExp(`${start}${name}/$`));
  }
});
