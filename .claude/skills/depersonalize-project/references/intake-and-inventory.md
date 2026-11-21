# Templates: PROJECT-INTAKE.md and CONTEXT-INVENTORY.md

Both files live in the WORK directory outside the clean repository while it is being
prepared; the inventory lists sensitive locations, so it is never committed to the public
repository. Keep it with the author's private notes.

## PROJECT-INTAKE.md (what the author gives the agent, doc 06 §7)

```markdown
# Project intake: <working name>

- Original purpose and audience:
- What it demonstrates (skills, architecture, results):
- Stack:
- What must NOT appear (explicit list: names, clients, data, rules, screenshots):
- What may be told in the abstract:
- Proposed fictitious domain (coherent, e.g. "Acme Logistics", domain acme-logistics.example):
- Effort: card only | minimal runnable version | full version
- Rights to publish a generic version: yes | no | unsure (unsure -> private-summary)
- Standards: doc 00 (portfolio standards); manifest: portfolio.yaml
```

## CONTEXT-INVENTORY.md

```markdown
# Context inventory: <working name>

- Original repository: <path> at <commit> (scanned <date>)
- Fictitious replacement domain: <name>
- Viability decision: <publish generic version | private-summary> (<who>, <date>)

| # | Category | Item (no secret values) | Where (paths, commits) | Treatment | Status |
|---|---|---|---|---|---|
| 1 | Company / product / person names | | | rename to <fictitious> | open |
| 2 | Domains and URLs | | | env var / `*.example` | open |
| 3 | Credentials and endpoints | rule id only, never the value | | delete; rotate at source | open |
| 4 | Real data or revealing schemas | | | synthetic generator | open |
| 5 | Own business rules | | | generic rules in config | open |
| 6 | Specific integrations | | | port + fake adapter | open |
| 7 | Branded UI texts | | | config/brand.yaml | open |
| 8 | Copyrighted assets | | | replace / drop | open |

## Scan results

| Scan | Original (tree / history) | Clean copy (tree / history) |
|---|---|---|
| gitleaks | | |
| trufflehog | | |
| scan_terms.py | | |
| Images / PDFs reviewed by hand | | |

## Secrets to rotate

Location (file, commit, detector) and owner; never the value.

## Final review

Reviewer, date, result.
```
