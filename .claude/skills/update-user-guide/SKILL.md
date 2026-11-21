---
name: update-user-guide
description: Keeps docs/user-guide/ (the 12-section internal user manual - audience and roles, concepts, getting started, main workflows, interpreting AI output, human approvals, failures, privacy, limits, FAQ, glossary, administrators) in sync with the code - detects which flows, settings, messages and approvals changed since a git ref, updates the affected steps, adds screenshot placeholders and glossary entries, and checks the structure. Use when a feature, UI, CLI, configuration or error message changed, before a release, or when asked to write or refresh the user guide or manual.
license: Apache-2.0
metadata:
  author: portfolio-platform
  version: "1.0.0"
---

# Update the user guide

## Activation Contract

Load for "update/write the user guide", "document how to use X", "the manual is outdated",
or after a change that alters what an operator or user does or sees. Not for README marketing
copy (use `pitch-and-naming`), ADRs, or runbooks for engineers.

## Hard Rules

- Audience is the person who operates or uses the system inside an organization, not a portfolio
  reviewer: task-oriented steps, their vocabulary, no internal jargon.
- Keep the 12 sections and their order (doc 00 §5.8); never delete a section, write "Not
  applicable: <reason>" instead.
- Describe only behavior present in the code you read; never invent options, limits or figures.
  Demo credentials are placeholders, never real ones.
- Screenshots: do not fabricate images. Add a placeholder line
  `![TODO screenshot: <what it shows>](img/<workflow>-<step>.png)` and list it in `img/README.md`.
- No video or GIF (program phase F7).

## Decision Gates

| Change detected | Section(s) to update |
|---|---|
| UI routes, CLI commands, API endpoints | 3 Getting started, 4 Main workflows |
| prompts, model output, citations, confidence | 5 Interpreting AI output |
| HITL / `interrupt()` / approval code | 6 Actions that need human approval |
| error messages, soft cap, fallbacks | 7 When something fails |
| logging, retention, PII handling | 8 Privacy and data |
| config, env vars, roles, permissions, backups | 12 For administrators |
| new domain term anywhere | 2 Concepts, 11 Glossary |

## Execution Steps

1. Map the change: `python3 .claude/skills/update-user-guide/scripts/guide_check.py --changed-since <ref>`
   (for example the last tag). It lists changed files and the sections they likely affect.
2. Read those files and the current sections; update the steps in place (numbered, one action per
   step, expected result after each).
3. Add new terms to section 2 and to the glossary table in section 11; add screenshot placeholders.
4. Validate-fix-repeat: `python3 .claude/skills/update-user-guide/scripts/guide_check.py` until it
   reports no problems (12 headings in order, no empty section, image links that exist or are
   TODO placeholders listed in `img/README.md`, glossary present). Remaining "Pending" sections
   are reported, not failed, before phase F6.

## Output Contract

Return the sections changed with one line each on what changed and why (code path), the new
glossary terms, the TODO screenshots, and the check result.

## References

- [references/section-guide.md](references/section-guide.md): what each of the 12 sections must contain, with examples.
