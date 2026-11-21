"""Shared helpers for the portfolio-platform Claude Code hooks (standard library only).

Contract aligned with the Claude Code hooks reference (https://code.claude.com/docs/en/hooks,
read 2026-10-24, Claude Code 2.1.308):

- the hook receives one JSON object on stdin with `hook_event_name`, `cwd`, `tool_name`,
  `tool_input` (and `tool_response` for PostToolUse), plus `session_id`, `transcript_path`,
  `permission_mode`, `scratchpad_dir`;
- exit 0 = allow / success; exit 2 = block (PreToolUse: the tool call is cancelled and stderr is
  shown to Claude; PostToolUse: the tool already ran, stderr is fed back to Claude); any other
  exit code is a non-blocking error;
- `CLAUDE_PROJECT_DIR` is the project root where the session started.

On Windows file paths arrive with backslashes even under Git Bash; `norm()` normalizes them.
These hooks are guard rails for an honest agent, not a security boundary.
"""

from __future__ import annotations

import json
import os
import re
import sys
import tempfile
from pathlib import PurePosixPath
from typing import Any

BLOCK = 2

# Files that hold secrets; `.env.example` / `.env.sample` / `.env.template` are allowed.
ENV_FILE_RE = re.compile(r"(^|/)\.env(\.[A-Za-z0-9_-]+)?$")
ENV_ALLOWED_SUFFIXES = (".example", ".sample", ".template", ".dist")


def read_payload(stream: Any = None) -> dict[str, Any]:
    """Parse the hook JSON from stdin; an unreadable payload yields an empty dict."""
    stream = stream or sys.stdin
    try:
        data = json.load(stream)
    except (json.JSONDecodeError, ValueError):
        data = None
    if not isinstance(data, dict):
        # Fail open (Claude Code always sends valid JSON), but make a broken contract visible.
        print(
            "portfolio-platform hook: could not parse the hook payload; allowing the call",
            file=sys.stderr,
        )
        return {}
    return data


def norm(path: str) -> str:
    """Forward slashes, lower-case drive letter, `/c/...` (MSYS) mapped to `c:/...`."""
    text = path.replace("\\", "/")
    msys = re.match(r"^/([a-zA-Z])/(.*)$", text)
    if msys and os.name == "nt":
        text = f"{msys.group(1)}:/{msys.group(2)}"
    if re.match(r"^[A-Za-z]:/", text):
        text = text[0].lower() + text[1:]
    return text


def project_dir(payload: dict[str, Any]) -> str:
    root = os.environ.get("CLAUDE_PROJECT_DIR") or payload.get("cwd") or os.getcwd()
    return resolve(root, os.getcwd())


def resolve(path: str, base: str) -> str:
    """Absolute, normalized path; `~` expanded; relative paths resolved against `base`."""
    raw = norm(os.path.expanduser(norm(path)))
    if not (raw.startswith("/") or re.match(r"^[A-Za-z]:/", raw)):
        raw = norm(base).rstrip("/") + "/" + raw
    # Collapse `.` and `..` without touching the file system (the file may not exist yet).
    drive = ""
    if re.match(r"^[A-Za-z]:/", raw):
        drive, raw = raw[:2], raw[2:]
    parts: list[str] = []
    for part in PurePosixPath(raw).parts[1:]:
        if part == "..":
            if parts:
                parts.pop()
        elif part != ".":
            parts.append(part)
    lexical = norm(drive + "/" + "/".join(parts))
    return _follow_symlinks(lexical)


def _follow_symlinks(path: str) -> str:
    """Resolve symlinks in the existing part of `path` (a link inside the repository may point
    outside it); the part that does not exist yet is kept as written."""
    native = path
    if os.name == "nt" and re.match(r"^[a-z]:/", native):
        native = native[0].upper() + native[1:]
    try:
        real = os.path.realpath(native)
    except (OSError, ValueError):
        return path
    real_norm = norm(real)
    # realpath on Windows may change case or expand 8.3 names: only adopt it when a link
    # actually changed where the path lands. Elsewhere case is significant (`proj` -> `PROJ` is
    # another directory on Linux), so any difference is adopted, as for the project root.
    if os.name == "nt" and real_norm.lower() == path.lower():
        return path
    return real_norm


def is_within(path: str, root: str) -> bool:
    a, b = norm(path).rstrip("/"), norm(root).rstrip("/")
    if os.name == "nt":
        a, b = a.lower(), b.lower()
    return a == b or a.startswith(b + "/")


def extra_roots(payload: dict[str, Any]) -> list[str]:
    """Roots outside the repository where writing is allowed: the session scratchpad and temp."""
    roots = [tempfile.gettempdir()]
    if payload.get("scratchpad_dir"):
        roots.append(str(payload["scratchpad_dir"]))
    extra = os.environ.get("PORTFOLIO_HOOKS_EXTRA_WRITE_ROOTS", "")
    roots.extend(p for p in extra.split(os.pathsep) if p)
    return [resolve(r, os.getcwd()) for r in roots]


def is_secret_env_file(path: str) -> bool:
    name = norm(path)
    if not ENV_FILE_RE.search(name):
        return False
    return not name.endswith(ENV_ALLOWED_SUFFIXES)


def relative_to(path: str, root: str) -> str | None:
    if not is_within(path, root):
        return None
    rel = norm(path)[len(norm(root).rstrip("/")) :].lstrip("/")
    return rel


def is_evidence(path: str, root: str) -> bool:
    """`evidence/**` of the project is CI-owned; `evidence/local/**` is the git-ignored scratch."""
    rel = relative_to(path, root)
    if rel is None:
        return False
    parts = rel.split("/")
    if parts[0] != "evidence" or len(parts) < 2:
        return False
    return parts[1] != "local" and rel != "evidence/README.md"


def block(message: str) -> int:
    print(f"Blocked by portfolio-platform hook: {message}", file=sys.stderr)
    return BLOCK
