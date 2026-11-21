/**
 * UX audit pass (docs/reviews/ux-audit-2026-11-21.md): visits the showcase and every "after" site at
 * 375, 768, 1366 and 1440 px in light and dark, and records axe violations (WCAG 2.2 AA), horizontal
 * overflow and interactive targets under 24 px (AA, WCAG 2.5.8) or 44 px (the audit's target), plus
 * full-page captures of each route at 1366 and 375 px. Needs the showcase served on BASE
 * (`pnpm build && node scripts/serve.ts dist 25101`). The "before" sites are aged on purpose and
 * are not audited here.
 *
 * Usage: node scripts/ux-audit.ts [outDir]   (default reports/ux-audit)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const BASE = process.env.BASE ?? 'http://127.0.0.1:25101';
const out = process.argv[2] ?? 'reports/ux-audit';
mkdirSync(out, { recursive: true });

const ROUTES: Record<string, string> = {
  'showcase-es': '/es/',
  'showcase-en': '/en/',
  'case-contable': '/es/casos/contable/',
  'case-trekking': '/es/casos/trekking/',
  'case-cafe': '/es/casos/cafe/',
  methodology: '/es/metodologia/',
  accessibility: '/es/accesibilidad/',
  'not-found': '/es/nope/',
  'contable-home': '/demos/contable/despues/es/',
  'contable-services': '/demos/contable/despues/es/servicios/',
  'contable-contact': '/demos/contable/despues/es/contacto/',
  'contable-faq': '/demos/contable/despues/es/preguntas/',
  'trekking-home': '/demos/trekking/despues/es/',
  'trekking-tours': '/demos/trekking/despues/es/tours/',
  'trekking-tour': '/demos/trekking/despues/es/tours/salkantay/',
  'trekking-booking': '/demos/trekking/despues/es/reservas/',
  'trekking-gallery': '/demos/trekking/despues/es/galeria/',
  'cafe-home': '/demos/cafe/despues/es/',
  'cafe-product': '/demos/cafe/despues/es/p/LOTE-AMZ-SHB/',
  'cafe-cart': '/demos/cafe/despues/es/cart/',
};
const WIDTHS = [375, 768, 1366, 1440];
const SCHEMES = ['light', 'dark'] as const;

interface Small {
  text: string;
  w: number;
  h: number;
}

async function measure(
  page: Page,
): Promise<{ overflow: number; under24: Small[]; under44: Small[] }> {
  return page.evaluate(() => {
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    const under24: { text: string; w: number; h: number }[] = [];
    const under44: { text: string; w: number; h: number }[] = [];
    const nodes = document.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, summary, [role="button"]',
    );
    for (const el of nodes) {
      const style = getComputedStyle(el);
      // The real hit area: a card's stretched title link covers the card (.card-title a::after,
      // inset 0), and a checkbox or radio inside its <label> is hit through the whole label.
      const card = el.matches('.card .card-title a') ? el.closest('.card') : null;
      const label = el.matches('input[type="checkbox"], input[type="radio"]')
        ? el.closest('label')
        : null;
      const r = (card ?? label ?? el).getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || style.visibility === 'hidden') continue;
      // Links inside running text are exempt from target size (WCAG 2.5.8 inline exception).
      const inline =
        el.tagName === 'A' && style.display === 'inline' && el.closest('p, li, td, dd');
      if (inline) continue;
      const item = {
        text: (el.getAttribute('aria-label') ?? el.textContent).trim().slice(0, 40),
        w: Math.round(r.width),
        h: Math.round(r.height),
      };
      if (r.width < 24 || r.height < 24) under24.push(item);
      else if (r.width < 43.5 || r.height < 43.5) under44.push(item);
    }
    return { overflow, under24, under44 };
  });
}

/** Hub common criteria (06-portfolio-hub DESIGN.md §5): text ≥ 11 px, no forced uppercase labels,
 * scrollable regions reachable by keyboard. Returns a short sample of each offender. */
async function hubCriteria(
  page: Page,
): Promise<{ tiny: string[]; upper: string[]; scrollers: string[] }> {
  return page.evaluate(() => {
    const label = (el: Element): string => {
      const cls = el.classList.item(0);
      return `${el.tagName.toLowerCase()}${cls ? `.${cls}` : ''} "${el.textContent.trim().slice(0, 30)}"`;
    };
    const tiny: string[] = [];
    const upper: string[] = [];
    const scrollers: string[] = [];
    for (const el of document.querySelectorAll('body *')) {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const ownText = [...el.childNodes].some(
        (n) => n.nodeType === 3 && (n.textContent ?? '').trim(),
      );
      if (
        ownText &&
        parseFloat(style.fontSize) < 11 &&
        !el.closest('.visually-hidden, .sr-only, svg')
      )
        tiny.push(label(el));
      if (ownText && style.textTransform === 'uppercase') upper.push(label(el));
      const scrolls =
        (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
        el.scrollWidth > el.clientWidth + 1;
      const scrollsY =
        (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
        el.scrollHeight > el.clientHeight + 1 &&
        el !== document.documentElement &&
        el !== document.body;
      if (
        (scrolls || scrollsY) &&
        (el as HTMLElement).tabIndex < 0 &&
        !el.querySelector('a, button, input, select, textarea, [tabindex]')
      )
        scrollers.push(label(el));
    }
    return { tiny: tiny.slice(0, 5), upper: upper.slice(0, 5), scrollers: scrollers.slice(0, 5) };
  });
}

/** Scroll to the end and back so lazy images are loaded before a full-page capture. */
async function loadLazy(page: Page): Promise<void> {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState('networkidle');
}

const browser = await chromium.launch();
const results: Record<string, unknown>[] = [];
for (const scheme of SCHEMES) {
  for (const width of WIDTHS) {
    const context = await browser.newContext({
      viewport: { width, height: width < 800 ? 812 : 900 },
      colorScheme: scheme,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    for (const [name, path] of Object.entries(ROUTES)) {
      const res = await page.goto(BASE + path, { waitUntil: 'networkidle' });
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const m = await measure(page);
      const hub = await hubCriteria(page);
      results.push({
        route: name,
        path,
        scheme,
        width,
        status: res?.status(),
        axe: axe.violations.map((v) => `${v.id} (${v.impact}, ${v.nodes.length})`),
        overflowPx: m.overflow,
        under24: m.under24,
        under44: m.under44.length,
        under44Sample: m.under44.slice(0, 4),
        hub,
      });
      if (width === 1366 || width === 375) {
        await loadLazy(page);
        await page.screenshot({
          path: join(out, `${name}-${width}-${scheme}.png`),
          fullPage: true,
        });
      }
    }
    await context.close();
  }
}
await browser.close();
writeFileSync(join(out, 'summary.json'), JSON.stringify(results, null, 2) + '\n');
const bad = results.filter(
  (r) =>
    (r.axe as string[]).length || (r.overflowPx as number) > 0 || (r.under24 as Small[]).length,
);
const hubMisses = results.filter((r) => {
  const h = r.hub as { tiny: string[]; upper: string[]; scrollers: string[] };
  return h.tiny.length + h.upper.length + h.scrollers.length > 0;
});
console.log(
  `hub criteria: ${hubMisses.length} route checks with text < 11 px, forced uppercase or unfocusable scrollers`,
);
for (const r of hubMisses.slice(0, 12))
  console.log(r.route, r.width, r.scheme, JSON.stringify(r.hub));
console.log(
  `ux-audit: ${results.length} route checks, ${bad.length} with axe violations, overflow or targets < 24 px`,
);
for (const r of bad) console.log(JSON.stringify(r));
