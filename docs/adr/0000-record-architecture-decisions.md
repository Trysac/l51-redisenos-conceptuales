# ADR-0000: Record architecture decisions

- Status: accepted
- Date: 2026-11
- Deciders: project owner

## Context and problem statement

Decisions about Antes y después (L51) must stay traceable for reviewers, future maintainers and
coding agents, and the portfolio hub links them from the case study.

## Considered options

1. MADR files numbered in `docs/adr/`.
2. Decisions in pull request descriptions only.

## Decision

Option 1: Markdown Architecture Decision Records (MADR), one file per decision,
`NNNN-title-in-kebab-case.md`, copied from [template.md](template.md). An ADR is
immutable once accepted; a later ADR supersedes it.

## Consequences

- Good: decisions are reviewable in the same pull request as the code.
- Bad: small overhead per decision; keep each ADR short.
