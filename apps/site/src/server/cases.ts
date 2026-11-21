/**
 * Build-time access to cases and audits. Paths resolve from the repository root (process.cwd(),
 * where every script and build runs). Missing audits do not break the build: the page shows
 * "pending measurement" so a fresh clone builds before `pnpm audit:all` (ADR 0002).
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';
import { caseStudySchema, type CaseStudy } from '../lib/case-study.ts';
import { auditSchema, type Audit } from '../../../../packages/audit/schema.ts';

const ROOT = resolve(process.env.L51_ROOT ?? process.cwd());
const CASES_DIR = join(ROOT, 'apps', 'site', 'src', 'content', 'cases');

let cache: CaseStudy[] | null = null;
export function cases(): CaseStudy[] {
  if (cache) return cache;
  cache = readdirSync(CASES_DIR)
    .filter((f) => f.endsWith('.yaml'))
    .map((f) => {
      const r = caseStudySchema.safeParse(parse(readFileSync(join(CASES_DIR, f), 'utf8')));
      if (!r.success)
        throw new Error(
          `Invalid case ${f}: ${r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`,
        );
      return r.data;
    })
    .sort((a, b) => a.order - b.order);
  return cache;
}

export function audit(ref: string): Audit | null {
  const file = join(ROOT, ref);
  if (!existsSync(file)) return null;
  return auditSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
}

export function caseAudits(c: CaseStudy) {
  return {
    before: { mobile: audit(c.before.audits.mobile), desktop: audit(c.before.audits.desktop) },
    after: { mobile: audit(c.after.audits.mobile), desktop: audit(c.after.audits.desktop) },
  };
}

export function hasReport(slug: string): boolean {
  return existsSync(join(ROOT, 'audits', slug, 'report.pdf'));
}
