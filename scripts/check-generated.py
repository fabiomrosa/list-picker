#!/usr/bin/env python3
"""Fails when a generated file is stale (SESSION §0). Usage: scripts/check-generated.py, from the
repository root, in the gate (it needs the project's toolchain).

Runs the `run` command of each `generated` entry of .agents/protected.json, then fails if a file
matching a `generated` glob changed, appeared or disappeared: the tree holds an output its source no
longer produces. It compares the files before and after the commands, so uncommitted work that was
regenerated passes. Globs match the path from the repository root, as in guard-edits.py.
Generated files don't count toward the pull request's size, so this check is what reviews them.
"""
import fnmatch
import hashlib
import json
import subprocess
import sys


def generated_files(globs):
    """{path: content hash} for every tracked or untracked file a glob matches."""
    listed = subprocess.run(["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
                            capture_output=True, text=True, check=True).stdout.split("\0")
    hashes = {}
    for path in listed:
        if path and any(fnmatch.fnmatch(path, g) for g in globs):
            try:
                with open(path, "rb") as f:
                    hashes[path] = hashlib.sha256(f.read()).hexdigest()
            except OSError:  # tracked but deleted in the working tree
                pass
    return hashes


with open(".agents/protected.json") as f:
    rules = [r for r in json.load(f).get("generated", []) if r.get("run")]
globs = [r["glob"] for r in rules]
before = generated_files(globs)
for rule in rules:
    print(f"$ {rule['run']}")
    if subprocess.run(rule["run"], shell=True).returncode != 0:
        sys.exit(f"`{rule['run']}` failed")
after = generated_files(globs)

stale = sorted(p for p in before.keys() | after.keys() if before.get(p) != after.get(p))
for path in stale:
    print(f"{path} is stale: regenerate it and commit the result")
if stale:
    sys.exit(1)
print(f"generated: {len(rules)} commands, nothing stale")
