# ADR-0006: Framework versions and departures from the sheets

- Status: accepted
- Date: 2026-11-21
- Deciders: L51 principal engineer (agent); Miguel reviews the ADRs marked `revisable-por-miguel`

## Context and problem statement

Wave 2 §2.8 asks for the latest stable versions, recorded in an ADR, and every departure from the
piece sheet or the common sheet must be written down. The architecture review (A6, A7, A11, A12,
A14, A15) found several departures that were only implicit.

## Decision

### Versions (exact pins in `package.json` and `pnpm-lock.yaml`; the sheet's `.nvmrc` is replaced by `devEngines`, which downloads Node per project)

| Tool                                  | Version          | Sheet said        |
| ------------------------------------- | ---------------- | ----------------- |
| Node (per project via `devEngines`)   | 24.22.3          | 22 LTS            |
| pnpm (Corepack)                       | 10.34.9          | 9 (workspaces)    |
| Astro                                 | 7.4.13           | 5.x (6 if stable) |
| TypeScript                            | 6.0.3            | 5                 |
| zod                                   | 4.6.7            | —                 |
| Vitest                                | 5.1.1            | 3                 |
| Playwright / axe-core                 | 1.65.1 / 4.14.0  | 1.5x              |
| Lighthouse (library, not `@lhci/cli`) | 13.6.0           | `@lhci/cli` 0.14+ |
| ESLint / typescript-eslint            | 10.15.0 / 8.73.0 | ESLint 9          |

### Departures

1. **Lighthouse through the library, not Lighthouse CI.** The audit package must produce `audit.v1`
   (Lighthouse + axe + DOM checks) for any URL, which `@lhci/cli` cannot. It keeps LHCI's method:
   3 runs per page, median by performance score (`AUDIT_RUNS`, default 3). The common thresholds
   (performance ≥ 95, accessibility 100, best practices ≥ 95, SEO 100, mobile LCP < 2 s) are part of
   the improvement gate in `apps/site/src/lib/metrics.ts`.
2. **No GitHub Actions, Cloudflare Pages instead of GitHub Pages** (protocol §3.4, wave 2 §2.4).
3. **Case studies are YAML read by `src/server/cases.ts` and validated with `case-study.v1` (zod),
   not an Astro content collection.** The pages, the integrity test and `eval` must read the same
   files outside Astro; a collection would bind them to the Astro runtime. The shape keeps only
   references to audits, never numbers (ADR 0002).
4. **One package, not a pnpm workspace.** `packages/audit` and `packages/tokens` are folders with
   their own entry points, imported by relative path. With one app and one CLI a workspace adds
   lockfile and publishing ceremony for no reader benefit; extracting them is a follow-up together
   with the shared template (ADR 0005).
5. **No `showcase.config.ts`.** Name, locales, links and the metric list live in
   `src/i18n/index.ts` and in each case's `metrics:` list, both validated. The file only makes sense
   once the shared template exists (ADR 0005).
6. **After sites of cases 1 and 2 have no dark theme.** They are client sites with their own brand
   palette; the showcase has light and dark themes and axe runs on both schemes on every route.
7. **R11 slide export (6 boards 1600×1200 for Behance/Dribbble)** belongs to Resonar (common sheet
   §11): `project-release.v1` lists the screenshots it needs; the boards are not built here.

## Consequences

- Good: every departure has a reason and a place where it is checked.
- Bad: the template extraction (ADR 0005) now carries items 4 and 5.

Marker: `revisable-por-miguel`.
