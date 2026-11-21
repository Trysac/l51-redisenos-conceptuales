"""PostToolUse hook for Write, Edit and MultiEdit: format and lint the touched file.

| Extension | Formatter / linter (only when the tool is available) |
|---|---|
| `.py`, `.pyi` | `ruff format` + `ruff check --fix`, through `uv run --directory <nearest pyproject>` when that pyproject mentions ruff, else `ruff` on PATH |
| `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs` | `prettier --write` + `eslint --fix` from the nearest `node_modules/.bin` |
| `.json`, `.css`, `.scss`, `.md`, `.yaml`, `.yml`, `.html`, `.astro`, `.vue` | `prettier --write` from the nearest `node_modules/.bin` |
| `.go` | `gofmt -w` |

Exit 0 when the file is clean or no tool applies. Exit 2 (the tool already ran, so nothing is
undone) with the remaining lint errors on stderr, so Claude fixes them: validate-fix-repeat.
`PORTFOLIO_HOOKS_NO_FORMAT=1` disables the hook.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path

from hooklib import BLOCK, is_evidence, is_within, project_dir, read_payload, resolve

PY = {".py", ".pyi"}
JS = {".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"}
PRETTIER_ONLY = {
    ".json",
    ".css",
    ".scss",
    ".md",
    ".yaml",
    ".yml",
    ".html",
    ".astro",
    ".vue",
}
GO = {".go"}
SKIP_PARTS = {"node_modules", ".git", ".venv", "dist", "build", "__pycache__"}
TIMEOUT_S = 90
MAX_REPORT = 4000


def run(argv: list[str], cwd: Path) -> subprocess.CompletedProcess[str] | None:
    try:
        return subprocess.run(
            argv,
            cwd=cwd,
            capture_output=True,
            text=True,
            timeout=TIMEOUT_S,
            check=False,
        )
    except (OSError, subprocess.SubprocessError):
        return None


def nearest(start: Path, root: Path, predicate) -> Path | None:
    current = start if start.is_dir() else start.parent
    while True:
        if predicate(current):
            return current
        if (
            current == root
            or current.parent == current
            or not is_within(str(current), str(root))
        ):
            return None
        current = current.parent


def node_bin(directory: Path, tool: str) -> Path | None:
    for name in (f"{tool}.cmd", tool) if os.name == "nt" else (tool,):
        candidate = directory / "node_modules" / ".bin" / name
        if candidate.exists():
            return candidate
    return None


def python_tools(file: Path, root: Path) -> list[tuple[list[str], Path, bool]]:
    def has_ruff(d: Path) -> bool:
        pyproject = d / "pyproject.toml"
        return pyproject.exists() and "ruff" in pyproject.read_text(
            encoding="utf-8", errors="replace"
        )

    project = nearest(file, root, has_ruff)
    if project and shutil.which("uv"):
        base = ["uv", "run", "--quiet", "--directory", str(project), "ruff"]
    elif shutil.which("ruff"):
        base, project = ["ruff"], file.parent
    else:
        return []
    return [
        (base + ["format", str(file)], project, False),
        (base + ["check", "--fix", str(file)], project, True),
    ]


def js_tools(file: Path, root: Path, lint: bool) -> list[tuple[list[str], Path, bool]]:
    tools: list[tuple[list[str], Path, bool]] = []
    prettier_dir = nearest(file, root, lambda d: node_bin(d, "prettier") is not None)
    if prettier_dir:
        tools.append(
            (
                [str(node_bin(prettier_dir, "prettier")), "--write", str(file)],
                prettier_dir,
                False,
            )
        )
    if lint:
        eslint_dir = nearest(file, root, lambda d: node_bin(d, "eslint") is not None)
        if eslint_dir:
            tools.append(
                (
                    [str(node_bin(eslint_dir, "eslint")), "--fix", str(file)],
                    eslint_dir,
                    True,
                )
            )
    return tools


UNAVAILABLE_MARKERS = (
    "failed to spawn",
    "program not found",
    "no such file or directory",
    "not recognized as an internal or external command",
    "command not found",
    "cannot find module",
)


def _tool_unavailable(stderr: str) -> bool:
    """The tool could not start (missing from the environment, broken install).

    Only stderr is inspected: linters print their findings on stdout, and a finding may quote
    code or messages that contain a marker (`Cannot find module './x'`).
    """
    lowered = stderr.lower()
    return any(marker in lowered for marker in UNAVAILABLE_MARKERS)


def tools_for(file: Path, root: Path) -> list[tuple[list[str], Path, bool]]:
    suffix = file.suffix.lower()
    if suffix in PY:
        return python_tools(file, root)
    if suffix in JS:
        return js_tools(file, root, lint=True)
    if suffix in PRETTIER_ONLY:
        return js_tools(file, root, lint=False)
    if suffix in GO and shutil.which("gofmt"):
        return [(["gofmt", "-w", str(file)], file.parent, False)]
    return []


def check(payload: dict) -> int:
    if os.environ.get("PORTFOLIO_HOOKS_NO_FORMAT") == "1":
        return 0
    tool_input = payload.get("tool_input") or {}
    raw = tool_input.get("file_path") or tool_input.get("notebook_path")
    if not raw:
        return 0
    root_text = project_dir(payload)
    path_text = resolve(str(raw), payload.get("cwd") or root_text)
    if not is_within(path_text, root_text) or is_evidence(path_text, root_text):
        return 0
    file, root = Path(path_text), Path(root_text)
    if not file.is_file() or SKIP_PARTS & set(file.parts):
        return 0
    problems: list[str] = []
    unavailable: set[str] = set()
    for argv, cwd, is_linter in tools_for(file, root):
        if argv[0] in unavailable:
            continue  # same launcher already failed to start (`uv run ruff format`, then `check`)
        result = run(argv, cwd)
        if result is None:
            continue
        output = (result.stdout + result.stderr).strip()
        if result.returncode != 0 and _tool_unavailable(result.stderr):
            # A broken or missing tool is not a lint error Claude can fix: report and move on,
            # otherwise every edit would end in an unresolvable validate-fix loop.
            print(
                f"portfolio-platform hook: {' '.join(argv[:6])} could not run; skipped "
                f"({output.splitlines()[-1][:200] if output else 'no output'})",
                file=sys.stderr,
            )
            # Skip only this launcher: a broken formatter must not hide the linter's findings.
            unavailable.add(argv[0])
            continue
        if is_linter and result.returncode != 0:
            problems.append(f"$ {' '.join(argv[-3:])}\n{output}")
    if problems:
        report = "\n\n".join(problems)[:MAX_REPORT]
        print(
            f"Lint errors remain in {raw} after auto-fix; fix them:\n{report}",
            file=sys.stderr,
        )
        return BLOCK
    return 0


def main() -> int:
    return check(read_payload())


if __name__ == "__main__":
    sys.exit(main())
