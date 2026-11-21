/**
 * pnpm audit:site <url> [--out dir] [--device mobile|desktop|both] [--pdf]
 * Writes <out>/<device>.json (audit.v1) and, with --pdf, <out>/report.pdf. Works on any public URL.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { collect } from './collect.ts';
import { reportHtml, writePdf } from './report.ts';
import type { Audit } from './schema.ts';

const args = process.argv.slice(2);
const opt = (n: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};
// Flags that take a value; --pdf takes none, so a URL after it is still the URL (review C10).
const VALUED = new Set(['--out', '--device']);
const url = args.find((a, i) => !a.startsWith('--') && !VALUED.has(args[i - 1] ?? ''));
if (!url || !/^https?:\/\//.test(url)) {
  console.error(
    'usage: pnpm audit:site <http(s)-url> [--out audits/x] [--device mobile|desktop|both] [--pdf]',
  );
  process.exit(2);
}
const out = opt('out') ?? 'audits/adhoc';
const which = opt('device') ?? 'both';
if (!['both', 'mobile', 'desktop'].includes(which)) {
  console.error(`audit:site: --device must be mobile, desktop or both (got ${which})`);
  process.exit(2);
}
const devicesToRun =
  which === 'both' ? (['mobile', 'desktop'] as const) : ([which] as ['mobile' | 'desktop']);
mkdirSync(out, { recursive: true });
const results: { label: string; audit: Audit }[] = [];
for (const d of devicesToRun) {
  const audit = await collect(url, d);
  writeFileSync(join(out, `${d}.json`), `${JSON.stringify(audit, null, 2)}\n`);
  results.push({ label: d, audit });
  console.log(
    `audit ${d}: composite ${String(audit.composite.score)} · LH ${String(audit.lighthouse.performance)}/${String(audit.lighthouse.accessibility)}/${String(audit.lighthouse.best_practices)}/${String(audit.lighthouse.seo)} · LCP ${String(audit.vitals.lcp_ms)} ms · ${String(audit.weight.total_kb)} KB`,
  );
}
if (args.includes('--pdf')) {
  await writePdf(reportHtml(`Audit: ${url}`, results), join(out, 'report.pdf'));
  console.log(`audit: ${join(out, 'report.pdf')}`);
}
