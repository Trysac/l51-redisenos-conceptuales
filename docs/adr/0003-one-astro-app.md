# ADR-0003: One Astro app hosts the showcase and the 'after' sites of cases 1 and 2

- Status: accepted
- Date: 2026-11-21
- Deciders: L51 principal engineer (agent); Miguel reviews the ADRs marked `revisable-por-miguel`

## Context and problem statement

The sheet sketches `apps/showcase`, `apps/after-contable` and `apps/after-trekking` as separate apps in a pnpm workspace.

## Decision drivers

- Build time and maintenance on a shared, loaded laptop.
- Each after site must still look like its own business.

## Considered options

1. Three Astro apps.
2. One app (`apps/site`) with a layout, palette and font pair per case under `/demos/<case>/despues/` (chosen).

## Decision

Option 2. Each case has its own layout component, scoped CSS custom properties and fonts; nothing visual is shared with the showcase except the reset. Case 3 stays a separate build of the L55 template (ADR 0004).

## Consequences

- Good: one build, one CSP config, shared tests.
- Bad: the after sites share a dependency graph; a template user would split them.

Marker: `revisable-por-miguel`.
