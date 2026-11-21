"""Run gitleaks and trufflehog (pinned Docker images) on a repository tree and history.

    secret_scan.py --repo <path> --out-dir <dir> [--mode both|tree|history] [--label original]

Scans (doc 06 §7 step 6):

| Scan | Command inside the container |
|---|---|
| gitleaks history | `gitleaks git /repo --redact` (every commit reachable from any ref) |
| gitleaks tree | `gitleaks dir /repo --redact` (working tree, `.git/` excluded) |
| trufflehog history | `trufflehog git file:///repo --no-verification` |
| trufflehog tree | `trufflehog filesystem /repo --no-verification` (`.git/` excluded) |

`--no-verification`: trufflehog never sends a found credential to its provider. Pass
`--verify` only when you deliberately want to know whether a leaked key is live.

Only redacted summaries are written: `<label>-secret-scan.json` and `.md` with tool, scan,
rule/detector, file, line and commit. Raw secrets, author names and e-mails are never written.
Exit 0 when nothing is found, 1 when anything is found, 2 when a scanner could not run.
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

GITLEAKS_IMAGE = "zricethezav/gitleaks:v8.30.0@sha256:691af3c7c5a48b16f187ce3446d5f194838f91238f27270ed36eef6359a574d9"
TRUFFLEHOG_IMAGE = "trufflesecurity/trufflehog:3.99.2@sha256:47a84bc18a0d04a165498bbbd3bacfd84176661cbc91f8e0f85467f6a771e99a"
SAFE_DIR = [
    "-e",
    "GIT_CONFIG_COUNT=1",
    "-e",
    "GIT_CONFIG_KEY_0=safe.directory",
    "-e",
    "GIT_CONFIG_VALUE_0=*",
]
GITLEAKS_TREE_CONFIG = """title = "depersonalize-project tree scan"
[extend]
useDefault = true
[[allowlists]]
description = "git internals are covered by the history scan"
paths = ['''(^|/)\\.git/''']
"""


class ScanError(Exception):
    pass


def docker(argv: list[str], timeout: int = 900) -> subprocess.CompletedProcess[str]:
    try:
        return subprocess.run(
            ["docker", *argv],
            capture_output=True,
            text=True,
            timeout=timeout,
            check=False,
        )
    except (OSError, subprocess.SubprocessError) as exc:
        raise ScanError(f"docker failed: {exc}") from exc


def gitleaks(repo: Path, scan: str, image: str) -> list[dict]:
    with tempfile.TemporaryDirectory() as work:
        work_path = Path(work)
        (work_path / "tree.toml").write_text(
            GITLEAKS_TREE_CONFIG, encoding="utf-8", newline="\n"
        )
        mode = (
            ["git", "/repo"]
            if scan == "history"
            else ["dir", "/repo", "--config", "/work/tree.toml"]
        )
        result = docker(
            [
                "run",
                "--rm",
                *SAFE_DIR,
                "-v",
                f"{repo}:/repo:ro",
                "-v",
                f"{work_path}:/work",
                image,
                *mode,
            ]
            + [
                "--redact",
                "--no-banner",
                "--exit-code",
                "0",
                "--report-format",
                "json",
                "--report-path",
                "/work/r.json",
            ]
        )
        report = work_path / "r.json"
        if result.returncode != 0 or not report.exists():
            raise ScanError(f"gitleaks {scan} failed: {result.stderr.strip()[-400:]}")
        findings = json.loads(report.read_text(encoding="utf-8") or "[]")
    return [
        {
            "tool": "gitleaks",
            "scan": scan,
            "rule": f.get("RuleID"),
            "file": f.get("File"),
            "line": f.get("StartLine"),
            "commit": (f.get("Commit") or "")[:12] or None,
        }
        for f in findings
    ]


def trufflehog(repo: Path, scan: str, image: str, verify: bool) -> list[dict]:
    with tempfile.TemporaryDirectory() as work:
        work_path = Path(work)
        (work_path / "exclude.txt").write_text(
            "(^|/)\\.git/\n", encoding="utf-8", newline="\n"
        )
        target = (
            ["git", "file:///repo"]
            if scan == "history"
            else ["filesystem", "/repo", "--exclude-paths=/work/exclude.txt"]
        )
        flags = ["--json", "--no-update"] + ([] if verify else ["--no-verification"])
        result = docker(
            [
                "run",
                "--rm",
                *SAFE_DIR,
                "-v",
                f"{repo}:/repo:ro",
                "-v",
                f"{work_path}:/work:ro",
                image,
                *target,
                *flags,
            ]
        )
    if result.returncode not in (0, 183):
        raise ScanError(f"trufflehog {scan} failed: {result.stderr.strip()[-400:]}")
    findings = []
    for line in result.stdout.splitlines():
        line = line.strip()
        if not line.startswith("{"):
            continue
        item = json.loads(line)
        meta = (item.get("SourceMetadata") or {}).get("Data") or {}
        source = meta.get("Git") or meta.get("Filesystem") or {}
        findings.append(
            {
                "tool": "trufflehog",
                "scan": scan,
                "rule": item.get("DetectorName"),
                "file": str(source.get("file", "")).removeprefix("/repo/") or None,
                "line": source.get("line"),
                "commit": (source.get("commit") or "")[:12] or None,
                "verified": bool(item.get("Verified")),
            }
        )
    return findings


def render(label: str, repo: Path, findings: list[dict], scans: list[str]) -> str:
    lines = [
        f"# Secret scan report: {label}",
        "",
        f"- Repository: `{repo.name}`",
        f"- Images: `{GITLEAKS_IMAGE.split('@')[0]}`, `{TRUFFLEHOG_IMAGE.split('@')[0]}` (pinned by digest)",
        f"- Scans: {', '.join(scans)}",
        f"- Findings: {len(findings)} ({'FOUND' if findings else 'CLEAN'})",
        "",
        "| Tool | Scan | Count |",
        "|---|---|---|",
    ]
    for scan in scans:
        tool, kind = scan.split(" ")
        count = sum(1 for f in findings if f["tool"] == tool and f["scan"] == kind)
        lines.append(f"| {tool} | {kind} | {count} |")
    if findings:
        lines += [
            "",
            "| Tool | Scan | Rule / detector | File | Line | Commit |",
            "|---|---|---|---|---|---|",
        ]
        for f in findings:
            lines.append(
                f"| {f['tool']} | {f['scan']} | {f['rule']} | `{f['file']}` | {f['line'] or '-'} | {f['commit'] or '-'} |"
            )
    lines += ["", "Secrets are redacted; author identities are omitted."]
    return "\n".join(lines) + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="gitleaks + trufflehog (Docker, pinned) on tree and history."
    )
    parser.add_argument("--repo", type=Path, required=True)
    parser.add_argument("--out-dir", type=Path, required=True)
    parser.add_argument(
        "--label", default="scan", help="report file prefix, e.g. original or clean"
    )
    parser.add_argument("--mode", choices=["both", "tree", "history"], default="both")
    parser.add_argument(
        "--verify",
        action="store_true",
        help="let trufflehog verify findings (network calls)",
    )
    parser.add_argument("--gitleaks-image", default=GITLEAKS_IMAGE)
    parser.add_argument("--trufflehog-image", default=TRUFFLEHOG_IMAGE)
    args = parser.parse_args(argv)
    repo = args.repo.resolve()
    kinds = ["history", "tree"] if args.mode == "both" else [args.mode]
    has_history = (repo / ".git").exists()
    findings: list[dict] = []
    scans: list[str] = []
    try:
        for kind in kinds:
            if kind == "history" and not has_history:
                print("history scan skipped: not a git repository", file=sys.stderr)
                continue
            findings += gitleaks(repo, kind, args.gitleaks_image)
            findings += trufflehog(repo, kind, args.trufflehog_image, args.verify)
            scans += [f"gitleaks {kind}", f"trufflehog {kind}"]
    except ScanError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2
    args.out_dir.mkdir(parents=True, exist_ok=True)
    summary = {
        "label": args.label,
        "repository": repo.name,
        "scans": scans,
        "count": len(findings),
        "findings": findings,
    }
    (args.out_dir / f"{args.label}-secret-scan.json").write_text(
        json.dumps(summary, indent=2) + "\n", encoding="utf-8", newline="\n"
    )
    (args.out_dir / f"{args.label}-secret-scan.md").write_text(
        render(args.label, repo, findings, scans), encoding="utf-8", newline="\n"
    )
    for scan in scans:
        tool, kind = scan.split(" ")
        count = sum(1 for f in findings if f["tool"] == tool and f["scan"] == kind)
        print(f"{scan}: {count} finding(s)")
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main())
