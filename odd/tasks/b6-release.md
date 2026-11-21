# Gates, evidence, documentation, release

Objective: Improvement gates, integrity test, evidence, docs, reviews and v1.0.0.
Branch: `fix/reviews`
Delivery: direct merge to main after local validation
Runner: `pnpm run ci && pnpm e2e && pnpm eval`

## Specs
- S1 Sheet §7: minimum improvement gate and integrity test
- S2 Sheet §10: README, docs/metodologia.md, docs/scoring.md, ADRs 0001-0002
- S3 Protocol §9: reviews, report, metadata, tag

## Tasks
| ID | Task | Specs | Route | Status | Commit |
|---|---|---|---|---|---|
| T1 | Improvement and integrity tests | S1 | inline | done | 2c423c2 |
| T2 | README EN/ES and docs | S2 | inline | done | ba92175 |
| T3 | Independent reviews | S3 | inline | done | c5b84bb |
| T4 | Release v1.0.0 (repository stays private) | S3 | inline | done | v1.0.0 |
| T5 | First deploy to Cloudflare Pages and the custom subdomain | S3 | user | needs-miguel (Cloudflare token, account ID and portfolio domain; then make deploy; checklist items 1-3) | |
| T6 | Screen-reader pass per case (NVDA or TalkBack) | S1 | user | needs-miguel (checklist item 5) | |
| T7 | Review texts, hierarchy, ADRs 0003-0006 and the business names | S2 | user | needs-miguel (checklist items 6-7) | |
| T8 | Make the repository public (after L55, which case 3 builds from) | S3 | user | needs-miguel (kept private at close by the owner's instruction; checklist item 9) | |
