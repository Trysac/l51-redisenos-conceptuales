import { describe, expect, it } from 'vitest';
import { METRICS } from '../../apps/site/src/lib/metrics.ts';
import { METRIC_KEYS, caseStudySchema } from '../../apps/site/src/lib/case-study.ts';
import { safeJsonLd } from '../../apps/site/src/lib/jsonld.ts';
import { auditSchema } from '../../packages/audit/schema.ts';
import { composite } from '../../packages/audit/score.ts';
import { perfect } from './audit.test.ts';

describe('every metric reads the audit', () => {
  const a = auditSchema.parse({ ...perfect(), composite: composite(perfect()) });
  const expected: Record<string, number> = {
    composite: 100,
    lcp: 900,
    cls: 0,
    tbt: 0,
    weight_kb: 120,
    requests: 10,
    a11y_violations: 0,
    lighthouse_perf: 100,
    lighthouse_a11y: 100,
    lighthouse_seo: 100,
  };
  for (const k of METRIC_KEYS) {
    it(k, () => {
      expect(METRICS[k].value(a)).toBe(expected[k]);
      expect(METRICS[k].label.es.length).toBeGreaterThan(2);
    });
  }
});

describe('contracts', () => {
  it('JSON-LD cannot close its script element', () => {
    const out = safeJsonLd({ name: '</script><b>&' });
    expect(out).not.toMatch(/[<>&]/);
    expect(JSON.parse(out)).toEqual({ name: '</script><b>&' });
  });
  it('case-study.v1 rejects hand-typed numbers and non-fictional businesses', () => {
    const base = {
      schema: 'case-study.v1',
      slug: 'contable',
      order: 1,
      business: { name: 'X', sector: { es: 'a', en: 'a' }, city: 'Lima', fictional: false },
    };
    expect(caseStudySchema.safeParse(base).success).toBe(false);
    expect(caseStudySchema.safeParse({ ...base, metrics_values: { lcp: 1 } }).success).toBe(false);
  });
});
