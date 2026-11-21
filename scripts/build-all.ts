/**
 * pnpm build: the whole showcase into dist/ (one Cloudflare Pages deploy).
 *   1. build-assets (illustrations) → 2. Astro app (showcase + cases 1 and 2 after) →
 *   3. before sites → 4. case 3 after on L55 v1.0.0 → 5. audits, PDFs, _headers, robots, sitemap index.
 * Astro empties dist/ first, so the order matters. `--if-missing` skips when dist/ is complete.
 */
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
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
const site = (process.env.SITE_URL ?? 'https://redisenos-conceptuales.example.com').replace(
  /\/$/,
  '',
);
// Pages and crawlers read only the root _headers and robots.txt: fold in the ones L55 writes for
// case 3 (review S7), and keep the before sites out of search results with a header (review S8).
const cafeDir = join(dist, 'demos', 'cafe', 'despues');
const nestedHeaders = existsSync(join(cafeDir, '_headers'))
  ? readFileSync(join(cafeDir, '_headers'), 'utf8')
      .split(/\r?\n/)
      .map((l) => (l.startsWith('/') ? `/demos/cafe/despues${l}` : l))
      .join('\n')
      .trim()
  : '';
const nestedDisallow = existsSync(join(cafeDir, 'robots.txt'))
  ? readFileSync(join(cafeDir, 'robots.txt'), 'utf8')
      .split(/\r?\n/)
      .filter((l) => l.startsWith('Disallow:'))
  : [];
for (const f of ['_headers', 'robots.txt']) rmSync(join(cafeDir, f), { force: true });
writeFileSync(
  join(dist, '_headers'),
  `/demos/*/antes/*\n  X-Robots-Tag: noindex, nofollow\n${nestedHeaders ? `${nestedHeaders}\n` : ''}/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Strict-Transport-Security: max-age=31536000; includeSubDomains\n  Content-Security-Policy: frame-ancestors 'none'\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()\n/_assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`,
);
writeFileSync(
  join(dist, 'robots.txt'),
  `User-agent: *\nAllow: /\n${nestedDisallow.map((l) => `${l}\n`).join('')}Sitemap: ${site}/sitemap-index.xml\n`,
);
writeFileSync(
  join(dist, 'sitemap-index.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['sitemap.xml', 'demos/contable/despues/sitemap.xml', 'demos/trekking/despues/sitemap.xml', 'demos/cafe/despues/sitemap.xml'].map((p) => `<sitemap><loc>${site}/${p}</loc></sitemap>`).join('')}</sitemapindex>\n`,
);
// factory-metrics.v1 for the Hub (common sheet §5, review A4): measured evidence plus the cost of
// building this piece, summed from devlog/sessions.jsonl.
const readJson = (f: string): unknown =>
  existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as unknown) : null;
const sessions = existsSync(join(root, 'devlog', 'sessions.jsonl'))
  ? readFileSync(join(root, 'devlog', 'sessions.jsonl'), 'utf8')
      .split(/\r?\n/)
      .filter(Boolean)
      .map(
        (l) =>
          JSON.parse(l) as { minutes: number; cost_usd: number; tokens: Record<string, number> },
      )
  : [];
writeFileSync(
  join(dist, 'metrics.json'),
  `${JSON.stringify(
    {
      schema: 'factory-metrics.v1',
      project: 'l51-redisenos-conceptuales',
      generated_at: new Date().toISOString(),
      build_seconds: times,
      factory: {
        sessions: sessions.length,
        minutes: sessions.reduce((s, x) => s + x.minutes, 0),
        cost_usd: Math.round(sessions.reduce((s, x) => s + x.cost_usd, 0) * 100) / 100,
        tokens: sessions.reduce(
          (s, x) => s + Object.values(x.tokens).reduce((a, b) => a + b, 0),
          0,
        ),
      },
      measured: readJson(join(root, 'evidence', 'metrics.json')),
    },
    null,
    2,
  )}
`,
);
mkdirSync(join(root, '.cache'), { recursive: true });
writeFileSync(join(root, '.cache', 'build-times.json'), JSON.stringify(times, null, 2));
console.log(
  `build-all: ${Object.entries(times)
    .map(([k, v]) => `${k} ${String(v)} s`)
    .join(', ')}`,
);
