# ADR-0005: Tooling reused from L55; the shared template stays inside the product repositories

- Status: accepted
- Date: 2026-11-21
- Deciders: L51 principal engineer (agent); Miguel reviews the ADRs marked `revisable-por-miguel`

## Context and problem statement

The common sheet §14 wanted L51's epic 0 to create `web-showcase-template`. L55 already built those pieces (L55 ADR 0006).

## Decision drivers

- Measure reuse honestly (common sheet §12).
- Do not create extra repositories.

## Considered options

1. Create the template repository now.
2. Copy L55's task runner, dist gate, devlog report, static server, tokens package and manifest validator, adapted (chosen).

## Decision

Option 2. The copied files are listed in the journal; the development report compares L51's cost with L55's. Extracting a template repository remains a follow-up.

## Consequences

- Good: L51 started validating within minutes.
- Bad: two copies of the tooling until it is extracted.

Marker: `revisable-por-miguel`.
