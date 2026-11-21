# ADR-0002: Every number on a page is read from audit JSON

- Status: accepted
- Date: 2026-11-21
- Deciders: L51 principal engineer (agent); Miguel reviews the ADRs marked `revisable-por-miguel`

## Context and problem statement

The common sheet §15 forbids hand-typed figures. Case pages compare before and after on many metrics.

## Decision drivers

- No drift between what is measured and what is shown.
- A test can prove it.

## Considered options

1. Numbers in Markdown.
2. case-study.v1 has no numeric fields; pages compute metrics from `audits/<case>/<side>/<device>.json` at build time (chosen).

## Decision

Option 2. `apps/site/src/lib/metrics.ts` derives each metric; an integrity test compares the rendered HTML with the JSON files.

## Consequences

- Good: re-running `pnpm audit:all` updates every page.
- Bad: audits are committed artefacts that must be refreshed deliberately (their date is shown).
