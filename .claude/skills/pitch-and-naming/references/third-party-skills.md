# Third-party marketing skills: audit, pin, record

Program decision 5 (platform STATE.md): the marketing skills are installed in the **first
project's F6**, not before, and only after this audit (doc 00 §5.11: "audit every third-party
skill before installing it: scripts, dependencies, network calls").

| Skill | Source | Used for |
|---|---|---|
| `product-marketing`, `copywriting`, `copy-editing`, `launch`, `social` | https://github.com/coreyhaines31/marketingskills (MIT) | positioning, copy, launch plan |
| Post Writer, Post Audit, Humanizer, Story Bank | https://github.com/sergebulaev/linkedin-skills (MIT) | launch post; on Windows the clone needs symlinks enabled |
| `naming` | howells/arc (`npx skillscat add howells/arc/naming`) | name candidates and collision checks |

## Procedure (per skill, per update)

1. **Fetch without installing** into a scratch directory outside every repository:
   `git clone https://github.com/<owner>/<repo> <scratch>/<repo>` and pick the commit:
   `git -C <scratch>/<repo> checkout <full-sha>`. Never `npx ... add` straight into `.claude/`
   (it fetches the latest version, unpinned).
2. **Inspect** with the helper, then read every flagged file yourself:
   `python3 .claude/skills/pitch-and-naming/scripts/audit_skill.py --dir <scratch>/<repo>/<skill-path> --source <url> --commit <sha>`.
   It lists every file with its SHA-256, scripts, dependency manifests, network calls, process
   execution, environment access and install hooks.
3. **Decide** with the human: reject if any script runs without need, any network call sends
   project data, any dependency is unpinned or unknown, or the license is unclear.
4. **Pin and copy**: copy only the skill directory at that commit into `.claude/skills/<name>/`.
5. **Record** the row the helper prints in `docs/ai-assets.md` (section A), in the hub's format:
   `| skill | origin (repo, path) | commit <sha> (<date>), SHA-256 <hash> | audit <date>: findings | used for |`.
6. **Re-audit** on every update: new commit, new hashes, new row; never auto-update.

The hub recorded `frontend-design` this way (portfolio-hub `docs/ai-assets.md`): single Markdown
file, no scripts, no dependencies, no network calls, commit and SHA-256 pinned.
