#!/usr/bin/env python3
"""Fails a pull request that changes a package without a line in its changelog (CONVENTIONS §7).
Usage: scripts/check-changelog.py <base branch>

A change under packages/<name>/, other than in its test/ folder, needs
packages/<name>/CHANGELOG.md's `## Unreleased` section to change too: a file moved out of a package
counts for it, and a deleted changelog fails. A package removed whole needs none (a rewrite's
first slice, REWRITE §6). The `no-changelog` label waives it for a change users don't see (CI
skips this step).
"""
import re
import subprocess
import sys


def git(*args):
    return subprocess.run(["git", *args], capture_output=True, text=True)


def unreleased(text):
    """The `## Unreleased` section of a changelog, or None without one."""
    match = re.search(r"^## Unreleased\n(.*?)(?=^## |\Z)", text, re.M | re.S)
    return match.group(1) if match else None


base_ref = sys.argv[1]
base = git("merge-base", f"origin/{base_ref}", "HEAD")
if base.returncode != 0:
    base = git("merge-base", base_ref, "HEAD")
if base.returncode != 0:
    sys.exit(f"no merge base with {base_ref}")
base = base.stdout.strip()

changed = set()
# Both sides of a rename, and paths as they are (not quoted when they aren't ASCII).
diff = git("-c", "core.quotePath=false", "diff", "--name-only", "-z", "--no-renames", base, "HEAD")
for path in filter(None, diff.stdout.split("\0")):
    parts = path.split("/")
    if len(parts) > 2 and parts[0] == "packages" and parts[2] != "test":
        changed.add(parts[1])

removed = {name for name in changed
           if not git("ls-tree", "-r", "--name-only", "HEAD", f"packages/{name}/").stdout}
changed -= removed

missing = []
for name in sorted(changed):
    path = f"packages/{name}/CHANGELOG.md"
    now = git("show", f"HEAD:{path}")
    before = git("show", f"{base}:{path}")
    section = unreleased(now.stdout) if now.returncode == 0 else None
    if section is None:
        missing.append(f"{path}: no `## Unreleased` section")
    elif section == (unreleased(before.stdout) if before.returncode == 0 else None):
        missing.append(f"{path}: the package changed, its `## Unreleased` section didn't")
for line in missing:
    print(line)
if missing:
    print("Add what users will see under `## Unreleased`, or ask for the no-changelog label.")
    sys.exit(1)
print(f"changelogs: {len(changed)} packages changed, each logged"
      + (f"; {len(removed)} removed whole, none needed" if removed else ""))
