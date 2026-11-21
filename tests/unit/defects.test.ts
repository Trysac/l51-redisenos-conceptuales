/**
 * Sheet §7: the audit must detect the 12 defects seeded in the "before" sites, on mobile and
 * desktop, and none of them may remain in the "after" sites. Reads the committed audits/
 * (regenerate with pnpm audit:all); a missing audit is a failure, never a skip (review C8).
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import type { Audit } from '../../packages/audit/schema.ts';
import { PREDICATES, detected, type SeededDefect } from '../../packages/audit/defects.ts';

const defects = JSON.parse(readFileSync('apps/before/defects.json', 'utf8')) as SeededDefect[];
const load = (slug: string, side: 'before' | 'after', device: string): Audit => {
  const f = `audits/${slug}/${side}/${device}.json`;
  expect(existsSync(f), `${f} missing: run pnpm audit:all`).toBe(true);
  return JSON.parse(readFileSync(f, 'utf8')) as Audit;
};

describe('seeded defects', () => {
  it('lists exactly 12 defects, each with a predicate', () => {
    expect(defects).toHaveLength(12);
    for (const d of defects) expect(PREDICATES[d.id], d.id).toBeTypeOf('function');
  });
  for (const d of defects) {
    for (const device of ['mobile', 'desktop'] as const) {
      it(`${d.id} (${d.case}, ${device}) is detected in the before site: ${d.defect}`, () => {
        expect(PREDICATES[d.id]?.(load(d.case, 'before', device))).toBe(true);
      });
      it(`${d.id} (${d.case}, ${device}) is absent from the after site`, () => {
        expect(PREDICATES[d.id]?.(load(d.case, 'after', device))).toBe(false);
      });
    }
  }
  it('detected() needs every device and a known predicate', () => {
    const d = defects[0] as SeededDefect;
    const a = load(d.case, 'before', 'mobile');
    expect(detected(d, [a])).toBe(true);
    expect(detected(d, [])).toBe(false);
    expect(detected({ ...d, id: 'D99' }, [a])).toBe(false);
  });
});
