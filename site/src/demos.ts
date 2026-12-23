// The demos (docs/SITE.md §1.5): src/demos/<demo>/<framework>/Demo.astro, the framework one of
// site.config.ts's `install` (lower case), the demo's title and lede in its `demos`, in the order
// of `demos`, then of `install`. The scripts beside a Demo.astro are the code shown under it, read
// from the files that run, then those of src/demos/<demo>/ its frameworks share. Each page runs
// only its own demo's script, but Astro bundles every demo's CSS into every page: a demo scopes its
// CSS under its own root class (GOTCHAS).
import { site } from "./site.config.ts";

export type Demo = {
  demo: string;
  framework: string;
  href: string;
  // biome-ignore lint/suspicious/noExplicitAny: an Astro component, rendered as <Component />
  load: () => Promise<{ default: any }>;
  files: { name: string; code: string }[];
};

const components = import.meta.glob<{ default: unknown }>("./demos/**/Demo.astro");
const scripts = import.meta.glob<string>(
  ["./demos/*/*/*.{ts,tsx,js,jsx}", "./demos/*/*.{ts,tsx,js,jsx}", "!**/*.d.ts", "!**/*.test.*"],
  { eager: true, query: "?raw", import: "default" },
);

export const frameworks = Object.keys(site.install);
const order = (d: Demo) =>
  Object.keys(site.demos).indexOf(d.demo) * 100 + frameworks.indexOf(d.framework);

export const demos: Demo[] = Object.entries(components)
  .map(([path, load]) => {
    const [, demo = "", folder = "", ...rest] = path.split("/").slice(1, -1); // demos/<d>/<f>
    if (rest.length > 0 || !folder)
      throw new Error(`site: ${path.slice(2)} is not src/demos/<demo>/<framework>/Demo.astro`);
    const framework = frameworks.find((f) => f.toLowerCase() === folder);
    if (!framework)
      throw new Error(`site: src/demos/${demo}/${folder}: not a framework of install`);
    if (!site.demos[demo]) throw new Error(`site.config.ts: demos has no ${demo} (title, lede)`);
    const of = (prefix: string) =>
      Object.entries(scripts)
        .filter(([file]) => file.startsWith(prefix) && !file.slice(prefix.length).includes("/"))
        .map(([file, code]) => ({ name: file.slice(prefix.length), code }));
    const files = [...of(`./demos/${demo}/${folder}/`), ...of(`./demos/${demo}/`)];
    const href = `${import.meta.env.BASE_URL}demos/${demo}/${folder}/`;
    return { demo, framework, href, load, files } as Demo;
  })
  .sort((a, b) => order(a) - order(b));
