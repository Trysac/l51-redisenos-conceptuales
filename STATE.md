# Antes y después — state

Last update: 2026-11-21 (v1.0.0 released; repository kept private)
Phase: F6 — Released v1.0.0; only owner tasks remain

## Waiting on Miguel

- Cloudflare token + account ID and the portfolio domain, then make deploy (since 2026-11-21; ref odd/tasks/b6-release.md T5)
- Screen-reader pass per case (since 2026-11-21; ref odd/tasks/b6-release.md T6)
- Review texts, ADRs 0003-0006 and the business names (since 2026-11-21; ref odd/tasks/b6-release.md T7)
- Confirm and switch the repository to public, after L55 (since 2026-11-21; ref odd/tasks/b6-release.md T8)

## Blocked

none

## Next step

- Owner tasks in docs/handoff/miguel-checklist.md (deploy, screen-reader pass, reviews, publication)

## Blocks

| Block | Content | Status | Verify |
|---|---|---|---|
| B0 | Repo, tooling, local validation, devlog, tracking | done | `pnpm run ci` |
| B1 | packages/audit + audit.v1 + scoring + PDF report | done | `pnpm test` |
| B2 | Three "before" sites with 12 seeded defects | done | `pnpm audit:all` |
| B3 | After sites: accounting studio (case 1) and trekking agency (case 2), ES/EN | done | `pnpm e2e` |
| B4 | After site: coffee exporter on the L55 template v1.0.2 (case 3) | done | `pnpm build` |
| B5 | Showcase: index, case pages, before/after slider, methodology | done | `pnpm e2e` |
| B6 | Improvement gates, evidence, docs, reviews, release v1.0.0 | done | `pnpm eval` |
| DP | Docker phase (none needed) | done | `odd/tasks/docker-phase.md` |
