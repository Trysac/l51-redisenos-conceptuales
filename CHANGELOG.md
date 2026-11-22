# Changelog

## [1.0.5] - 2026-11-22

### Fixed

- The showcase CSP (`apps/site/astro.config.ts`, the home, case and method pages and the after sites of cases 1 and 2)
  allows Cloudflare Web Analytics, the cookieless beacon that Cloudflare Pages injects into every page: `script-src`
  adds `https://static.cloudflareinsights.com` and `connect-src` adds `https://cloudflareinsights.com`. Nothing else
  is loosened; `scripts/check-dist.ts` pins both hosts. Case 3 after keeps the CSP of the pinned L55 template, so the
  beacon stays blocked there until L55 allows it.

## [1.0.4] - 2026-11-22

### Changed

- Restored the case-page call to action (web redesign is one of the author's services):
  "¿Quiere ver su web así antes de pagar?" / "Want to see your website like this before
  paying?", linking to `MC001_URL`, replaces the "Método y cifras" / "Method and figures" close.

## [1.0.3] — 2026-11-22

### Changed

- Case pages: the closing sales call to action ("¿Quiere ver su web así antes de pagar?" /
  "Want to see your website like this before paying?") is replaced by a neutral close,
  "Método y cifras" / "Method and figures", linking to the methodology page. The unused
  `MC001_URL` constant is removed.

## [1.0.2] — 2026-11-22

### Added

- The showcase is live on Cloudflare Pages: https://redisenos-conceptuales.josemiguelgomez.dev (built with `SITE_URL` set to that origin; `check:dist` ok).
- `portfolio.yaml` `links.demo` points to it.

## [1.0.1] — 2026-11-21

UI/UX audit ([report](docs/reviews/ux-audit-2026-11-21.md)): 1 high, 8 medium and 5 low findings, all fixed.

### Fixed

- Landing: a before/after pair of real captures on every case card, a visible "Ver el caso →",
  and three measured facts read from the audit JSON; professional lead copy, and no internal
  command in the footer; footer links as a spaced list.
- Case pages: phone and desktop comparisons side by side on wide screens; the PDF report link is
  44 px tall; "Dispositivo: Móvil".
- 44 px header targets (links, brand, skip link) on the showcase and both after sites.
- Trekking tour page: a 16 : 7 banner and the request button next to the key facts; Spanish
  altitudes without a separator. Contable: prices aligned across cards.
- Case 3 built with L55 v1.0.2 (that template's own UX fixes), pinned by commit; all cases
  re-measured.

### Added

- Hub preview in `portfolio.yaml` (`media.cover`, `media.gallery`) from `scripts/screenshots.ts`;
  the READMEs open with it.
- `scripts/ux-audit.ts`: axe, overflow, target size and Hub criteria at 375/768/1366/1440 px, light
  and dark.

## [1.0.0] — 2026-11-21

### Added

- `packages/audit` with `audit.v1`, Lighthouse/axe/DOM collectors, published composite score, CLI
  (`pnpm audit:site`) and a 2-page PDF report.
- Three aged "before" sites with 12 seeded, harmless defects and a detection test.
- "After" sites for an accounting firm and a trekking agency (ES/EN), and a coffee exporter built on
  the L55 template v1.0.0.
- Showcase: index, case pages with an accessible before/after slider, metrics from audit JSON,
  methodology; integrity and minimum-improvement tests.
- Local validation, e2e with axe, evals, devlog and development report.
- `/licencias`, an accessibility statement, `metrics.json` (`factory-metrics.v1`) and
  `project-release.v1` (`pnpm release`).
- `make doctor` and `make deploy` (Cloudflare Pages, stops before uploading if a setting is missing).

### Changed after the independent reviews

- Audits use 3 Lighthouse runs per page (median), keep Chromium's sandbox, refuse failed loads and
  count legacy image formats correctly; every audit was re-measured.
- The release gate adds Lighthouse accessibility 100, best practices ≥ 95, SEO 100 and mobile LCP
  < 2 s; the integrity test checks every visible cell; README figures are generated from the audits.
- Case 3 is pinned to the L55 commit and included in the dist gate; before sites are `noindex` and
  send nothing anywhere. Resolution of every finding: `docs/reviews/README.md`.
