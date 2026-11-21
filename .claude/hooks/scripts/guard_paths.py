"""PreToolUse hook for Write, Edit, MultiEdit and NotebookEdit.

Blocks (exit 2, reason on stderr):

- paths outside the project (`CLAUDE_PROJECT_DIR`), except the session scratchpad, the system
  temp directory and `PORTFOLIO_HOOKS_EXTRA_WRITE_ROOTS` (os.pathsep-separated);
- secret env files (`.env`, `.env.local`, ...; `.env.example` is allowed);
- hand edits of `evidence/**` (CI and the `release-and-evidence` scripts write evidence;
  `evidence/local/` and `evidence/README.md` are allowed);
- files inside `.git/`.
"""

from __future__ import annotations

import sys

from hooklib import (
    block,
    extra_roots,
    is_evidence,
    is_secret_env_file,
    is_within,
    project_dir,
    read_payload,
    relative_to,
    resolve,
)

PATH_KEYS = ("file_path", "notebook_path", "path")


def check(payload: dict) -> int:
    tool_input = payload.get("tool_input") or {}
    targets = [str(tool_input[k]) for k in PATH_KEYS if tool_input.get(k)]
    if not targets:
        return 0
    root = project_dir(payload)
    base = payload.get("cwd") or root
    for raw in targets:
        path = resolve(raw, base)
        inside = is_within(path, root)
        if not inside and not any(is_within(path, r) for r in extra_roots(payload)):
            return block(
                f"{raw} is outside the repository {root}; write only inside the project."
            )
        if is_secret_env_file(path):
            return block(
                f"{raw} is a secret env file; edit .env.example and let the human fill .env."
            )
        if inside and is_evidence(path, root):
            return block(
                f"{raw} is under evidence/: it is written by CI or the release-and-evidence scripts, "
                "never by hand (use evidence/local/ for experiments)."
            )
        rel = relative_to(path, root)
        if rel is not None and (rel == ".git" or rel.startswith(".git/")):
            return block(f"{raw} is inside .git/; use git commands instead.")
    return 0


def main() -> int:
    return check(read_payload())


if __name__ == "__main__":
    sys.exit(main())
