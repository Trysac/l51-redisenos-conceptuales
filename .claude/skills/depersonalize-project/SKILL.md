---
name: depersonalize-project
description: Turns a project tied to a real employer, client or dataset into a generic, publishable version following the portfolio depersonalization playbook - viability decision, clean duplicate without git history (never a fork) or git filter-repo, CONTEXT-INVENTORY.md of names, domains, credentials, real data, business rules, integrations, branded texts and copyrighted assets, extraction to config, env, fixtures and adapters, a reproducible synthetic data generator, gitleaks and trufflehog scans of tree and history plus an inventory-term search, re-documentation, manifest and a third-party review. Use when incorporating an existing or work project into the portfolio, when asked to anonymize, sanitize, generalize, white-label or depersonalize a repository, or before making a private repository public.
license: Apache-2.0
metadata:
  author: portfolio-platform
  version: "1.0.0"
---

# Depersonalize a project

## Activation Contract

Load when a repository carries someone else's context (employer, client, real people, real
data) and must become a publishable portfolio version, or before flipping any repository to
public. Not for a project born in the portfolio from the template (it has no foreign context).

## Hard Rules

- Plan-validate-execute for every destructive or irreversible step: show the plan, get the
  human's explicit yes, execute, then validate with the scans. Never rewrite the original
  repository; all work happens on a copy.
- Never fork. Default is a clean duplicate without history (`clean_copy.py`); `git filter-repo`
  only when the human decides the history has value, on a fresh mirror clone, followed by a
  manual review of every remaining commit.
- Never anonymize real data by hand: replace it with a seeded synthetic generator.
- Never print, copy or commit a found secret. A secret found in the original is reported to the
  human for rotation (it is compromised even if deleted); scan reports stay redacted.
- Uncertain rights (business rules, data, brand) -> stop and propose `visibility: private-summary`.
- Done only when: gitleaks and trufflehog report 0 findings on the clean copy (tree and history),
  `scan_terms.py` reports 0 matches, every image and PDF was reviewed, and a third party (or
  the `security-auditor` agent with the term list) signed off.

## Decision Gates

| Question | Yes | No |
|---|---|---|
| Rights to publish a generic version? | continue | `private-summary` card only; stop |
| History adds value worth a filter-repo review? | `git filter-repo` on a mirror + manual review | `clean_copy.py` (default) |
| Real data needed to show the behavior? | synthetic generator with the same schema shape | drop it |
| Term found after extraction? | extract again, re-scan (validate-fix-repeat) | continue |

## Execution Steps

1. **Viability**: fill `PROJECT-INTAKE.md` with the human (template in
   [references/intake-and-inventory.md](references/intake-and-inventory.md)); record the decision.
2. **Inventory**: read the original and write `CONTEXT-INVENTORY.md` (same reference) plus
   `terms.txt` (one term per line, `re:` for patterns). Baseline scans on the ORIGINAL:
   `python3 <skill>/scripts/secret_scan.py --repo <original> --out-dir <work>/reports --label original` and
   `python3 <skill>/scripts/scan_terms.py --repo <original> --terms terms.txt --out <work>/reports/original-terms.md`.
3. **Clean duplicate** (plan, confirm, execute):
   `python3 <skill>/scripts/clean_copy.py --src <original> --dest <work>/<new-name> --exclude <glob> --dry-run`, then without `--dry-run`.
4. **Extract and generalize** in the copy: names to a coherent fictitious domain, specifics to
   `config/`, env vars (`.env.example`), fixtures and adapters behind ports; see
   [references/playbook.md](references/playbook.md).
5. **Synthetic data**: seeded generator replacing every real record (playbook section 5).
6. **Validate-fix-repeat** on the copy until clean: `secret_scan.py --label clean`,
   `scan_terms.py --terms terms.txt`, and review every file listed under "manual review".
7. **Re-document** with the standards: README, an ADR on what was generalized (`write-adr`),
   C4, user guide, evals; `portfolio.yaml` and the hub's `sources.yaml` entry.
8. **Final review** by a third party or the `security-auditor` agent with `terms.txt`.

`<skill>` is `.claude/skills/depersonalize-project`. Keep `<work>` outside both repositories.

## Output Contract

Return: viability decision, `CONTEXT-INVENTORY.md` path, the clean copy path, a before/after
table (gitleaks, trufflehog, term matches; tree and history), files reviewed by hand, secrets
to rotate (by location, never value), and the remaining steps with owners.

## References

- [references/playbook.md](references/playbook.md): the nine steps in detail, filter-repo variant, extraction patterns, synthetic data.
- [references/intake-and-inventory.md](references/intake-and-inventory.md): `PROJECT-INTAKE.md` and `CONTEXT-INVENTORY.md` templates.
- Worked acceptance example: `skills/depersonalize-project/examples/northwind/` in portfolio-platform (fictitious context).
