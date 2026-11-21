/** Shared test fixture: an audit that scores 100 everywhere. */
import type { AuditWithoutComposite } from '../../packages/audit/schema.ts';

export const perfect = (): AuditWithoutComposite => ({
  schema: 'audit.v1',
  url: 'http://127.0.0.1:25102/x/',
  device: 'mobile',
  measured_at: '2026-11-21T06:00:00.000Z',
  tool: { lighthouse: '13.6.0', playwright: '1.65.1', axe: '4.11.0' },
  lighthouse: { performance: 100, accessibility: 100, best_practices: 100, seo: 100 },
  vitals: { lcp_ms: 900, cls: 0, tbt_ms: 0, fcp_ms: 700 },
  weight: {
    total_kb: 120,
    requests: 10,
    by_type: {
      document: { kb: 6, requests: 1 },
      script: { kb: 10, requests: 2 },
      stylesheet: { kb: 4, requests: 1 },
      image: { kb: 60, requests: 4 },
      font: { kb: 40, requests: 2 },
      media: { kb: 0, requests: 0 },
      other: { kb: 0, requests: 0 },
    },
  },
  images: { count: 4, without_dimensions: 0, legacy_format: 0, largest_kb: 20 },
  a11y: {
    violations: { critical: 0, serious: 0, moderate: 0, minor: 0 },
    rules: [],
    alt_missing: 0,
    alt_generic: 0,
  },
  privacy: { trackers: [], cookies: [], insecure_cookies: 0 },
  seo: {
    title: true,
    description: true,
    viewport: true,
    lang: true,
    hreflang: 2,
    json_ld: { blocks: 1, valid: true, types: ['Organization'] },
    sitemap: true,
    llms_txt: true,
  },
  security: { csp: true, insecure_references: 0, external_hosts: [] },
});
