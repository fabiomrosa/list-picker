// The Angular test pages' bundles (e2e/angular.html, and e2e/angular-readme.html: the example of
// angular's README, its first `ts` block as written, then bootstrapped), as an app's build makes
// them: each component compiled ahead of time by angular's `ngc` (e2e/tsconfig.angular.json), so
// the README's template is type-checked too, then bundled by
// esbuild from the packages' `dist`, Angular's linker turning the libraries' partial declarations
// (Angular's own and @list-picker/angular's) into full ones. The compiler and its linker are the
// package's, beside its TypeScript 6 (GOTCHAS). Run by playwright.config.ts before the tests.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const angular = createRequire(here("../packages/angular/package.json"));

const readme = readFileSync(here("../packages/angular/README.md"), "utf8");
const example = /```ts\n(.*?)```/s.exec(readme)?.[1];
if (!example) throw new Error("build-angular: no ts block in angular's README");
mkdirSync(here("dist"), { recursive: true });
writeFileSync(
  here("dist/angular-readme.ts"),
  `${example}
import { provideZonelessChangeDetection } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";

bootstrapApplication(Lists, { providers: [provideZonelessChangeDetection()] }).catch((error) =>
  console.error(error),
);
`,
);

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
  entryPoints: {
    "angular-board": here("dist/angular/angular-board.js"),
    "angular-readme": here("dist/angular/dist/angular-readme.js"),
  },
  outdir: here("dist"),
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
