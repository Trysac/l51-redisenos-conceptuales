#!/usr/bin/env sh
# `make deploy` for l51-redisenos-conceptuales (protocol §7): dist/ on Cloudflare Pages at
# https://$PROJECT_SUBDOMAIN.$PORTFOLIO_DOMAIN. Runs on the owner's machine (no workflow) and stops
# before any upload when a setting is missing. Never prints the API token. See docs/deploy.md.
set -eu

SUBDOMAIN="${PROJECT_SUBDOMAIN:-redisenos-conceptuales}"
WRANGLER="${WRANGLER:-npx -y wrangler@4.161.0}"
problems=""
missing() { problems="${problems}  - $1
"; }

domain="${PORTFOLIO_DOMAIN:-}"
if [ -z "$domain" ]; then
  missing "PORTFOLIO_DOMAIN is not set (the single portfolio domain, e.g. example.com)."
elif ! printf '%s' "$domain" | grep -Eq '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$'; then
  missing "PORTFOLIO_DOMAIN must be a bare lowercase domain such as example.com; got \"$domain\"."
fi
printf '%s' "$SUBDOMAIN" | grep -Eq '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$' ||
  missing "PROJECT_SUBDOMAIN must be one lowercase DNS label; got \"$SUBDOMAIN\"."
[ -n "${CLOUDFLARE_API_TOKEN:-}" ] || missing "CLOUDFLARE_API_TOKEN is not set (Pages:Edit; docs/deploy.md)."
[ -n "${CLOUDFLARE_ACCOUNT_ID:-}" ] || missing "CLOUDFLARE_ACCOUNT_ID is not set (dashboard -> Workers & Pages -> Account ID)."
[ -d dist ] || missing "dist/ does not exist: run make build first."

if [ -n "$problems" ]; then
  echo "make deploy: not configured, nothing was uploaded." >&2
  printf '%s' "$problems" >&2
  echo "See docs/deploy.md and docs/handoff/miguel-checklist.md." >&2
  exit 1
fi
$WRANGLER pages deploy dist --project-name "${PAGES_PROJECT:-redisenos-conceptuales}" --branch main
echo "make deploy: uploaded dist/; attach $SUBDOMAIN.$domain as the project's custom domain once."
