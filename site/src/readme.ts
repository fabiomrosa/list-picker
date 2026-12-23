// A package's page from its README (docs/SITE.md §1.4; one source with npm): the lede (its first
// paragraph, after the title), the body with GitHub's heading ids and its code highlighted at build time,
// and the index of its sections. Links to a package of the site go to its page; other relative
// links and images go to the file on GitHub.
import { Marked, type Token } from "marked";
import { codeToHtml } from "shiki";
import { site } from "./site.config.ts";

export type Readme = {
  lede: string;
  html: string;
  sections: { id: string; text: string }[];
};

const files = import.meta.glob<string>("../../packages/*/README.md", {
  eager: true,
  query: "?raw",
  import: "default",
});

/** GitHub's id for a heading's text (github-slugger): lower case, punctuation and emoji dropped,
 *  each space a hyphen, a repeat numbered until unique. */
function slugger() {
  const seen = new Set<string>();
  return (text: string) => {
    const slug = text
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "")
      .replace(/ /g, "-");
    let id = slug;
    for (let n = 1; seen.has(id); n++) id = `${slug}-${n}`;
    seen.add(id);
    return id;
  };
}

/** A heading's words without their markup, as GitHub reads them for its id. */
function plain(tokens: Token[]): string {
  return tokens
    .map((t) => ("tokens" in t && t.tokens ? plain(t.tokens) : "text" in t ? t.text : ""))
    .join("");
}

/** A README's link (or, as `raw`, an image), as the site serves it. */
function link(folder: string, href: string, kind: "blob" | "raw" = "blob"): string {
  const base = import.meta.env.BASE_URL;
  const tree = `${site.repository}/tree/main/packages/`;
  const path = href.startsWith(tree) ? `../${href.slice(tree.length)}` : href;
  const [, name, hash = ""] = /^\.\.\/([\w-]+)\/?(?:README\.md)?(#[^/]*)?$/.exec(path) ?? [];
  if (name && site.packages.includes(name)) return `${base}${name}/${hash}`;
  if (/^([a-z][a-z+.-]*:|#)/i.test(href)) return href;
  if (href.startsWith("/")) return `${site.repository}/${kind}/main${href}`; // from the repository's root
  return `${site.repository}/${kind}/main/packages/${folder}/${href.replace(/^\.\//, "")}`;
}

export async function readme(folder: string): Promise<Readme> {
  const text = files[`../../packages/${folder}/README.md`];
  if (text === undefined) throw new Error(`site: packages/${folder} has no README.md`);
  const marked = new Marked();
  const tokens = marked.lexer(text).filter((t) => t.type !== "space");
  const title = tokens[0]?.type === "heading" && tokens[0].depth === 1 ? tokens[0] : undefined;
  const first = tokens[title ? 1 : 0];
  // SITE.md §1: every README opens with a paragraph, the page's lede (not a badge or a block).
  if (first?.type !== "paragraph" || /^\s*(\[?!\[)/.test(first.raw))
    throw new Error(`site: packages/${folder}/README.md doesn't open with a paragraph (the lede)`);
  const body = tokens.filter((t) => t !== title && t !== first);

  const code = new Map<Token, string>();
  const slug = slugger();
  if (title) slug(title.text); // GitHub counts the title among the ids
  const sections: Readme["sections"] = [];
  const work: Promise<void>[] = [];
  marked.walkTokens(first ? [first, ...body] : body, (token) => {
    if (token.type === "link") token.href = link(folder, token.href);
    if (token.type === "image") token.href = link(folder, token.href, "raw");
    if (token.type === "code") {
      const lang = token.lang?.split(/\s/)[0] || "text";
      work.push(
        codeToHtml(token.text, { lang, theme: "github-dark-default" }).then(
          (html) => void code.set(token, html),
          (error) => {
            throw new Error(`site: packages/${folder}/README.md, a \`${lang}\` block: ${error}`);
          },
        ),
      );
    }
  });
  await Promise.all(work);

  marked.use({
    renderer: {
      code(token) {
        return code.get(token) ?? false;
      },
      heading({ tokens: inner, depth }) {
        const text = plain(inner);
        const id = slug(text);
        const html = this.parser.parseInline(inner);
        if (depth === 2) sections.push({ id, text });
        return `<h${depth} id="${id}">${html}</h${depth}>\n`;
      },
    },
  });
  const lede = first ? marked.parser([first]).replace(/^<p>|<\/p>\n?$/g, "") : "";
  const html = marked
    .parser(body)
    // A table wider than the page scrolls inside its box, never the page; by keyboard too.
    .replace(
      /<table>/g,
      '<div class="table-scroll" tabindex="0" role="group" aria-label="Table, scrolls sideways"><table>',
    )
    .replace(/<\/table>/g, "</table></div>");
  return { lede, html, sections };
}
