# Security notes (2026-12-16 closure)

| Scanner                                                       | Result                                                   |
| ------------------------------------------------------------- | -------------------------------------------------------- |
| gitleaks (full history, 28 commits)                           | no leaks                                                 |
| `pnpm audit --audit-level high` (inside `make ci`)            | 0 high or critical; 4 moderate, all `jquery` (see below) |
| osv-scanner (`pnpm-lock.yaml`)                                | only `jquery` 1.12.4 (4 medium)                          |
| semgrep (p/security-audit) over `scripts packages apps tests` | 4 findings, justified below                              |
| trivy                                                         | not run: not installed on this PC (Miguel's item)        |

## Fixed

- `cross-spawn` (1 critical, 2 high, via eslint), `minimatch` and `css-what` (via astro > svgo): forced to patched versions with `pnpm.overrides` in `package.json` (`cross-spawn` 8.0.0, `minimatch` 11.0.13, `css-what` 8.1.0). All dev-only.

## Justified

- `jquery` 1.12.4 is the legacy library of the "before" sites. It is pinned on purpose: the case studies measure that old site against its redesign, so upgrading it would falsify the baseline. It is a devDependency, never shipped in an "after" site.
- semgrep `detect-child-process` in `scripts/build-all.ts:33`, `scripts/build-cafe.ts:22`, `scripts/doctor.mjs:14` and `scripts/task.ts:90`: local build and task runners. The command strings are literals chosen inside the scripts (or the `PNPM` runner name from the developer's own environment); no request, network or site content reaches them. They are not part of the published sites.

Commits: 32, all with the GitHub noreply address of Trysac; none with a UTP address.
