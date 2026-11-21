# Changelog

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
