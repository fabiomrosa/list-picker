// Angular's project of the root's Vitest. Its tests run compiled ahead of time by the package's own
// `ngc` in full mode (`tsconfig.spec.json`, DEC-47), as an app's build compiles them, so `ngc`
// type-checks their templates too. It compiles when this config loads, before Vitest looks for the
// test files (a globalSetup runs after that), into an emptied folder: `ngc` keeps a deleted test's
// output. Coverage maps the compiled code back to `src` through its inline source maps.
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const spec = here("coverage/spec/");
rmSync(spec, { recursive: true, force: true });
execFileSync(here("node_modules/.bin/ngc"), ["-p", here("tsconfig.spec.json")], {
  stdio: "inherit",
});

export default defineConfig({
  resolve: {
    alias: {
      "@list-picker/core": here("../core/src/index.ts"),
      "@list-picker/vanilla": here("../vanilla/src/index.ts"),
      "@list-picker/angular": `${spec}packages/angular/src/index.js`,
    },
  },
  test: {
    name: "angular",
    environment: "happy-dom",
    dir: spec,
    include: ["packages/angular/test/**/*.test.js"],
    setupFiles: [`${spec}packages/angular/test/setup.js`],
  },
});
