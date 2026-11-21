# Antes y después — state

Last update: 2026-11-21 (repository created, tracking adopted)
Phase: F0 — Repository, tooling and tracking in place

## Waiting on Miguel

none

## Blocked

none

## Next step

- Audit package and audit.v1 contract (B1).

## Blocks

| Block | Content | Status | Verify |
|---|---|---|---|
| B0 | Repo, tooling, local validation, devlog, tracking | in-progress | `pnpm run ci` |
| B1 | packages/audit + audit.v1 + scoring + PDF report | pending | `pnpm test` |
| B2 | Three "before" sites with 12 seeded defects | pending | `pnpm audit:all` |
| B3 | After sites: accounting studio (case 1) and trekking agency (case 2), ES/EN | pending | `pnpm e2e` |
| B4 | After site: coffee exporter on the L55 template v1.0.0 (case 3) | pending | `pnpm build` |
| B5 | Showcase: index, case pages, before/after slider, methodology | pending | `pnpm e2e` |
| B6 | Improvement gates, evidence, docs, reviews, release v1.0.0 | pending | `pnpm eval` |
| DP | Docker phase (none needed) | done | `odd/tasks/docker-phase.md` |
