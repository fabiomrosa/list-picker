// The packages' names resolve to their source in tests (as `tsconfig.json`'s `paths` do for the
// types): a test never needs a build first, and never runs a stale `dist` (GOTCHAS). Angular's
// tests are a project of their own (`packages/angular/vitest.config.ts`): no other test loads
// Angular. Nothing in `.claude/` is collected: an agent's worktrees live there, and their tests
// are another branch's.
import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

const source = (name: string) =>
  fileURLToPath(new URL(`./packages/${name}/src/index.ts`, import.meta.url));

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        resolve: {
          alias: {
            "@list-picker/core": source("core"),
            "@list-picker/vanilla": source("vanilla"),
            "@list-picker/react": source("react"),
          },
        },
        test: {
          name: "workspace",
          exclude: [...configDefaults.exclude, "packages/angular/**", ".claude/**"],
        },
      },
      "packages/angular",
    ],
  },
});
