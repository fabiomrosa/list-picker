// Each demo's code is its files, as they run: every script of src/demos/<demo>/<framework>/, then
// those of src/demos/<demo>/ its frameworks share, chosen one at a time, shows exactly what the
// file holds.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import config from "../astro.config.mjs";

const root = new URL("../src/demos/", import.meta.url);
const folders = existsSync(root)
  ? readdirSync(root, { recursive: true, encoding: "utf8" }).filter((p) => p.endsWith("Demo.astro"))
  : [];

test("each demo's code is its files", async ({ page }) => {
  test.skip(folders.length === 0, "no demos yet");
  for (const demo of folders.map((p) => p.slice(0, -"Demo.astro".length))) {
    expect((await page.goto(`${config.base}demos/${demo}`))?.status(), demo).toBe(200);
    const scripts = (folder: string) =>
      readdirSync(new URL(folder, root))
        .filter((f) => /\.(ts|tsx|js|jsx)$/.test(f) && !/\.(d|test)\./.test(f))
        .map((f) => `${folder}${f}`);
    const files = [...scripts(demo), ...scripts(demo.replace(/[^/]+\/$/, ""))];
    const radios = page.getByRole("radiogroup", { name: "Files" }).getByRole("radio");
    await expect(radios).toHaveCount(files.length);
    for (const file of files) {
      await page.getByRole("radio", { name: file.split("/").at(-1), exact: true }).check();
      const shown = await page.locator("#code .code-block:not([hidden]) code").textContent();
      expect(shown, file).toBe(readFileSync(new URL(file, root), "utf8"));
    }
  }
});
