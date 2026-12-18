#!/usr/bin/env python3
"""Keeps the handoff docs short (SESSION §3.7). Usage: scripts/check-docs.py, from the repository root.

docs/STATE.md is a snapshot: its "Last session" keeps the three newest entries (each a top-level
`- **…:**` bullet; `- **Next:**` is not one); older ones are dropped, since git log and the merged
pull requests keep them. Fewer than three fail once docs/HISTORY.md's table has three slices: a
slice that dropped the oldest entry without adding its own. docs/PLAN.md holds only what is still
to do: each entry's status is `next` (one at most), `waiting (<ids>)`, `waiting: owner (<what>)` or
`paused (<why>)`; a done slice moves to docs/HISTORY.md in its own pull request.
"""
import re
import sys

MAX_SESSIONS = 3
STATUS = re.compile(r"next|waiting \(.+\)|waiting: owner \(.+\)|paused \(.+\)")


def read(path):
    try:
        with open(path, encoding="utf-8") as f:
            return f.read()
    except OSError:
        return None


def section(text, title):
    match = re.search(rf"^## {re.escape(title)}\n(.*?)(?=^## |\Z)", text, re.S | re.M)
    return match.group(1) if match else None


def slices_done():
    """The rows of docs/HISTORY.md's first table, past its header row and separator; 0 without it."""
    table = re.search(r"^\|.*\n\|[-:| ]+\|\n((?:\|.*(?:\n|$))*)", read("docs/HISTORY.md") or "", re.M)
    return len(table.group(1).splitlines()) if table else 0


def check_state(errors):
    state = read("docs/STATE.md")
    if state is None:
        return errors.append("docs/STATE.md: missing")
    last = section(state, "Last session")
    if last is None:
        return errors.append("docs/STATE.md: no '## Last session' section (the handoff)")
    sessions = [line for line in re.findall(r"^- \*\*(.*)", last, re.M) if not line.startswith("Next:")]
    if len(sessions) > MAX_SESSIONS:
        errors.append(f"docs/STATE.md: {len(sessions)} entries in 'Last session'; keep the {MAX_SESSIONS} newest")
    elif len(sessions) < MAX_SESSIONS <= slices_done():
        errors.append(f"docs/STATE.md: {len(sessions)} entries in 'Last session'; HISTORY has "
                      f"{MAX_SESSIONS} slices or more, so keep the {MAX_SESSIONS} newest: add this slice's")


def check_plan(errors):
    plan = read("docs/PLAN.md")
    if plan is None:
        return errors.append("docs/PLAN.md: missing")
    nexts = []
    for block in re.split(r"\n(?=### )", plan):
        if not block.startswith("### "):
            continue
        slice_id = block[4:].split(" ", 1)[0]
        match = re.search(r"^- \*\*Status:\*\*\s*(.+)", block, re.M)
        status = match.group(1).strip() if match else ""
        if status.startswith("done"):
            errors.append(f"docs/PLAN.md: {slice_id} is done: move it to docs/HISTORY.md")
        elif not STATUS.fullmatch(status):
            errors.append(f"docs/PLAN.md: {slice_id}: unknown status {status!r}")
        elif status == "next":
            nexts.append(slice_id)
    if len(nexts) > 1:
        errors.append(f"docs/PLAN.md: {len(nexts)} entries are next ({', '.join(nexts)}); one at most")


errors = []
check_state(errors)
check_plan(errors)
for error in errors:
    print(error)
if errors:
    sys.exit(1)
print("docs: ok")
