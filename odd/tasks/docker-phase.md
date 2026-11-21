# Docker phase

Objective: List every task that needs containers (protocol §3.0); L51 is static and needs none.
Branch: `main`
Delivery: not applicable
Runner: `pnpm run ci`

## Specs
- S1 Protocol §3.0.5: every Docker-dependent task recorded with its RAM estimate

## Tasks
| ID | Task | Specs | Route | Status | Commit |
|---|---|---|---|---|---|
| T1 | Review the scope for container needs (builds, audits, e2e and Lighthouse run on the host) | S1 | inline | done (no task needs Docker) | |
