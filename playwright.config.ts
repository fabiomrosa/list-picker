// Real drags in the installed Chrome (GitHub's Ubuntu runner has it too): nothing to download.
// The test page imports the packages' `dist`, so `npm run e2e` builds first.
import { defineConfig } from "@playwright/test";

const url = "http://127.0.0.1:5180";

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts",
  fullyParallel: true,
  // A committed `test.only` would silently skip the rest of the suite.
  forbidOnly: true,
  use: {
    // `E2E_BROWSER=webkit npm run e2e`: the same suite in WebKit, by hand (once:
    // `npx playwright install webkit`).
    ...(process.env.E2E_BROWSER === "webkit"
      ? { browserName: "webkit" as const }
      : { channel: "chrome" }),
    baseURL: url,
    // Real scrollbars take room, as for users (headless Chrome hides them by default).
    launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] },
  },
  // The repository as static files: the page's import map points at the packages' `dist`. The
  // React page's bundle is built first, from that `dist` too (a raw tsconfig: not the root's
  // `paths` to `src`); React ships CommonJS, which an import map can't load.
  webServer: {
    command:
      "npx esbuild e2e/react-board.tsx --bundle --format=esm --jsx=automatic --tsconfig-raw={} " +
      `--define:process.env.NODE_ENV='"development"' --outfile=e2e/dist/react-board.js && ` +
      "python3 -m http.server 5180 --bind 127.0.0.1",
    url: `${url}/e2e/board.html`,
    reuseExistingServer: false,
  },
});
