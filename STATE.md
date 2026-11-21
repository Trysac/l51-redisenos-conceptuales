# Antes y después — state

Last update: 2026-11-21 (after sites, case 3 and showcase merged)
Phase: F3 — Showcase done; release next

## Waiting on Miguel

none

## Blocked

none

## Next step

- B6: devlog, independent reviews, release v1.0.0 (repository stays private)

## Blocks

| Block | Content | Status | Verify |
|---|---|---|---|
| B0 | Repo, tooling, local validation, devlog, tracking | done | `pnpm run ci` |
| B1 | packages/audit + audit.v1 + scoring + PDF report | done | `pnpm test` |
| B2 | Three "before" sites with 12 seeded defects | done | `pnpm audit:all` |
| B3 | After sites: accounting studio (case 1) and trekking agency (case 2), ES/EN | done | `pnpm e2e` |
| B4 | After site: coffee exporter on the L55 template v1.0.0 (case 3) | done | `pnpm build` |
| B5 | Showcase: index, case pages, before/after slider, methodology | done | `pnpm e2e` |
| B6 | Improvement gates, evidence, docs, reviews, release v1.0.0 | in-progress | `pnpm eval` |
| DP | Docker phase (none needed) | done | `odd/tasks/docker-phase.md` |
