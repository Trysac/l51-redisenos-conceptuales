"""Create the clean duplicate of a repository WITHOUT its history (doc 06 §7 step 2).

    clean_copy.py --src <repo> --dest <new-dir> [--exclude GLOB ...] --dry-run      # plan
    clean_copy.py --src <repo> --dest <new-dir> [--exclude GLOB ...] [--commit MSG] # execute

Copies the files git tracks in the source working tree (`git ls-files`; untracked and ignored
files never travel), minus `--exclude` globs (for example real data or branded assets listed in
CONTEXT-INVENTORY.md), into a new directory, then runs `git init -b main`. It never forks and
never copies `.git/`, so no commit, author, message or deleted file of the original survives.
With `--commit` it makes one initial commit (identity from `--author`, default the local git
config). Refuses an existing non-empty destination and a destination inside the source.
Exit 0 ok, 1 refused, 2 error.
"""

from __future__ import annotations

import argparse
import fnmatch
import shutil
import subprocess
import sys
from pathlib import Path


def run(argv: list[str], cwd: Path | None = None) -> str:
    result = subprocess.run(argv, cwd=cwd, capture_output=True, text=True, check=False)
    if result.returncode != 0:
        raise RuntimeError(f"{' '.join(argv[:3])} failed: {result.stderr.strip()}")
    return result.stdout


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Copy a repository's tracked files into a new history-free repo."
    )
    parser.add_argument("--src", type=Path, required=True)
    parser.add_argument("--dest", type=Path, required=True)
    parser.add_argument(
        "--exclude",
        action="append",
        default=[],
        help="glob of repo-relative paths to leave out",
    )
    parser.add_argument(
        "--commit", metavar="MESSAGE", help="make one initial commit with this message"
    )
    parser.add_argument(
        "--author", help="'Name <email>' for the initial commit (default: git config)"
    )
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args(argv)
    src, dest = args.src.resolve(), args.dest.resolve()
    if dest == src or src in dest.parents:
        print(
            "REFUSED: the destination must be outside the source repository",
            file=sys.stderr,
        )
        return 1
    if dest.exists() and any(dest.iterdir()):
        print(f"REFUSED: {dest} exists and is not empty", file=sys.stderr)
        return 1
    try:
        tracked = [
            f for f in run(["git", "-C", str(src), "ls-files", "-z"]).split("\0") if f
        ]
    except RuntimeError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2
    keep = [
        f
        for f in tracked
        if (src / f).is_file() and not any(fnmatch.fnmatch(f, g) for g in args.exclude)
    ]
    dropped = sorted(set(tracked) - set(keep))
    print(f"plan: {len(keep)} file(s) from {src.name} -> {dest}, history NOT copied")
    for name in dropped:
        print(f"  excluded: {name}")
    if args.dry_run:
        for name in keep:
            print(f"  copy: {name}")
        print("dry run: nothing written")
        return 0
    try:
        for name in keep:
            target = dest / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src / name, target)
        run(["git", "init", "-q", "-b", "main", str(dest)])
        if args.commit:
            identity: list[str] = []
            if args.author and "<" in args.author:
                name, email = args.author.split("<", 1)
                identity = [
                    "-c",
                    f"user.name={name.strip()}",
                    "-c",
                    f"user.email={email.strip(' >')}",
                ]
            run(["git", *identity, "-C", str(dest), "add", "-A"])
            run(["git", *identity, "-C", str(dest), "commit", "-q", "-m", args.commit])
    except (OSError, RuntimeError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2
    print(
        f"created {dest} ({len(keep)} files, {'1 commit' if args.commit else 'no commit'})"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
