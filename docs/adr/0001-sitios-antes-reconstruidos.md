# ADR-0001: The 'before' sites are deliberate, harmless reconstructions

- Status: accepted
- Date: 2026-11-21
- Deciders: L51 principal engineer (agent); Miguel reviews the ADRs marked `revisable-por-miguel`

## Context and problem statement

The cases need a measurable starting point. Using real businesses' sites would expose them (sheet §13 forbids it) and would change under our feet.

## Decision drivers

- Reproducible numbers.
- No real business, tracker or network call involved.
- Defects that a reader recognises from real small-business sites.

## Considered options

1. Screenshots of imaginary old sites (no numbers).
2. Static HTML reconstructions in 2015 style with 12 seeded defects, built locally (chosen).

## Decision

Option 2: `apps/before/<case>/` (table layout, jQuery 1.12.4 render-blocking, inline styles, no viewport, unoptimised images generated with deterministic noise, local tracker stubs that set cookies without network). `apps/before/defects.json` lists the 12 defects and `tests/unit/defects.test.ts` proves the audit detects each one. A fixed band says "Reconstrucción ficticia para el caso de estudio". The dist gate and the improvement thresholds skip them on purpose.

## Consequences

- Good: every finding in a case page is backed by a reproducible measurement.
- Bad: the 'before' numbers depend on choices we made; the case pages say so.
