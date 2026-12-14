@AGENTS.md

Claude Code only: `.claude/skills` links to `.agents/skills`; `.claude/hooks/` print a short handoff
at session start (the last sessions and the current slice's goal), block edits to the generated,
frozen and read-only files listed in `.agents/protected.json`, and block commits and pushes to
`main`, a commit while the fast gate of `.agents/gate.json` fails, force-pushes and non-squash
merges.
