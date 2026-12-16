#!/usr/bin/env python3
"""Fails a pull request that adds a Markdown line over 100 characters (CONVENTIONS). Usage:
scripts/check-pr-width.py <base branch>

Only the lines the pull request adds count, so text already on the base is never flagged, and a
renamed file counts only the lines it changed. Table rows, headings, fenced code, the frontmatter
and a line of one word (a long URL) may run over; so may the shared skills adapted from upstream,
kept word for word. CI skips it for an update from keel (`chore(keel)`): keel's text comes with
names filled in, which can lengthen a line keel already checked.
"""
import re
import subprocess
import sys

MAX = 100
UPSTREAM = {"tdd", "diagnosing-bugs", "retro", "grilling", "writing-for-agents"}
MARK = re.compile(r"^\s*([-*>]|\d+\.)\s")  # a list or quote marker before the one word
FENCE = re.compile(r"^\s*(`{3,}|~{3,})")
HEADING = re.compile(r"^\s{0,3}#{1,6}(\s|$)")
HUNK = re.compile(r"^@@ -\S+ \+(\d+)(?:,(\d+))? @@")


def git(*args):
    run = subprocess.run(["git", "-c", "core.quotePath=false", *args], capture_output=True)
    return run.returncode, run.stdout.decode("utf-8", "replace")


def base_of(branch):
    """The merge base with the branch: origin's in CI (no local branch there), else the local one."""
    for ref in (f"origin/{branch}", branch):
        code, out = git("merge-base", ref, "HEAD")
        if code == 0:
            return out.strip()
    sys.exit(f"no merge base with {branch}")


def exempt(lines):
    """The line numbers (from 1) of a file's table rows, headings, fenced code and frontmatter."""
    found, fence = set(), None
    if lines[:1] == ["---"] and "---" in lines[1:]:
        found.update(range(1, lines.index("---", 1) + 2))
    for number, line in enumerate(lines, 1):
        opening = FENCE.match(line)
        if fence:
            found.add(number)
            if opening and opening.group(1)[0] == fence[0] and len(opening.group(1)) >= len(fence):
                fence = None
        elif opening:
            found.add(number)
            fence = opening.group(1)
        elif line.lstrip().startswith("|") or HEADING.match(line):
            found.add(number)
    return found


def added_lines(base):
    """{path: the line numbers the pull request adds}, for the Markdown files it adds or changes."""
    found, path = {}, None
    for line in git("diff", "-U0", "-M", base, "HEAD", "--", "*.md")[1].split("\n"):
        if line.startswith("+++ "):
            path = line[6:].rstrip("\t") if line.startswith("+++ b/") else None  # a tab ends a name with spaces
        elif path and (hunk := HUNK.match(line)):
            start, count = int(hunk.group(1)), int(hunk.group(2) or 1)
            found.setdefault(path, set()).update(range(start, start + count))
    return found


def main():
    base = base_of(sys.argv[1])
    too_long = []
    for path, added in sorted(added_lines(base).items()):
        parts = path.split("/")
        if parts[:2] == [".agents", "skills"] and len(parts) > 2 and parts[2] in UPSTREAM:
            continue
        lines = git("show", f"HEAD:{path}")[1].splitlines()
        skip = exempt(lines)
        too_long += [f"{path}:{n}: {len(lines[n - 1])} characters" for n in sorted(added - skip)
                     if n <= len(lines) and len(lines[n - 1]) > MAX
                     and len(MARK.sub("", lines[n - 1]).split()) > 1]
    if too_long:
        print(f"Markdown lines over {MAX} characters; wrap them (tables, headings and code may run over):")
        print("\n".join(too_long))
        sys.exit(1)
    print(f"width: ok (at most {MAX})")


if __name__ == "__main__":
    main()
