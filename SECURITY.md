# Security policy

## Reporting a vulnerability

Please report vulnerabilities privately through GitHub's "Report a vulnerability" (Security
tab of https://github.com/Trysac/l55-tienda-estatica-latam). Do not open a public issue.
You should receive an answer within 7 days.

## Supported versions

Only the latest release receives fixes.

## Controls in this repository

- Threat model (STRIDE + OWASP LLM Top 10 2026): `docs/security/threat-model.md`.
- Secrets only in environment variables; `.env` is git-ignored; gitleaks blocks in
  `pnpm run ci` and in the pre-push hook (`make setup` installs it); there are no CI workflows.
- No model-provider key in this repository or its runtime: model calls go through the
  portfolio-platform LLM gateway with a virtual key that has a hard `max_budget`.
- Per-run budgets (tokens, steps, tool calls) stop runaway agent loops.
- Services bind to `127.0.0.1`; `make expose` is the explicit opt-in to publish ports.
- Credential leak: follow `docs/runbooks/credential-leak.md` (revoke in < 15 min).
