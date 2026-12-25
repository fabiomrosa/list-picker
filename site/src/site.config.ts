// What the site says about the library: its name, its line, its packages and its links. The
// header, the footer and the pages read it; a package's description, license and scope come from
// its package.json. Slice 0.1 fills the <…>.
export const site = {
  name: "list-picker",
  /** One sentence: what the library is (the footer; the home's pitch says it in its own words). */
  line: "A headless TypeScript library for lists people reorder, by pointer and keyboard.",
  repository: "https://github.com/fabiomrosa/list-picker",
  /** The packages, by their folder in packages/, in the order a reader meets them. */
  packages: ["core", "vanilla", "react", "angular"],
  /** The home's Install: each framework's packages, by folder (one framework: no chooser). */
  install: {
    Vanilla: ["core", "vanilla"],
    React: ["core", "react"],
    Angular: ["core", "angular"],
  } as Record<string, string[]>,
  /** Each demo's title and lede, by its folder in src/demos (`<demo>/<framework>/Demo.astro`). */
  demos: {
    board: {
      title: "Board",
      lede: "A kanban board: you draw each list and card, list-picker keeps them in the Board's order and moves them by pointer or keyboard, then your server saves each move.",
    },
    player: {
      title: "Player",
      lede: "One list instead of a board: a playlist. Drag or move tracks with the keyboard, tick two to swap them, and play goes on in the new order.",
    },
  } as Record<string, { title: string; lede: string }>,
};
