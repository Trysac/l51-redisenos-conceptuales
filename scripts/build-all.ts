/**
 * pnpm build: the whole showcase into dist/ (one Cloudflare Pages deploy).
 *   1. build-assets (illustrations) → 2. Astro app (showcase + cases 1 and 2 after) →
 *   3. before sites → 4. case 3 after on L55 v1.0.0 → 5. audits, PDFs, _headers, robots, sitemap index.
 * Astro empties dist/ first, so the order matters. `--if-missing` skips when dist/ is complete.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const dist = join(root, 'dist');
if (
  process.argv.includes('--if-missing') &&
  ['es/index.html', 'demos/contable/antes/index.html', 'demos/cafe/despues/es/index.html'].every(
    (p) => existsSync(join(dist, p)),
  )
) {
  console.log('build-all: dist/ complete, skipped');
  process.exit(0);
}
const times: Record<string, number> = {};
function step(name: string, cmd: string): void {
  const t0 = Date.now();
  const r = spawnSync(cmd, { shell: true, stdio: 'inherit', env: process.env });
  if (r.status !== 0) {
    console.error(`build-all: ${name} failed`);
    process.exit(r.status ?? 1);
  }
  times[name] = Math.round((Date.now() - t0) / 100) / 10;
}

step('assets', 'node scripts/build-assets.ts');
step('site', 'astro build --root apps/site');
step('before', 'node scripts/build-before.ts');
step('cafe', 'node scripts/build-cafe.ts');

// Audit JSON and PDF reports are published next to the cases (linked from the case pages).
if (existsSync(join(root, 'audits'))) {
  for (const slug of readdirSync(join(root, 'audits'))) {
    const pdf = join(root, 'audits', slug, 'report.pdf');
    mkdirSync(join(dist, 'audits', slug), { recursive: true });
    if (existsSync(pdf)) cpSync(pdf, join(dist, 'audits', slug, 'report.pdf'));
    cpSync(join(root, 'audits', slug), join(dist, 'audits', slug), {
      recursive: true,
      filter: (s) => !s.endsWith('.pdf') || s === pdf,
    });
  }
}
const site = (process.env.SITE_URL ?? 'https://redisenos.example.com').replace(/\/$/, '');
writeFileSync(
  join(dist, '_headers'),
  `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Strict-Transport-Security: max-age=31536000; includeSubDomains\n  Content-Security-Policy: frame-ancestors 'none'\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()\n/_assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`,
);
writeFileSync(
  join(dist, 'robots.txt'),
  `User-agent: *\nAllow: /\nDisallow: /demos/*/antes/\nSitemap: ${site}/sitemap-index.xml\n`,
);
writeFileSync(
  join(dist, 'sitemap-index.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['sitemap.xml', 'demos/contable/despues/sitemap.xml', 'demos/trekking/despues/sitemap.xml', 'demos/cafe/despues/sitemap.xml'].map((p) => `<sitemap><loc>${site}/${p}</loc></sitemap>`).join('')}</sitemapindex>\n`,
);
mkdirSync(join(root, '.cache'), { recursive: true });
writeFileSync(join(root, '.cache', 'build-times.json'), JSON.stringify(times, null, 2));
console.log(
  `build-all: ${Object.entries(times)
    .map(([k, v]) => `${k} ${String(v)} s`)
    .join(', ')}`,
);
