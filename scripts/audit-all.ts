/**
 * pnpm audit:all [--only before|after] [--case slug] [--device mobile|desktop|both] [--out dir]
 * Serves dist/ on 127.0.0.1:25102 (gzip, like Pages), audits every case's before and after home
 * pages on mobile and desktop, and writes audits/<case>/<before|after>/<device>.json plus
 * audits/<case>/report.pdf. The showcase reads only these files (ADR 0002).
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, devices } from '@playwright/test';
import { collect } from '../packages/audit/collect.ts';
import { reportHtml, writePdf } from '../packages/audit/report.ts';
import type { Audit } from '../packages/audit/schema.ts';

export const CASES = [
  { slug: 'contable', before: '/demos/contable/antes/', after: '/demos/contable/despues/es/' },
  { slug: 'trekking', before: '/demos/trekking/antes/', after: '/demos/trekking/despues/es/' },
  { slug: 'cafe', before: '/demos/cafe/antes/', after: '/demos/cafe/despues/es/' },
] as const;

const args = process.argv.slice(2);
const opt = (n: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const only = opt('only');
const onlyCase = opt('case');
const which = opt('device') ?? 'both';
if (!['both', 'mobile', 'desktop'].includes(which)) {
  console.error(`audit:all: --device must be mobile, desktop or both (got ${which})`);
  process.exit(2);
}
// --out writes elsewhere (the load target), so the committed audits stay one coherent run (C6).
const out = opt('out') ?? 'audits';
const deviceList =
  which === 'both' ? (['mobile', 'desktop'] as const) : ([which] as ['mobile' | 'desktop']);
const PORT = 25102;
const origin = `http://127.0.0.1:${String(PORT)}`;

if (!existsSync('dist')) {
  console.error('audit:all: dist/ missing, run pnpm build first');
  process.exit(1);
}
async function up(): Promise<boolean> {
  try {
    await fetch(`${origin}/`, { signal: AbortSignal.timeout(500) });
    return true;
  } catch {
    return false;
  }
}
// A server already on the port could be serving another build: refuse it (review C9).
if (await up()) {
  console.error(`audit:all: port ${String(PORT)} is busy; stop that server first`);
  process.exit(1);
}
const server = spawn(process.execPath, ['scripts/serve.ts', 'dist', String(PORT)], {
  stdio: ['ignore', 'ignore', 'inherit'],
});
const deadline = Date.now() + 15_000;
while (!(await up())) {
  if (Date.now() > deadline) {
    server.kill();
    console.error('audit:all: server did not start');
    process.exit(1);
  }
  await new Promise((r) => setTimeout(r, 100));
}
try {
  for (const c of CASES) {
    if (onlyCase && c.slug !== onlyCase) continue;
    for (const side of ['before', 'after'] as const) {
      if (only && only !== side) continue;
      const path = side === 'before' ? c.before : c.after;
      if (!existsSync(join('dist', path, 'index.html'))) {
        console.log(`audit:all: skip ${c.slug} ${side} (not built)`);
        continue;
      }
      const dir = join(out, c.slug, side);
      mkdirSync(dir, { recursive: true });
      for (const d of deviceList) {
        const audit = await collect(`${origin}${path}`, d);
        writeFileSync(join(dir, `${d}.json`), `${JSON.stringify(audit, null, 2)}\n`);
        console.log(
          `audit ${c.slug} ${side} ${d}: composite ${String(audit.composite.score)}, LCP ${String(audit.vitals.lcp_ms)} ms, ${String(audit.weight.total_kb)} KB, axe ${String(audit.a11y.rules.length)} rules`,
        );
      }
    }
    // The PDF always compares both sides when both exist on disk.
    const all = (['before', 'after'] as const).flatMap((side) =>
      deviceList.flatMap((d) => {
        const f = join(out, c.slug, side, `${d}.json`);
        return existsSync(f)
          ? [
              {
                label: `${side === 'before' ? 'Before' : 'After'} · ${d}`,
                audit: JSON.parse(readFileSync(f, 'utf8')) as Audit,
              },
            ]
          : [];
      }),
    );
    if (all.length)
      await writePdf(
        reportHtml(`Audit report: ${c.slug} (fictitious business)`, all),
        join(out, c.slug, 'report.pdf'),
      );
  }
  // Screenshots for the before/after slider (viewport captures, JPEG), unless --no-shots.
  if (!args.includes('--no-shots')) {
    const browser = await chromium.launch();
    try {
      mkdirSync('apps/site/src/assets/screens', { recursive: true });
      for (const c of CASES) {
        if (onlyCase && c.slug !== onlyCase) continue;
        for (const side of ['before', 'after'] as const) {
          const path = side === 'before' ? c.before : c.after;
          if (!existsSync(join('dist', path, 'index.html'))) continue;
          for (const d of ['mobile', 'desktop'] as const) {
            const ctx = await browser.newContext(
              d === 'mobile' ? devices['Pixel 7'] : { viewport: { width: 1280, height: 800 } },
            );
            const page = await ctx.newPage();
            await page.goto(`${origin}${path}`, { waitUntil: 'networkidle' });
            await page.evaluate(() => document.fonts.ready);
            await page.screenshot({
              path: `apps/site/src/assets/screens/${c.slug}-${side}-${d}.jpg`,
              type: 'jpeg',
              quality: 78,
            });
            await ctx.close();
          }
        }
      }
      console.log('audit:all: screenshots → apps/site/src/assets/screens/');
    } finally {
      await browser.close();
    }
  }
} finally {
  server.kill();
}
