#!/usr/bin/env python3
"""Checks the plan the viewer draws. Usage: scripts/check-plan.py docs/plan/plan.json

Fails when a step names a part its view doesn't have, an arrow reaches a part not drawn yet, a link
between views doesn't resolve, a view's key isn't lowercase letters, a level, kind or status is
unknown, a part has no position, or two boxes of a view overlap. Warns when a view has more than 10
steps: it is two levels in one. The box sizes match the viewer's (docs/plan/index.html).
"""
import json
import re
import sys

SIZE = {"service": (150, 62), "data": (130, 80), "external": (160, 56), "user": (64, 84),
        "phone": (96, 160), "browser": (180, 120)}
KINDS = {"service", "data", "external", "user", "screen"}
STATUSES = {"done", "doing", "next", None}
LEVELS = {"project", "phase", "milestone", "feature", "flow"}


def size(node):
    kind = (node.get("device") or "browser") if node["kind"] == "screen" else node["kind"]
    return SIZE.get(kind, SIZE["service"])


def check_view(view, keys, errors, warnings):
    def at(message):
        return f"{view.get('key')}: {message}"

    nodes, steps = view.get("nodes") or {}, view.get("steps") or []
    if not re.fullmatch(r"[a-z]+", str(view.get("key"))):
        errors.append(at("the key must be lowercase letters (the viewer's links read only those)"))
    if view.get("level") not in LEVELS:
        errors.append(at(f'unknown level "{view.get("level")}"'))
    if view.get("parent") and view["parent"] not in keys:
        errors.append(at(f'parent "{view["parent"]}" is not a view'))
    if len(steps) > 10:
        warnings.append(at(f"{len(steps)} steps: over 10, consider splitting"))
    for node_id, node in nodes.items():
        if node.get("kind") not in KINDS:
            errors.append(at(f'node "{node_id}": unknown kind "{node.get("kind")}"'))
        elif not all(isinstance(node.get(axis), (int, float)) for axis in "xy"):
            errors.append(at(f'node "{node_id}": no position (x, y)'))
    boxes = [(i, n, size(n)) for i, n in nodes.items()
             if n.get("kind") in KINDS and all(isinstance(n.get(axis), (int, float)) for axis in "xy")]
    for k, (a, n1, (w1, h1)) in enumerate(boxes):
        for b, n2, (w2, h2) in boxes[k + 1:]:
            apart = (n1["x"] + w1 <= n2["x"] or n2["x"] + w2 <= n1["x"]
                     or n1["y"] + h1 <= n2["y"] or n2["y"] + h2 <= n1["y"])
            if not apart:
                errors.append(at(f'"{a}" and "{b}" overlap'))
    present = set()
    for number, step in enumerate(steps, 1):
        def at_step(message):
            return at(f"step {number} ({step.get('name')}): {message}")
        if step.get("status") not in STATUSES:
            errors.append(at_step(f'unknown status "{step.get("status")}"'))
        if step.get("opens") and step["opens"] not in keys:
            errors.append(at_step(f'opens "{step["opens"]}", which is not a view'))
        for node_id in (step.get("add") or []) + (step.get("touch") or []):
            if node_id not in nodes:
                errors.append(at_step(f'"{node_id}" is not a node of this view'))
        present |= set(step.get("add") or [])
        for node_id in step.get("touch") or []:
            if node_id in nodes and node_id not in present:
                errors.append(at_step(f'touches "{node_id}" before it is added'))
        for arrow in step.get("arrows") or []:
            for node_id in arrow[:2]:
                if node_id not in present:
                    errors.append(at_step(f"an arrow reaches \"{node_id}\", which isn't there yet"))


with open(sys.argv[1], encoding="utf-8") as f:
    views = json.load(f)["views"]
keys = {v.get("key") for v in views}
errors, warnings = [], []
for view in views:
    check_view(view, keys, errors, warnings)
for warning in warnings:
    print(f"warning  {warning}")
for error in errors:
    print(f"error    {error}")
print(f"{len(views)} views, {len(errors)} errors, {len(warnings)} warnings")
sys.exit(1 if errors else 0)
