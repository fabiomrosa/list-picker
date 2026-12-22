// The packages as npm ships them. Packs every package of packages/, checks what each tarball holds,
// installs the tarballs in an empty project, then type-checks their READMEs' `ts`/`tsx` blocks
// against them. A README's first block is its example; a later block that imports is a program of
// its own, one that doesn't is a snippet, checked inside the example. What the blocks import from
// outside the packages, and their peerDependencies (react…), are installed at the root's
// devDependencies versions, with their @types. Runs after the build, in the gate:
// `node scripts/check-pack.ts` (from curvesel's check-pack and list-picker's).
// After a publish, `CHECK_PACK_FROM=npm node scripts/check-pack.ts` runs the same checks on what npm
// has: each package's tarball at its package.json version, from the registry, installed by name so
// its dependencies come from npm too, and each installed at that version only. The READMEs are
// still the repository's.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const fromNpm = process.env.CHECK_PACK_FROM === "npm";
/** What a tarball must hold, and what it may. */
const REQUIRED = [
  "package.json",
  "LICENSE",
  "README.md",
  "CHANGELOG.md",
  "dist/index.js",
  "dist/index.d.ts",
];
const ALLOWED = /^(package\.json|LICENSE|README\.md|CHANGELOG\.md|dist\/[\w-]+\.(js|d\.ts))$/;

const json = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const run = (command: string, args: string[], cwd: string) => {
  try {
    return execFileSync(command, args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    const {
      stdout = "",
      stderr = "",
      message,
    } = error as Error & { stdout?: string; stderr?: string };
    throw new Error(`${command} ${args.join(" ")} failed:\n${stdout}${stderr || message}`);
  }
};

const packages = readdirSync(join(root, "packages"))
  .map((name) => join("packages", name))
  .filter((dir) => existsSync(join(root, dir, "package.json")));
const manifests = packages.map((dir) => json(join(root, dir, "package.json")));
const names = new Set(manifests.map((manifest) => manifest.name));
const published = manifests.map((manifest) => `${manifest.name}@${manifest.version}`);
const scratch = mkdtempSync(join(tmpdir(), "check-pack-"));
try {
  const packed: { filename: string; files: { path: string }[] }[] = JSON.parse(
    fromNpm
      ? run("npm", ["pack", "--json", "--prefer-online", ...published], scratch)
      : run(
          "npm",
          // The gate has built: no prepack script, whose output would break the JSON.
          [
            "pack",
            "--json",
            "--ignore-scripts",
            "--pack-destination",
            scratch,
            ...packages.flatMap((p) => ["-w", p]),
          ],
          root,
        ),
  );
  for (const { filename, files } of packed) {
    const paths = files.map((file) => file.path);
    const missing = REQUIRED.filter((path) => !paths.includes(path));
    const stray = paths.filter((path) => !ALLOWED.test(path));
    if (missing.length || stray.length) {
      throw new Error(
        `${filename}: missing ${missing.join(", ") || "nothing"}; stray ${stray.join(", ") || "nothing"}`,
      );
    }
  }

  const files: string[] = [];
  const imported = new Set<string>(manifests.flatMap((m) => Object.keys(m.peerDependencies ?? {})));
  const unshown: string[] = [];
  for (const dir of packages) {
    const blocks = [
      ...readFileSync(join(root, dir, "README.md"), "utf8").matchAll(/```(tsx?)\n(.*?)```/gs),
    ];
    const [first, ...rest] = blocks.map(([, ext = "ts", code = ""]) => ({ ext, code }));
    if (!first) {
      unshown.push(dir);
      continue;
    }
    const programs = [first, ...rest.filter((b) => /^import /m.test(b.code))];
    const snippets = rest.filter((b) => !/^import /m.test(b.code)).map((b) => `{\n${b.code}}\n`);
    const tsx = [first, ...rest].some(
      (b) => b.ext === "tsx" && (b === first || !/^import /m.test(b.code)),
    );
    programs[0] = { ext: tsx ? "tsx" : "ts", code: [first.code, ...snippets].join("\n") };
    programs.forEach(({ ext, code }, n) => {
      const file = `${dir.slice("packages/".length)}-${n + 1}.${ext}`;
      writeFileSync(join(scratch, file), code);
      files.push(file);
      for (const [, name = ""] of code.matchAll(/from ["']((?:@[^/"']+\/)?[^/"']+)/g))
        imported.add(name);
    });
  }
  if (files.length === 0)
    throw new Error("check-pack: no ts or tsx block in the packages' READMEs");

  const dev: Record<string, string> = json(join(root, "package.json")).devDependencies ?? {};
  const outside = [...imported].filter((name) => !names.has(name));
  const extras = outside.flatMap((name) => [name, `@types/${name}`]).filter((name) => dev[name]);
  writeFileSync(join(scratch, "package.json"), JSON.stringify({ type: "module", private: true }));
  run(
    "npm",
    [
      "install",
      "--no-audit",
      "--no-fund",
      fromNpm ? "--prefer-online" : "--prefer-offline",
      ...(fromNpm ? published : packed.map((p) => `./${p.filename}`)),
      ...extras.map((name) => `${name}@${dev[name]}`),
    ],
    scratch,
  );
  if (fromNpm) {
    type Tree = { version?: string; dependencies?: Record<string, Tree> };
    const installed = (tree: Tree): string[] =>
      Object.entries(tree.dependencies ?? {}).flatMap(([name, dep]) => [
        `${name}@${dep.version}`,
        ...installed(dep),
      ]);
    const tree: Tree = JSON.parse(run("npm", ["ls", "--all", "--json"], scratch));
    const wrong = installed(tree).filter(
      (spec) => names.has(spec.slice(0, spec.lastIndexOf("@"))) && !published.includes(spec),
    );
    if (wrong.length) throw new Error(`check-pack: installed from npm ${wrong.join(", ")}`);
  }
  writeFileSync(
    join(scratch, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        module: "nodenext",
        target: "es2024",
        lib: ["es2024", "dom"],
        jsx: "react-jsx",
        noEmit: true,
      },
      files,
    }),
  );
  run(join(root, "node_modules/.bin/tsc"), ["-p", "tsconfig.json"], scratch);
  console.log(
    `check-pack${fromNpm ? " (from npm)" : ""}: ${packed.map((p) => p.filename).join(", ")}; ${files.length} README programs type-check` +
      (unshown.length ? `; no ts block in the README of ${unshown.join(", ")}` : ""),
  );
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
