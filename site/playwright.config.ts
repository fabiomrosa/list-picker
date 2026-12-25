// The structure's tests (docs/SITE.md §2): the built site, served as GitHub Pages would, on a port
// of its own (astro dev keeps 4321). A server already on it is never reused: it may be another
// site (GOTCHAS). The demos' tests, and the Angular test page's, run on `astro dev` too: React's
// development warnings and StrictMode's double effects show only there (R-39).
import { defineConfig, devices } from "@playwright/test";

/** The installed Chrome, as the root tests: CI downloads no Playwright browser. */
const chrome = { ...devices["Desktop Chrome"], channel: "chrome" };

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  projects: [
    { name: "chrome", use: { ...chrome, baseURL: "http://localhost:4322" } },
    {
      name: "dev",
      testMatch: /\/(board|player|angular)\.e2e\.ts$/,
      use: { ...chrome, baseURL: "http://localhost:4323" },
    },
  ],
  // In the foreground: Astro moves its servers to the background when an agent runs them. Waited
  // for by their ports: each root answers 404, the site being under the base path.
  webServer: [
    { command: "astro preview --ignore-lock --port 4322", port: 4322, reuseExistingServer: false },
    { command: "astro dev --ignore-lock --port 4323", port: 4323, reuseExistingServer: false },
  ],
});
