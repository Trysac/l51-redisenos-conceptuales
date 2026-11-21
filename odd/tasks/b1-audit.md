# Audit package

Objective: Reproducible audit of any URL producing audit.v1 JSON, a composite score and a PDF.
Branch: `main`
Delivery: direct merge to main after local validation
Runner: `pnpm test`

## Specs
- S1 Sheet §3: Lighthouse 4 categories + lab CWV (LCP, CLS, TBT), axe by impact
- S2 Sheet §3: weight by type, requests, images without dimensions or modern format
- S3 Sheet §3: trackers and cookie attributes, SEO checks, alt text
- S4 Sheet §3/§5: composite 0-100 with published weights, audit.v1 schema, CLI, PDF

## Tasks
| ID | Task | Specs | Route | Status | Commit |
|---|---|---|---|---|---|
| T1 | audit.v1 schema (zod → JSON Schema) | S4 | inline | done | 040d67c |
| T2 | Collectors: Lighthouse, axe, resources, trackers, cookies, SEO, alt | S1-S3 | inline | done | 040d67c |
| T3 | Composite scoring with docs/scoring.md | S4 | inline | done | 040d67c |
| T4 | CLI audit:site and 2-page PDF report | S4 | inline | done | 040d67c |
