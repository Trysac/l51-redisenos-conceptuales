/**
 * Sheet §7: the audit must detect the 12 defects seeded in the "before" sites, and none of them
 * may remain in the "after" sites. Reads the committed audits/ (regenerate with pnpm audit:all).
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import type { Audit } from '../../packages/audit/schema.ts';

const defects = JSON.parse(readFileSync('apps/before/defects.json', 'utf8')) as {
  id: string;
  case: string;
  defect: string;
  check: string;
}[];
const hasRule = (a: Audit, id: string) => a.a11y.rules.some((r) => r.id === id);
export const PREDICATES: Record<string, (a: Audit) => boolean> = {
  D1: (a) => !a.seo.viewport,
  D2: (a) => a.security.insecure_references > 0,
  D3: (a) => hasRule(a, 'label'),
  D4: (a) => hasRule(a, 'color-contrast'),
  D5: (a) => a.weight.by_type.image.kb > 5000,
  D6: (a) => a.images.without_dimensions > 0,
  D7: (a) => a.a11y.alt_missing > 0,
  D8: (a) => a.seo.hreflang === 0,
  D9: (a) => a.privacy.trackers.length >= 2,
  D10: (a) => a.privacy.insecure_cookies > 0,
  D11: (a) => !a.seo.description && a.seo.json_ld.blocks === 0,
  D12: (a) => a.images.legacy_format > 0,
};
const load = (slug: string, side: 'before' | 'after'): Audit | null => {
  const f = `audits/${slug}/${side}/mobile.json`;
  return existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as Audit) : null;
};

describe('seeded defects', () => {
  it('lists exactly 12 defects, each with a predicate', () => {
    expect(defects).toHaveLength(12);
    for (const d of defects) expect(PREDICATES[d.id], d.id).toBeTypeOf('function');
  });
  for (const d of defects) {
    it(`${d.id} (${d.case}) is detected in the before site: ${d.defect}`, () => {
      const a = load(d.case, 'before');
      expect(a, `audits/${d.case}/before/mobile.json missing: run pnpm audit:all`).not.toBeNull();
      expect(PREDICATES[d.id]?.(a as Audit)).toBe(true);
    });
    it(`${d.id} (${d.case}) is absent from the after site`, ({ skip }) => {
      const a = load(d.case, 'after');
      if (!a) skip();
      else expect(PREDICATES[d.id]?.(a)).toBe(false);
    });
  }
});
