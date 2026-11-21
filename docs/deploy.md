# Deploy

One static folder (`dist/`) on Cloudflare Pages at `https://redisenos-conceptuales.<PORTFOLIO_DOMAIN>`
(protocol §7). Same steps as L55: `cp .env.example .env`, fill `PORTFOLIO_DOMAIN`,
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, then:

```bash
SITE_URL=https://redisenos-conceptuales.$PORTFOLIO_DOMAIN corepack pnpm build
npx -y wrangler@4.161.0 pages deploy dist --project-name redisenos-conceptuales --branch main
```

`dist/_headers` adds HSTS, `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy` and immutable caching
for hashed assets. The "before" sites are excluded from search engines in `robots.txt`.
After the first deploy, re-run `pnpm audit:all` against the public URL to publish production numbers
(`node packages/audit/cli.ts https://… --out audits/x`).
