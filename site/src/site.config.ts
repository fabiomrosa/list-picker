// What the site says about the library: its name, its line, its packages and its links. The
// header, the footer and the pages read it; a package's description, license and scope come from
// its package.json. Slice 0.1 fills the <…>.
export const site = {
  name: "list-picker",
  /** One sentence: what the library is (the footer; the home's pitch says it in its own words). */
  line: "<what the library is, in one sentence>",
  repository: "https://github.com/<owner>/list-picker",
  /** The packages, by their folder in packages/, in the order a reader meets them. */
  packages: ["core"],
  /** The home's Install: each framework's packages, by folder (one framework: no chooser). */
  install: { Vanilla: ["core"] } as Record<string, string[]>,
  /** Each demo's title and lede, by its folder in src/demos (`<demo>/<framework>/Demo.astro`). */
  demos: {} as Record<string, { title: string; lede: string }>,
};
