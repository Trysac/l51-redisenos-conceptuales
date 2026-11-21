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
import { perfect } from './audit.test.ts';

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

describe('integrity: case pages show exactly the audit numbers (ADR 0002)', () => {
  for (const slug of SLUGS) {
    for (const locale of ['es', 'en'] as const) {
      it(`${locale}/casos/${slug}`, ({ skip }) => {
        const file = `dist/${locale}/casos/${slug}/index.html`;
        // dist/ older than the audits means a stale build: the ci "integrity" step re-runs this after the build.
        const stale =
          existsSync(file) &&
          ['mobile', 'desktop'].some((d) =>
            ['before', 'after'].some((side) => {
              const f = `audits/${slug}/${side}/${d}.json`;
              return existsSync(f) && statSync(f).mtimeMs > statSync(file).mtimeMs;
            }),
          );
        if (!existsSync(file) || stale) {
          skip();
          return;
        }
        const html = readFileSync(file, 'utf8');
        const c = caseStudySchema.parse(
          parse(readFileSync(`apps/site/src/content/cases/${slug}.yaml`, 'utf8')),
        );
        for (const device of ['mobile', 'desktop'] as const) {
          const b = read(c.before.audits[device]);
          const a = read(c.after.audits[device]);
          if (!b || !a) continue;
          for (const k of c.metrics) {
            const bv = METRICS[k].value(b);
            const av = METRICS[k].value(a);
            // eslint-disable-next-line security/detect-non-literal-regexp -- built from numbers in our own audit JSON
            const row = new RegExp(
              `<tr[^>]*data-metric="${k}"[^>]*data-before="${String(bv)}"[^>]*data-after="${String(av)}"`,
            );
            expect(row.test(html), `${slug} ${device} ${k}`).toBe(true);
            expect(html).toContain(formatValue(k, av, locale));
          }
        }
      });
    }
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
