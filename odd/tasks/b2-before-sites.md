# Before sites

Objective: Three deliberately aged sites with 12 seeded, harmless defects that the audit must detect.
Branch: `main`
Delivery: direct merge to main after local validation
Runner: `pnpm audit:all`

## Specs
- S1 Sheet §1/§3: 2015-style templates, jQuery, unoptimised images, no mobile, local tracker stubs, fixed band
- S2 Sheet §7: audit detects the 12 seeded defects

## Tasks
| ID | Task | Specs | Route | Status | Commit |
|---|---|---|---|---|---|
| T1 | Accounting studio, trekking agency, coffee exporter before sites | S1 | inline | done (3 sites, 11 pages) | bc90e54 |
| T2 | Seeded-defect detection test | S2 | inline | done (12/12 detected) | bc90e54 |
