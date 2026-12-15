// A package's published version, from npm at build time (docs/SITE.md §2: the site never documents
// what npm doesn't have): none when npm says it isn't published, and none, with a warning, when npm
// can't be reached or fails (offline, 5xx): never the repository's version, which may be ahead of
// npm. Only an answer without a version fails the build.
const asked = new Map<string, Promise<string | null>>();

export function published(name: string): Promise<string | null> {
  let answer = asked.get(name);
  if (!answer) {
    answer = fetch(`https://registry.npmjs.org/${name}/latest`, {
      signal: AbortSignal.timeout(10_000),
    }).then(
      async (response) => {
        if (response.status === 404) return null;
        if (!response.ok) {
          console.warn(`site: npm answered ${response.status} for ${name}, no version shown`);
          return null;
        }
        const { version } = (await response.json().catch(() => ({}))) as { version?: unknown };
        // Only a version goes into the page; anything else is a broken answer.
        if (typeof version !== "string" || !/^\d+\.\d+\.\d+(-[\w.-]+)?$/.test(version))
          throw new Error(`site: npm gave no version for ${name}`);
        return version;
      },
      (error: unknown) => {
        console.warn(`site: npm not reached for ${name}, no version shown (${error})`);
        return null;
      },
    );
    asked.set(name, answer);
  }
  return answer;
}
