# Hooks: guard rails for coding agents

Common Claude Code hooks of the portfolio program (doc 00 §5.11), maintained in
`portfolio-platform/hooks/` and installed into each project's `.claude/hooks/` by
`portfolio-platform/install.sh`, which also merges `hooks/settings.fragment.json` of the platform
into `.claude/settings.json`. They stop accidents of an honest agent; they are **not** a
security boundary (`CLAUDE.md` is not one either). Standard library Python, no dependencies.

| Event | Matcher | Script | Blocks (exit 2, reason to Claude) |
|---|---|---|---|
| `PreToolUse` | `Bash\|PowerShell` | `scripts/guard_bash.py` | `curl \| sh` and friends; `rm -rf` / `Remove-Item -Recurse` outside the repo or of the repo root; force push to `main`/`master`; writes to `.env` files; hand writes into `evidence/`; printing secrets (`env`, `printenv`, `echo $X_TOKEN`, `Get-ChildItem env:`, `cat .env`); `git add .env` and `git commit` with a `.env` staged or tracked |
| `PreToolUse` | `Write\|Edit\|MultiEdit\|NotebookEdit` | `scripts/guard_paths.py` | paths outside the repo (scratchpad and temp allowed), `.env` files, `evidence/**` (except `evidence/local/` and `evidence/README.md`), `.git/` |
| `PostToolUse` | `Write\|Edit\|MultiEdit` | `scripts/post_format.py` | nothing is undone; formats the file (ruff via the nearest pyproject through `uv`, prettier/eslint from the nearest `node_modules/.bin`, gofmt) and returns remaining lint errors to Claude |

`scripts/hooklib.py` holds the shared helpers. Evidence is written by CI or by the
`release-and-evidence` skill scripts (commands that run `skills/release-and-evidence/scripts/`
pass the evidence check).

## Contract

Aligned with the Claude Code hooks reference (https://code.claude.com/docs/en/hooks), read on
2026-10-24 against Claude Code 2.1.308:

- input on stdin: `hook_event_name`, `cwd`, `tool_name`, `tool_input` (`command` for
  Bash/PowerShell; `file_path`, `content` / `old_string`, `new_string` for Write/Edit;
  `notebook_path` for NotebookEdit), `tool_response` for PostToolUse, plus `session_id`,
  `transcript_path`, `permission_mode`, `scratchpad_dir`;
- exit 0 allows; exit 2 blocks a PreToolUse call (stderr is the reason Claude sees) and, for
  PostToolUse, feeds stderr back to Claude; other codes are non-blocking errors. The JSON
  alternative (`hookSpecificOutput.permissionDecision: "deny"`) is not needed: exit 2 wins
  even over JSON `allow`;
- handlers use exec form (`"command": "python3", "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/scripts/<x>.py"]`),
  so no shell quoting is involved; `install.sh --python <cmd>` sets the interpreter;
- on Windows paths arrive with backslashes and the PowerShell tool may replace Bash, hence the
  `Bash|PowerShell` matcher and path normalization in `hooklib.py`.

## Tuning

- `PORTFOLIO_HOOKS_EXTRA_WRITE_ROOTS`: extra directories (os.pathsep-separated) where writes and
  recursive deletes are allowed.
- `PORTFOLIO_HOOKS_NO_FORMAT=1`: disable the post-edit formatter for a session.
- To drop a hook in one project, remove its entry from `.claude/settings.json`; a later
  `install.sh` run adds it back (it replaces platform entries), so record the reason in
  `docs/ai-assets.md`.

## Tests (platform)

```bash
uv run --project hooks pytest hooks/tests -q   # guard_bash, guard_paths, post_format, install.sh
```
