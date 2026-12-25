// The site (docs/SITE.md): static pages, served from GitHub Pages at /<repository>/. A package is
// imported from its source, as the tests do (GOTCHAS): its exports point to dist/, which a clean
// checkout (the Pages build) doesn't have.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import angular from "@analogjs/vite-plugin-angular";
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

// Analog compiles Angular ahead of time (tsconfig.angular.json: the site's Angular files and
// angular's source). It defines `ngServerMode` from the top-level `build.ssr`, which Astro sets:
// the browser's chunk would think it runs on a server (NG0401), so its environment says it
// doesn't.
const angularClient = {
  name: "angular-client",
  configEnvironment: {
    order: "post",
    handler: (name) => (name === "client" ? { define: { ngServerMode: "false" } } : undefined),
  },
};

// The test pages: built for the site's tests, and kept out of the deploy (pages.yml sets
// SITE_DEPLOY).
const testPages = {
  name: "test-pages",
  hooks: {
    "astro:config:setup": ({ injectRoute }) =>
      injectRoute({ pattern: "/test/angular", entrypoint: "./src/test-pages/angular.astro" }),
  },
};

export default defineConfig({
  base: "/list-picker/",
  trailingSlash: "always",
  integrations: process.env.SITE_DEPLOY ? [] : [testPages],
  vite: {
    plugins: [
      angular({
        tsconfig: fileURLToPath(new URL("tsconfig.angular.json", import.meta.url)),
        // Off by default: the templates' types, as `ngc` checks the package's (strictTemplates).
        disableTypeChecking: false,
        // Its live reload fetches each component's update from the page's own folder, not under
        // the base path: astro dev answers 404, a page error. The site's dev server needs none.
        liveReload: false,
      }),
      angularClient,
    ],
    // The site's Angular is 22, angular's own (the root's) 21.2: angular's source, compiled here,
    // would load a second @angular/core (NG0203). One copy, the site's (and its types, by the
    // paths of tsconfig.angular.json).
    resolve: { alias, dedupe: ["@angular/core"] },
    // Analog turns Vite's own TypeScript transform off unless it's set: the site's other files
    // need it.
    oxc: {},
  },
});
