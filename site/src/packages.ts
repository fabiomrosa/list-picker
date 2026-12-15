// The packages the site documents, in site.config.ts's order, each read from its package.json (one
// source with npm), wherever the build starts and watched by the dev server.
import { site } from "./site.config.ts";

type Json = { name: string; description?: string; license?: string };
export type Package = { folder: string; name: string; description: string; license: string };

const found = import.meta.glob<Json>("../../packages/*/package.json", {
  eager: true,
  import: "default",
});

export const packages: Package[] = site.packages.map((folder) => {
  const json = found[`../../packages/${folder}/package.json`];
  if (!json) throw new Error(`site.config.ts: no packages/${folder}/package.json`);
  return {
    folder,
    name: json.name,
    description: json.description ?? "",
    license: json.license ?? "",
  };
});

/** The library's license: its packages share one (CONVENTIONS §7, "What npm shows"). */
export const license = packages[0]?.license ?? "";

/** The packages' npm scope (`@<scope>/<name>`, CONVENTIONS §2), for the npm link. */
export const scope = packages[0]?.name.match(/^@([^/]+)\//)?.[1] ?? "";
