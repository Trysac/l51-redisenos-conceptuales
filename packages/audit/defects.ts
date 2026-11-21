/**
 * Predicates for the 12 defects seeded in the "before" sites (apps/before/defects.json, sheet §7).
 * Shared by the unit test and by `pnpm eval`, so the evidence counts real detections.
 */
import type { Audit } from './schema.ts';

const hasRule = (a: Audit, id: string) => a.a11y.rules.some((r) => r.id === id);
export const PREDICATES: Readonly<Record<string, (a: Audit) => boolean>> = {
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

export interface SeededDefect {
  id: string;
  case: string;
  defect: string;
  check: string;
}

/** A defect counts as detected when its predicate holds on the before audit of every device. */
export function detected(d: SeededDefect, before: readonly Audit[]): boolean {
  const p = PREDICATES[d.id];
  return Boolean(p) && before.length > 0 && before.every((a) => p?.(a) === true);
}
