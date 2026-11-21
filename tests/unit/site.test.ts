/**
 * Sheet §7: minimum-improvement gate and integrity (every number on a case page equals its
 * audit.json). Integrity reads the built HTML in dist/ when present (pnpm build).
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { parse } from 'yaml';
import type { Audit } from '../../packages/audit/schema.ts';
import {
  METRICS,
  formatValue,
  improvement,
  improvementGate,
} from '../../apps/site/src/lib/metrics.ts';
import { caseStudySchema } from '../../apps/site/src/lib/case-study.ts';
import { clampPosition, nextPosition } from '../../apps/site/src/lib/slider.ts';
import { dictionaries } from '../../apps/site/src/i18n/index.ts';
import { buildMessage } from '../../apps/site/src/lib/message.ts';
import { perfect } from './fixtures.ts';

const SLUGS = ['contable', 'trekking', 'cafe'] as const;
const read = (f: string): Audit | null =>
  existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as Audit) : null;

describe('minimum improvement gate (sheet §7)', () => {
  for (const slug of SLUGS) {
    for (const device of ['mobile', 'desktop'] as const) {
      it(`${slug} ${device}: after beats before (LCP ≥ 50 %, weight ≥ 60 %, axe 0, perf ≥ 95)`, ({
        skip,
      }) => {
        const b = read(`audits/${slug}/before/${device}.json`);
        const a = read(`audits/${slug}/after/${device}.json`);
        if (!b || !a) skip();
        else expect(improvementGate(b, a)).toEqual([]);
      });
    }
  }
  it('passes a real improvement and compares unrounded percentages', () => {
    const b = {
      ...perfect(),
      vitals: { ...perfect().vitals, lcp_ms: 2000 },
      weight: { ...perfect().weight, total_kb: 1000 },
      composite: { score: 40, parts: {} },
    } as Audit;
    const a = (lcp: number, kb: number) =>
      ({
        ...perfect(),
        vitals: { ...perfect().vitals, lcp_ms: lcp },
        weight: { ...perfect().weight, total_kb: kb },
        composite: { score: 100, parts: {} },
      }) as Audit;
    expect(improvementGate(b, a(1000, 400))).toEqual([]);
    // 49.95 % rounds to 50 on the page but must not pass the gate.
    expect(improvementGate(b, a(1001, 400))).toEqual(['LCP must improve by at least 50 %']);
    expect(improvementGate(b, a(1000, 400.5))).toEqual(['weight must drop by at least 60 %']);
  });
  it('fails on axe rules, the common Lighthouse floors and a slow mobile LCP', () => {
    const b = {
      ...perfect(),
      vitals: { ...perfect().vitals, lcp_ms: 9000 },
      weight: { ...perfect().weight, total_kb: 9000 },
      composite: { score: 40, parts: {} },
    } as Audit;
    const a = {
      ...perfect(),
      vitals: { ...perfect().vitals, lcp_ms: 2100 },
      lighthouse: { performance: 95, accessibility: 98, best_practices: 90, seo: 92 },
      a11y: { ...perfect().a11y, rules: [{ id: 'label', impact: 'critical', nodes: 1 }] },
      composite: { score: 90, parts: {} },
    } as Audit;
    expect(improvementGate(b, a)).toEqual([
      'axe violations must be 0',
      'Lighthouse accessibility must be 100',
      'Lighthouse best practices must be at least 95',
      'Lighthouse SEO must be 100',
      'mobile LCP must be under 2 s',
    ]);
    expect(improvementGate(b, { ...a, device: 'desktop' })).not.toContain(
      'mobile LCP must be under 2 s',
    );
  });
  it('fails a regression', () => {
    const b = { ...perfect(), composite: { score: 50, parts: {} } } as Audit;
    const a = {
      ...perfect(),
      composite: { score: 50, parts: {} },
      lighthouse: { ...perfect().lighthouse, performance: 80 },
    } as Audit;
    expect(improvementGate(b, a)).toEqual([
      'LCP must improve by at least 50 %',
      'weight must drop by at least 60 %',
      'Lighthouse performance must be at least 95',
    ]);
  });
});

// The ci "integrity" step runs right after the build with INTEGRITY_REQUIRED=1: there a missing or
// stale dist/ is a failure, not a skip (review C4). A plain `pnpm test` may still skip.
const required = process.env.INTEGRITY_REQUIRED === '1';
function builtPage(file: string, slugs: readonly string[]): string | null {
  const stale =
    existsSync(file) &&
    slugs.some((slug) =>
      ['mobile', 'desktop'].some((d) =>
        ['before', 'after'].some((side) => {
          const f = `audits/${slug}/${side}/${d}.json`;
          return existsSync(f) && statSync(f).mtimeMs > statSync(file).mtimeMs;
        }),
      ),
    );
  if (existsSync(file) && !stale) return readFileSync(file, 'utf8');
  if (required) throw new Error(`${file} is ${stale ? 'older than the audits' : 'missing'}`);
  return null;
}
const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|\s+/g, ' ')
    .trim();

describe('integrity: case pages show exactly the audit numbers (ADR 0002)', () => {
  for (const slug of SLUGS) {
    for (const locale of ['es', 'en'] as const) {
      it(`${locale}/casos/${slug}`, ({ skip }) => {
        const html = builtPage(`dist/${locale}/casos/${slug}/index.html`, [slug]);
        if (html === null) {
          skip();
          return;
        }
        const c = caseStudySchema.parse(
          parse(readFileSync(`apps/site/src/content/cases/${slug}.yaml`, 'utf8')),
        );
        for (const device of ['mobile', 'desktop'] as const) {
          const b = read(c.before.audits[device]);
          const a = read(c.after.audits[device]);
          if (!b || !a) continue;
          const table = html
            .split(`data-testid="metrics-${slug}-${device}"`)[1]
            ?.split('</table>')[0];
          expect(table, `${slug} ${device} table`).toBeDefined();
          for (const k of c.metrics) {
            const bv = METRICS[k].value(b);
            const av = METRICS[k].value(a);
            const row = table?.split('<tr').find((r) => r.includes(`data-metric="${k}"`));
            expect(row, `${slug} ${device} ${k} row`).toBeDefined();
            expect(row).toContain(`data-before="${String(bv)}"`);
            expect(row).toContain(`data-after="${String(av)}"`);
            // Every visible cell: before, after and the change column.
            const cells = (row ?? '')
              .split('<td')
              .slice(1)
              .map((td) => text(`<td${td}`));
            const imp = improvement(k, bv, av);
            expect(cells, `${slug} ${device} ${k} cells`).toEqual([
              formatValue(k, bv, locale),
              formatValue(k, av, locale),
              `${imp >= 0 ? '+' : ''}${String(imp)} %`,
            ]);
          }
        }
      });
    }
  }
  for (const locale of ['es', 'en'] as const) {
    it(`${locale}/ home scores and the largest jump come from the audits`, ({ skip }) => {
      const html = builtPage(`dist/${locale}/index.html`, SLUGS);
      if (html === null) {
        skip();
        return;
      }
      const pairs = SLUGS.map((slug) => {
        const b = read(`audits/${slug}/before/mobile.json`);
        const a = read(`audits/${slug}/after/mobile.json`);
        return { slug, b: b?.composite.score, a: a?.composite.score };
      }).filter(
        (p): p is { slug: (typeof SLUGS)[number]; b: number; a: number } =>
          p.b !== undefined && p.a !== undefined,
      );
      for (const p of pairs) {
        const block = html.split(`data-testid="score-${p.slug}"`)[1]?.split('</p>')[0] ?? '';
        expect(block).toContain(`data-before="${String(p.b)}"`);
        expect(block).toContain(`data-after="${String(p.a)}"`);
        expect(text(`<p ${block}`).replace(/^.*?>/, '')).toContain(
          `${String(p.b)} → ${String(p.a)}`,
        );
      }
      const jump = [...pairs].sort((x, y) => y.a - y.b - (x.a - x.b))[0];
      const badge = html.split('data-testid="largest-jump"')[1]?.split('</p>')[0] ?? '';
      if (jump) expect(text(`<p ${badge}`)).toContain(`${String(jump.b)} → ${String(jump.a)}`);
    });
  }
});

describe('metrics helpers', () => {
  it('improvement respects direction', () => {
    expect(improvement('lcp', 10000, 1000)).toBe(90);
    expect(improvement('lighthouse_perf', 50, 100)).toBe(100);
    expect(improvement('weight_kb', 100, 150)).toBe(-50);
    expect(improvement('a11y_violations', 0, 0)).toBe(0);
    expect(improvement('a11y_violations', 0, 2)).toBe(-100);
    expect(improvement('composite', 0, 10)).toBe(100);
  });
  it('formats values per locale', () => {
    expect(formatValue('lcp', 78306, 'es')).toBe('78.3 s');
    expect(formatValue('lcp', 810, 'en')).toBe('810 ms');
    expect(formatValue('weight_kb', 13579.2, 'en')).toBe('13.3 MB');
    expect(formatValue('weight_kb', 58.8, 'es')).toBe('58.8 KB');
    expect(formatValue('cls', 0.0123, 'en')).toBe('0.012');
    expect(formatValue('composite', 100, 'es')).toBe('100');
    expect(formatValue('requests', 12, 'en')).toBe('12');
  });
});

describe('before-after slider keyboard model', () => {
  it('moves with arrows, pages, Home and End, and clamps', () => {
    expect(nextPosition(50, 'ArrowRight')).toBe(55);
    expect(nextPosition(50, 'ArrowDown')).toBe(45);
    expect(nextPosition(90, 'PageUp')).toBe(100);
    expect(nextPosition(10, 'PageDown')).toBe(0);
    expect(nextPosition(40, 'Home')).toBe(0);
    expect(nextPosition(40, 'End')).toBe(100);
    expect(nextPosition(40, 'Tab')).toBeNull();
    expect(clampPosition(Number.NaN)).toBe(50);
    expect(clampPosition(120.4)).toBe(100);
  });
});

describe('i18n and contact messages', () => {
  it('es and en dictionaries have the same keys', () => {
    expect(Object.keys(dictionaries.en).sort()).toEqual(Object.keys(dictionaries.es).sort());
  });
  it('builds a clean message without empty fields or control characters', () => {
    expect(
      buildMessage('Hola:', [
        ['Nombre', 'Ana\nTorres'],
        ['Empresa', ' '],
        ['Mensaje', 'x'.repeat(500)],
      ]),
    ).toBe(`Hola:\nNombre: Ana Torres\nMensaje: ${'x'.repeat(400)}`);
  });
});
