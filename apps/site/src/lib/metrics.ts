/**
 * Metric derivation from audit.v1 (ADR 0002). Pure: the pages, the integrity test and the
 * improvement gate all call these functions on the same JSON.
 */
import type { Audit } from '../../../../packages/audit/schema.ts';
import type { MetricKey } from './case-study.ts';

export interface MetricDef {
  key: MetricKey;
  unit: string;
  /** true when a lower value is better. */
  lowerIsBetter: boolean;
  label: { es: string; en: string };
  value: (a: Audit) => number;
}

export const METRICS: Record<MetricKey, MetricDef> = {
  composite: {
    key: 'composite',
    unit: '/100',
    lowerIsBetter: false,
    label: { es: 'Puntaje compuesto', en: 'Composite score' },
    value: (a) => a.composite.score,
  },
  lcp: {
    key: 'lcp',
    unit: 'ms',
    lowerIsBetter: true,
    label: { es: 'LCP (carga del contenido principal)', en: 'LCP (largest contentful paint)' },
    value: (a) => a.vitals.lcp_ms,
  },
  cls: {
    key: 'cls',
    unit: '',
    lowerIsBetter: true,
    label: { es: 'CLS (estabilidad visual)', en: 'CLS (layout shift)' },
    value: (a) => a.vitals.cls,
  },
  tbt: {
    key: 'tbt',
    unit: 'ms',
    lowerIsBetter: true,
    label: { es: 'TBT (bloqueo del hilo principal)', en: 'TBT (total blocking time)' },
    value: (a) => a.vitals.tbt_ms,
  },
  weight_kb: {
    key: 'weight_kb',
    unit: 'KB',
    lowerIsBetter: true,
    label: { es: 'Peso transferido', en: 'Transferred weight' },
    value: (a) => a.weight.total_kb,
  },
  requests: {
    key: 'requests',
    unit: '',
    lowerIsBetter: true,
    label: { es: 'Peticiones', en: 'Requests' },
    value: (a) => a.weight.requests,
  },
  a11y_violations: {
    key: 'a11y_violations',
    unit: '',
    lowerIsBetter: true,
    label: {
      es: 'Reglas de accesibilidad incumplidas (axe)',
      en: 'Accessibility rules failed (axe)',
    },
    value: (a) => a.a11y.rules.length,
  },
  lighthouse_perf: {
    key: 'lighthouse_perf',
    unit: '/100',
    lowerIsBetter: false,
    label: { es: 'Lighthouse rendimiento', en: 'Lighthouse performance' },
    value: (a) => a.lighthouse.performance,
  },
  lighthouse_a11y: {
    key: 'lighthouse_a11y',
    unit: '/100',
    lowerIsBetter: false,
    label: { es: 'Lighthouse accesibilidad', en: 'Lighthouse accessibility' },
    value: (a) => a.lighthouse.accessibility,
  },
  lighthouse_seo: {
    key: 'lighthouse_seo',
    unit: '/100',
    lowerIsBetter: false,
    label: { es: 'Lighthouse SEO', en: 'Lighthouse SEO' },
    value: (a) => a.lighthouse.seo,
  },
};

/** Relative improvement in % (positive = better), unrounded: the gate compares this (review C7). */
export function improvementExact(key: MetricKey, before: number, after: number): number {
  const def = METRICS[key];
  if (before === 0) return after === 0 ? 0 : def.lowerIsBetter ? -100 : 100;
  const change = ((after - before) / Math.abs(before)) * 100;
  return def.lowerIsBetter ? -change : change;
}

/** Relative improvement in % rounded to an integer, as shown on the pages. */
export function improvement(key: MetricKey, before: number, after: number): number {
  return Math.round(improvementExact(key, before, after));
}

export function formatValue(key: MetricKey, v: number, locale: 'es' | 'en'): string {
  const def = METRICS[key];
  const fmt = new Intl.NumberFormat(locale === 'es' ? 'es-PE' : 'en-US', {
    maximumFractionDigits: key === 'cls' ? 3 : key === 'weight_kb' && v < 100 ? 1 : 0,
  });
  if (key === 'lcp' || key === 'tbt')
    return v >= 1000
      ? `${new Intl.NumberFormat(locale === 'es' ? 'es-PE' : 'en-US', { maximumFractionDigits: 1 }).format(v / 1000)} s`
      : `${fmt.format(v)} ms`;
  if (key === 'weight_kb')
    return v >= 1024
      ? `${new Intl.NumberFormat(locale === 'es' ? 'es-PE' : 'en-US', { maximumFractionDigits: 1 }).format(v / 1024)} MB`
      : `${fmt.format(v)} KB`;
  return `${fmt.format(v)}${def.unit === '/100' ? '' : def.unit ? ` ${def.unit}` : ''}`;
}

/**
 * Minimum-improvement gate for an after site. Returns the failed conditions.
 * Sheet §7: LCP ≥ 50 % better, weight ≥ 60 % lighter, 0 axe rules, Lighthouse performance ≥ 95.
 * Common sheet §6 (review A3): accessibility 100, best practices ≥ 95, SEO 100, mobile LCP < 2 s.
 */
export function improvementGate(before: Audit, after: Audit): string[] {
  const failed: string[] = [];
  if (improvementExact('lcp', before.vitals.lcp_ms, after.vitals.lcp_ms) < 50)
    failed.push('LCP must improve by at least 50 %');
  if (improvementExact('weight_kb', before.weight.total_kb, after.weight.total_kb) < 60)
    failed.push('weight must drop by at least 60 %');
  if (after.a11y.rules.length > 0) failed.push('axe violations must be 0');
  const lh = after.lighthouse;
  if (lh.performance < 95) failed.push('Lighthouse performance must be at least 95');
  if (lh.accessibility < 100) failed.push('Lighthouse accessibility must be 100');
  if (lh.best_practices < 95) failed.push('Lighthouse best practices must be at least 95');
  if (lh.seo < 100) failed.push('Lighthouse SEO must be 100');
  if (after.device === 'mobile' && after.vitals.lcp_ms >= 2000)
    failed.push('mobile LCP must be under 2 s');
  return failed;
}
