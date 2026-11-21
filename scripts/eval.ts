/**
 * Evals (no model at runtime: deterministic product checks).
 *   --fast  every committed audit validates against audit.v1, the seeded defects are detected on
 *           both devices, improvement gate met for all after sites (runs in pnpm run ci)
 *   full    re-measures everything with pnpm audit:all, then writes evidence/metrics.json and
 *           evidence/<date>/ (per-case before/after, build times, tests)
 *   --no-audit  same as full but from the committed audits (refreshes the test counts after an
 *           e2e run without re-measuring)
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { auditSchema, type Audit } from '../packages/audit/schema.ts';
import { improvement, improvementGate } from '../apps/site/src/lib/metrics.ts';
import { detected, type SeededDefect } from '../packages/audit/defects.ts';

const fast = process.argv.includes('--fast');
const SLUGS = ['contable', 'trekking', 'cafe'] as const;
const DEVICES = ['mobile', 'desktop'] as const;

if (!fast && !process.argv.includes('--no-audit')) {
  const r = spawnSync('node scripts/audit-all.ts', { shell: true, stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

const load = (slug: string, side: string, d: string): Audit | null => {
  const f = join('audits', slug, side, `${d}.json`);
  return existsSync(f) ? auditSchema.parse(JSON.parse(readFileSync(f, 'utf8'))) : null;
};
let failed = 0;
let total = 0;
const perCase: Record<string, unknown> = {};
for (const slug of SLUGS) {
  const devices: Record<string, unknown> = {};
  for (const d of DEVICES) {
    const b = load(slug, 'before', d);
    const a = load(slug, 'after', d);
    total++;
    if (!b || !a) {
      console.error(`eval: missing audits for ${slug} ${d}`);
      failed++;
      continue;
    }
    const gate = improvementGate(b, a);
    if (gate.length) {
      console.error(`eval: ${slug} ${d} fails the improvement gate: ${gate.join('; ')}`);
      failed++;
    }
    devices[d] = {
      composite: { before: b.composite.score, after: a.composite.score },
      lcp_ms: {
        before: b.vitals.lcp_ms,
        after: a.vitals.lcp_ms,
        improvement_pct: improvement('lcp', b.vitals.lcp_ms, a.vitals.lcp_ms),
      },
      weight_kb: {
        before: b.weight.total_kb,
        after: a.weight.total_kb,
        improvement_pct: improvement('weight_kb', b.weight.total_kb, a.weight.total_kb),
      },
      requests: { before: b.weight.requests, after: a.weight.requests },
      axe_rules: { before: b.a11y.rules.length, after: a.a11y.rules.length },
      lighthouse_after: a.lighthouse,
      measured_at: a.measured_at,
    };
  }
  perCase[slug] = devices;
}
const defects = JSON.parse(readFileSync('apps/before/defects.json', 'utf8')) as SeededDefect[];
const found = defects.filter((d) =>
  detected(
    d,
    DEVICES.map((dev) => load(d.case, 'before', dev)).filter((x): x is Audit => x !== null),
  ),
);
for (const d of defects)
  if (!found.includes(d)) console.error(`eval: seeded defect ${d.id} (${d.case}) not detected`);
total++;
if (found.length !== defects.length) failed++;
console.log(
  `eval: ${String(total - failed)}/${String(total)} checks pass; ${String(found.length)}/${String(defects.length)} seeded defects detected on both devices`,
);
mkdirSync('.cache', { recursive: true });
writeFileSync('.cache/eval.json', JSON.stringify({ total, failed }));
// Evidence is only written for a passing run (review C5).
if (fast || failed) process.exit(failed ? 1 : 0);

const readJson = (f: string): unknown =>
  existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as unknown) : null;
const vitest = readJson('.cache/vitest.json') as { numTotalTests?: number } | null;
const pw = readJson('.cache/playwright.json') as {
  stats?: { expected: number; unexpected: number };
} | null;
const coverage = readJson('coverage/coverage-summary.json') as {
  total?: { lines?: { pct: number } };
} | null;
const today = new Date(Date.now() - 5 * 3600_000).toISOString().slice(0, 10);
const metrics = {
  generated_at: today,
  cases: perCase,
  build_seconds: readJson('.cache/build-times.json'),
  tests: {
    unit: vitest?.numTotalTests ?? null,
    e2e: pw?.stats ? pw.stats.expected + pw.stats.unexpected : null,
    coverage_lines_pct: coverage?.total?.lines?.pct ?? null,
  },
  seeded_defects: { listed: defects.length, detected: found.length },
};
spawnSync('node scripts/readme-figures.ts', { shell: true, stdio: 'inherit' });
mkdirSync(join('evidence', today), { recursive: true });
writeFileSync('evidence/metrics.json', `${JSON.stringify(metrics, null, 2)}\n`);
writeFileSync(
  join('evidence', today, 'eval-summary.json'),
  `${JSON.stringify({ schema: 'l51-eval.v1', ...metrics }, null, 2)}\n`,
);
if (pw?.stats)
  writeFileSync(
    join('evidence', today, 'e2e-summary.json'),
    `${JSON.stringify(pw.stats, null, 2)}\n`,
  );
console.log(`eval: ${failed ? 'FAILED' : 'ok'} → evidence/metrics.json`);
process.exit(failed ? 1 : 0);
