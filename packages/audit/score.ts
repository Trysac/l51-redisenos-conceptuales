/**
 * Composite score 0–100 (sheet §3). Weights and curves are published in docs/scoring.md and
 * covered by tests; change both together.
 */
import type { AuditWithoutComposite } from './schema.ts';

export const WEIGHTS = {
  performance: 0.25,
  accessibility: 0.25,
  weight: 0.15,
  seo: 0.15,
  privacy: 0.1,
  best_practices: 0.1,
} as const;

/** Linear from 100 at `good` down to 0 at `bad` (clamped). */
export function linear(value: number, good: number, bad: number): number {
  if (value <= good) return 100;
  if (value >= bad) return 0;
  return Math.round((100 * (bad - value)) / (bad - good));
}

export function accessibilityPart(a: AuditWithoutComposite['a11y'], lighthouse: number): number {
  const v = a.violations;
  const penalty =
    v.critical * 25 +
    v.serious * 10 +
    v.moderate * 4 +
    v.minor * 1 +
    a.alt_missing * 5 +
    a.alt_generic * 2;
  return Math.round(Math.max(0, Math.min(lighthouse, 100 - penalty)));
}

export function weightPart(
  w: AuditWithoutComposite['weight'],
  img: AuditWithoutComposite['images'],
): number {
  const kb = linear(w.total_kb, 500, 5000);
  const reqs = linear(w.requests, 30, 150);
  // Legacy formats are counted per request and can exceed the <img> count: clamp (review C2).
  const bad = Math.min(img.count, img.without_dimensions) + Math.min(img.count, img.legacy_format);
  const images = img.count ? Math.round(100 * (1 - bad / (2 * img.count))) : 100;
  return Math.round(kb * 0.6 + reqs * 0.2 + images * 0.2);
}

export function seoPart(s: AuditWithoutComposite['seo'], lighthouse: number): number {
  const checks = [
    s.title,
    s.description,
    s.viewport,
    s.lang,
    s.hreflang > 0,
    s.json_ld.blocks > 0 && s.json_ld.valid,
    s.sitemap,
    s.llms_txt,
  ];
  const own = (100 * checks.filter(Boolean).length) / checks.length;
  return Math.round(own * 0.6 + lighthouse * 0.4);
}

export function privacyPart(
  p: AuditWithoutComposite['privacy'],
  sec: AuditWithoutComposite['security'],
): number {
  const penalty =
    p.trackers.length * 30 +
    p.insecure_cookies * 15 +
    sec.insecure_references * 15 +
    (sec.csp ? 0 : 10);
  return Math.max(0, 100 - penalty);
}

export function composite(a: AuditWithoutComposite): {
  score: number;
  parts: Record<string, number>;
} {
  const parts = {
    performance: a.lighthouse.performance,
    accessibility: accessibilityPart(a.a11y, a.lighthouse.accessibility),
    weight: weightPart(a.weight, a.images),
    seo: seoPart(a.seo, a.lighthouse.seo),
    privacy: privacyPart(a.privacy, a.security),
    best_practices: a.lighthouse.best_practices,
  };
  const score = Math.round(
    (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).reduce(
      (sum, k) => sum + parts[k] * WEIGHTS[k],
      0,
    ),
  );
  return { score, parts };
}
