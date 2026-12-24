// The Angular test page's bundle (e2e/angular.html), as an app's build makes it: the page's
// component compiled ahead of time by angular's `ngc` (e2e/tsconfig.angular.json), then bundled by
// esbuild from the packages' `dist`, Angular's linker turning the libraries' partial declarations
// (Angular's own and @list-picker/angular's) into full ones. The compiler and its linker are the
// package's, beside its TypeScript 6 (GOTCHAS). Run by playwright.config.ts before the tests.
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const angular = createRequire(here("../packages/angular/package.json"));

execFileSync(
  here("../packages/angular/node_modules/.bin/ngc"),
  ["-p", here("tsconfig.angular.json")],
  {
    stdio: "inherit",
  },
);

// Babel has no types here: only `transformAsync` is used.
const babel: {
  transformAsync(code: string, options: object): Promise<{ code?: string | null } | null>;
} = angular("@babel/core");
const { default: linker } = await import(
  pathToFileURL(angular.resolve("@angular/compiler-cli/linker/babel")).href
);

await build({
  entryPoints: [here("dist/angular/angular-board.js")],
  outfile: here("dist/angular-board.js"),
  bundle: true,
  format: "esm",
  // Not the root tsconfig's `paths` to the packages' `src`: their `dist`, as an app gets (GOTCHAS).
  tsconfigRaw: {},
  logLevel: "warning",
  plugins: [
    {
      name: "angular-linker",
      setup(esbuild) {
        esbuild.onLoad({ filter: /\.m?js$/ }, async ({ path }) => {
          const code = await readFile(path, "utf8");
          // Only the files holding partial declarations (`ɵɵngDeclare…`) need the linker.
          if (!code.includes("ɵɵngDeclare")) return { contents: code, loader: "js" };
          const linked = await babel.transformAsync(code, {
            filename: path,
            compact: false,
            babelrc: false,
            configFile: false,
            plugins: [[linker, { linkerJitMode: false }]],
          });
          return { contents: linked?.code ?? code, loader: "js" };
        });
      },
    },
  ],
});
