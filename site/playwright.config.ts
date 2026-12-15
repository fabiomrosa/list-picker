// The structure's tests (docs/SITE.md §2): the built site, served as GitHub Pages would, on a port
// of its own (astro dev keeps 4321). A server already on it is never reused: it may be another
// site (GOTCHAS).
import { defineConfig, devices } from "@playwright/test";

const url = "http://localhost:4322";

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  use: { baseURL: url },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // In the foreground: Astro moves its preview server to the background when an agent runs it.
  // Waited for by its port: its root answers 404, the site being under the base path.
  webServer: {
    command: "astro preview --ignore-lock --port 4322",
    port: 4322,
    reuseExistingServer: false,
  },
});
