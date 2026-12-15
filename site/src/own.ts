// The site's own pages (docs/SITE.md §1.1), in the header's order, each once it exists: the demos
// (src/demos), the playground and the about page (src/pages). The header's Site group, the
// footer's Links and the home read this.
import { demos } from "./demos.ts";

const files = Object.keys(import.meta.glob("./pages/*.{astro,md,mdx}"));
const base = import.meta.env.BASE_URL;
const page = (name: string) => files.some((file) => file.startsWith(`./pages/${name}.`));

export const own = [
  { name: "demos", label: "Demos", href: demos[0]?.href, section: `${base}demos/` },
  { name: "playground", label: "Playground", href: page("playground") && `${base}playground/` },
  { name: "about", label: "About", href: page("about") && `${base}about/` },
].filter((p): p is { name: string; label: string; href: string; section?: string } => !!p.href);
