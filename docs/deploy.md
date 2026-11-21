# Deploy

One static folder (`dist/`) on Cloudflare Pages at `https://redisenos-conceptuales.<PORTFOLIO_DOMAIN>`
(protocol §7). Same steps as L55: `cp .env.example .env`, fill `PORTFOLIO_DOMAIN`,
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, then `make deploy` (it stops before uploading
anything if a setting is missing). By hand it is:

```bash
SITE_URL=https://redisenos-conceptuales.$PORTFOLIO_DOMAIN corepack pnpm build
npx -y wrangler@4.161.0 pages deploy dist --project-name redisenos-conceptuales --branch main
```

`dist/_headers` adds HSTS, `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy` and immutable caching
for hashed assets. The "before" sites carry `X-Robots-Tag: noindex, nofollow`; case 3's own `_headers` and
`robots.txt` rules (from L55) are folded into the root files, the only ones Pages and crawlers read.
After the first deploy, re-run `pnpm audit:all` against the public URL to publish production numbers
(`node packages/audit/cli.ts https://… --out audits/x`).
