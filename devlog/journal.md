# Journal

## 2026-11-21

- Session S001 starts right after L55 closed, in the same conversation (Miguel confirmed the line
  L51 → L21 → L22 → 02 → 04). Shared documents unchanged since L55; read the L51 sheet.
- Created `Trysac/l51-redisenos-conceptuales` (private) with a repo-local noreply git identity.
- Reused L55's tooling (task runner, devlog report, dist gate, tokens): the reuse experiment of the
  common sheet §12 starts here.
- F1-F5: audit package (audit.v1, composite score), three aged before sites with 12 seeded
  defects, after sites for cases 1 and 2, case 3 on L55 v1.0.0, showcase with slider and tables read
  from audit JSON. ci green after three small fixes (coverage, input types, dead export: E005-E007).
- F6: three independent reviews (code 1 high/5 medium/7 low; security 0/2/9; architecture 2/8/6).
  The high code finding was real: the local server sent JPEGs as octet-stream, so legacy images were
  not counted and one "before" score was inflated. Fixed, then every audit re-measured with 3
  Lighthouse runs per page (median); the numbers moved by a few points and the README now
  regenerates them (ci fails on drift). Resolution table: docs/reviews/README.md.
- Reuse finding for the common sheet §12: the copied Makefile and SECURITY.md kept L55 targets and
  text (review A1, S9). Copying tooling needs a "rename everything" pass, or the shared template.
- Close: v1.0.0 tagged, repository kept private (owner's instruction); publication and deploy are
  needs-miguel.

## 2026-11-21 (UI/UX audit)

- Audit requested by the portfolio manager. The automated gates were already at their ceiling, but
  the landing the Hub links to showed no redesign at all. Every case card now shows its before/after
  pair. Header targets went to 44 px, case 3 moved to L55 v1.0.2 and all cases were re-measured.
  Report: [ux-audit-2026-11-21.md](../docs/reviews/ux-audit-2026-11-21.md).
- Slip: a full-page capture made the lazy-loaded desktop slider look empty. Checking it scrolled
  into view showed it works, and the audit script now scrolls before capturing.

## 2026-11-22

- v1.0.2: showcase (`SITE_URL=https://redisenos-conceptuales.josemiguelgomez.dev pnpm build`, check:dist ok, 84 pages) deployed to Cloudflare Pages at https://redisenos-conceptuales.josemiguelgomez.dev; checked HTTP 200 on the domain, the home page and the case 3 after site render, no console errors.
- v1.0.3: case pages end with a neutral "Método y cifras" / "Method and figures" link to the methodology instead of the redesign sales call to action (portfolio manager decision: the portfolio positions Miguel as an AI Engineer, not a web redesign seller); CHANGELOG reformatted by prettier.
- v1.0.4: restored the case-page call to action ("¿Quiere ver su web así antes de pagar?" / "Want to see your website like this before paying?", `MC001_URL`); correction of the v1.0.3 decision: Miguel confirmed web redesign is one of his services and a future client line.
- v1.0.5: Cloudflare Web Analytics enabled (cookieless, Miguel's decision). The Astro CSP in `apps/site/astro.config.ts` allows the injected beacon (`script-src https://static.cloudflareinsights.com`) and its reports (`connect-src https://cloudflareinsights.com`), pinned in `scripts/check-dist.ts`. `pnpm ci` green except `manifest`, whose system Python lacks PyYAML (validated with uv instead, ok); `SITE_URL=... pnpm build` rebuilt and redeployed. Case 3 after (pinned L55 template) keeps its own CSP.
