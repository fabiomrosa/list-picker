// The home's Install: the framework (when there are several) and the package manager choose the
// command, which copies as shown; a "Coming soon" framework has no manager to choose.
import { expect, test } from "@playwright/test";
import config from "../astro.config.mjs";

test("Install's choosers make the command, and copy copies it", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(config.base ?? "/");
  const frameworks = page.getByRole("radiogroup", { name: "Framework" }).getByRole("radio");
  const choices = (await frameworks.count()) > 0 ? await frameworks.all() : [undefined];
  const managers = page.getByRole("radiogroup", { name: "Package manager" });
  let ready: (typeof choices)[number] | null = null;
  for (const radio of choices) {
    await radio?.check();
    const block = page.locator(".install-for:not([hidden])");
    await expect(block).toHaveCount(1);
    const command = (await block.locator("pre").count()) > 0;
    if (command) await expect(managers).toBeVisible();
    else await expect(managers).toBeHidden();
    if (command && ready === null) ready = radio;
  }
  test.skip(ready === null, "no framework is on npm yet: no command to copy");
  await ready?.check();
  await page.getByRole("radio", { name: "pnpm" }).check();
  const code = page.locator(".install-for:not([hidden]) code");
  await expect(code).toContainText(/^pnpm add /);
  await page.getByRole("button", { name: "Copy the install command" }).click();
  await expect(page.locator("#copied")).toHaveText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    (await code.textContent())?.trim(),
  );
});
