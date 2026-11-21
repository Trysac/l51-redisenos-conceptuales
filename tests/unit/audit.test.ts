import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  accessibilityPart,
  composite,
  linear,
  privacyPart,
  seoPart,
  weightPart,
  WEIGHTS,
} from '../../packages/audit/score.ts';
import { detectTrackers, isGenericAlt, mapResourceType } from '../../packages/audit/collect.ts';
import { auditSchema } from '../../packages/audit/schema.ts';

import { perfect } from './fixtures.ts';

describe('scoring', () => {
  it('weights add up to 1', () => {
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });
  it('a perfect audit scores 100 and validates', () => {
    const a = perfect();
    const c = composite(a);
    expect(c.score).toBe(100);
    expect(auditSchema.safeParse({ ...a, composite: c }).success).toBe(true);
  });
  it('linear curve', () => {
    expect(linear(400, 500, 5000)).toBe(100);
    expect(linear(5000, 500, 5000)).toBe(0);
    expect(linear(2750, 500, 5000)).toBe(50);
  });
  it('penalises defects in each part', () => {
    const a = perfect();
    expect(
      accessibilityPart(
        { ...a.a11y, violations: { critical: 1, serious: 2, moderate: 0, minor: 0 } },
        100,
      ),
    ).toBe(55);
    expect(accessibilityPart({ ...a.a11y, alt_missing: 30 }, 100)).toBe(0);
    expect(
      weightPart(
        { ...a.weight, total_kb: 12000, requests: 200 },
        { ...a.images, without_dimensions: 4, legacy_format: 4 },
      ),
    ).toBe(0);
    expect(
      seoPart({ ...a.seo, viewport: false, description: false, hreflang: 0, sitemap: false }, 80),
    ).toBe(62);
    expect(
      privacyPart(
        {
          trackers: [
            { name: 'x', url: 'u' },
            { name: 'y', url: 'v' },
          ],
          cookies: [],
          insecure_cookies: 2,
        },
        { csp: false, insecure_references: 1, external_hosts: [] },
      ),
    ).toBe(0);
    expect(
      privacyPart(
        { trackers: [], cookies: [], insecure_cookies: 0 },
        { csp: false, insecure_references: 0, external_hosts: [] },
      ),
    ).toBe(90);
  });
  it('property: the composite stays in 0..100 and never rises when a part drops', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100 }),
        fc.integer({ min: 0, max: 100 }),
        fc.integer({ min: 0, max: 20 }),
        (perf, seo, serious) => {
          const a = perfect();
          a.lighthouse.performance = perf;
          a.lighthouse.seo = seo;
          const c1 = composite(a).score;
          a.a11y.violations.serious = serious;
          const c2 = composite(a).score;
          return c1 >= 0 && c1 <= 100 && c2 <= c1;
        },
      ),
    );
  });
});

describe('collect helpers', () => {
  it('detects trackers by URL pattern, once per tracker', () => {
    expect(
      detectTrackers([
        'http://x/stubs/google-analytics.js',
        'http://x/stubs/gtag.js',
        'http://x/stubs/fbevents.js',
        'http://x/app.js',
      ]).map((t) => t.name),
    ).toEqual(['google-analytics', 'facebook-pixel']);
  });
  it('flags generic alt texts', () => {
    expect(isGenericAlt('imagen')).toBe(true);
    expect(isGenericAlt('IMG_0042.jpg')).toBe(true);
    expect(isGenericAlt('Trekkers crossing Salkantay pass at dawn')).toBe(false);
  });
  it('maps Lighthouse resource types', () => {
    expect(mapResourceType('Image')).toBe('image');
    expect(mapResourceType('Fetch')).toBe('other');
    expect(mapResourceType(undefined)).toBe('other');
  });
});
