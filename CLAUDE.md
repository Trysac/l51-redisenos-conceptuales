# Antes y después — 3 rediseños medidos (l51-redisenos-conceptuales)

Three website redesigns of fictitious businesses: deliberately aged "before" sites, accessible
bilingual "after" sites, and a reproducible audit (Playwright + Lighthouse + axe) whose JSON feeds
every number shown. This file is context for coding agents, not a security boundary.

Tracking: follow seguimiento-v2 (Trysac/00c-mirador/standard/seguimiento-v2.md).
Keep mirador.yaml, STATE.md and odd/tasks/*.md in that exact shape; update them in the same
commit that changes the state. Anything that needs Miguel is `needs-miguel`, never a note
inside `done`. No secrets or client data in these files.

## Hard rules

- Numbers on pages come from `audits/**/audit.json` (ADR 0002); never typed by hand.
- "Before" sites are intentionally bad but harmless: no network, no real third parties; tracker and
  cookie defects are local stubs.
- "After" sites: strict hashed CSP, WCAG 2.2 AA, budgets of the common sheet; forms open WhatsApp or
  `mailto:` only.
- No Docker (protocol §3.0). Validation is local: `pnpm run ci` (or `make ci`); `pnpm audit:all` re-measures.
- Every session, error and validation goes to `devlog/` (schema `devlog.v1`).
- Code, docs and commits in English, Conventional Commits, no co-author trailers.

## Commands

`pnpm dev` (port 25100) · `pnpm build` · `pnpm run ci` · `pnpm e2e` · `pnpm eval` ·
`pnpm audit:site <url> --out dir --device mobile|desktop --pdf` · `pnpm audit:all` · `pnpm devlog:report`.
