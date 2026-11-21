# Security policy

## Reporting a vulnerability

Please report vulnerabilities privately through GitHub's "Report a vulnerability" (Security tab
of https://github.com/Trysac/l51-redisenos-conceptuales). Do not open a public issue. You should
receive an answer within 7 days.

## Supported versions

Only the latest release receives fixes.

## Controls in this repository

- Threat notes: [`docs/security.md`](docs/security.md); review: [`docs/reviews/security-review.md`](docs/reviews/security-review.md).
- No secrets: the site is static and `.env` (deploy settings only) is git-ignored. gitleaks runs in
  `pnpm run ci` and in the pre-push hook (`make setup` installs it); there are no CI workflows.
- `pnpm audit` covers production and development dependencies (the audit tooling and the jQuery
  copy shipped in the "before" sites included).
- Local servers bind to `127.0.0.1` only (ports 25100-25199).
- The audit tool runs Chromium with its sandbox on, because it may load third-party pages.
