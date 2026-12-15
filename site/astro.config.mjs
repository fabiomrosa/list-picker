// The site (docs/SITE.md): static pages, served from GitHub Pages at /<repository>/. A package is
// imported from its source, as the tests do (GOTCHAS): its exports point to dist/, which a clean
// checkout (the Pages build) doesn't have.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";

const packages = new URL("../packages/", import.meta.url);
const alias = Object.fromEntries(
  readdirSync(packages)
    .filter((folder) => existsSync(new URL(`${folder}/src/index.ts`, packages)))
    .map((folder) => [
      JSON.parse(readFileSync(new URL(`${folder}/package.json`, packages), "utf8")).name,
      fileURLToPath(new URL(`${folder}/src/index.ts`, packages)),
    ]),
);

export default defineConfig({
  base: "/list-picker/",
  trailingSlash: "always",
  vite: { resolve: { alias } },
});
