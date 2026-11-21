# Antes y después — state

Last update: 2026-11-21 (audit package and before sites merged)
Phase: F2 — Audit and before sites done; after sites next

## Waiting on Miguel

none

## Blocked

none

## Next step

- B3: after sites for cases 1 and 2.

## Blocks

| Block | Content | Status | Verify |
|---|---|---|---|
| B0 | Repo, tooling, local validation, devlog, tracking | done | `pnpm run ci` |
| B1 | packages/audit + audit.v1 + scoring + PDF report | done | `pnpm test` |
| B2 | Three "before" sites with 12 seeded defects | done | `pnpm audit:all` |
| B3 | After sites: accounting studio (case 1) and trekking agency (case 2), ES/EN | in-progress | `pnpm e2e` |
| B4 | After site: coffee exporter on the L55 template v1.0.0 (case 3) | pending | `pnpm build` |
| B5 | Showcase: index, case pages, before/after slider, methodology | pending | `pnpm e2e` |
| B6 | Improvement gates, evidence, docs, reviews, release v1.0.0 | pending | `pnpm eval` |
| DP | Docker phase (none needed) | done | `odd/tasks/docker-phase.md` |
