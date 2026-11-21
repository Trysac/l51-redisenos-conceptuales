/**
 * Collects one audit.v1 for a URL and device (sheet §3): Lighthouse for the four categories, lab
 * Core Web Vitals and the request list; Playwright + axe-core for accessibility, DOM, cookies,
 * trackers and SEO checks. Uses Playwright's Chromium, so nothing is installed globally.
 */
import { chromium, devices, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import * as chromeLauncher from 'chrome-launcher';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { composite } from './score.ts';
import { auditSchema, resourceTypes, type Audit, type AuditWithoutComposite } from './schema.ts';

const require = createRequire(import.meta.url);
const version = (pkg: string): string => {
  try {
    return (
      JSON.parse(readFileSync(require.resolve(`${pkg}/package.json`), 'utf8')) as {
        version: string;
      }
    ).version;
  } catch {
    return 'unknown';
  }
};

/** Request URL patterns that identify analytics/ads trackers (real hosts or local stub file names). */
export const TRACKER_PATTERNS: readonly { name: string; re: RegExp }[] = [
  { name: 'google-analytics', re: /google-analytics|googletagmanager|gtag|\/analytics\.js/i },
  { name: 'facebook-pixel', re: /fbevents|connect\.facebook|facebook-pixel/i },
  { name: 'hotjar', re: /hotjar/i },
  { name: 'tiktok-pixel', re: /tiktok/i },
  { name: 'doubleclick', re: /doubleclick/i },
  { name: 'clarity', re: /clarity\.ms|ms-clarity/i },
];

export function detectTrackers(urls: readonly string[]): { name: string; url: string }[] {
  const out: { name: string; url: string }[] = [];
  for (const url of urls) {
    const hit = TRACKER_PATTERNS.find((t) => t.re.test(url));
    if (hit && !out.some((o) => o.name === hit.name)) out.push({ name: hit.name, url });
  }
  return out;
}

const GENERIC_ALT =
  /^(image|imagen|img|foto|photo|picture|banner|logo|icon|\S+\.(jpe?g|png|gif|webp|avif|svg))$/i;
export function isGenericAlt(alt: string): boolean {
  return GENERIC_ALT.test(alt.trim());
}

export function mapResourceType(t: string | undefined): (typeof resourceTypes)[number] {
  switch ((t ?? '').toLowerCase()) {
    case 'document':
      return 'document';
    case 'script':
      return 'script';
    case 'stylesheet':
      return 'stylesheet';
    case 'image':
      return 'image';
    case 'font':
      return 'font';
    case 'media':
      return 'media';
    default:
      return 'other';
  }
}

interface LhRequest {
  url: string;
  resourceType?: string;
  mimeType?: string;
  transferSize?: number;
  resourceSize?: number;
}

/** Lighthouse runs per audit; the median run by performance score is kept (review A3). */
export const LIGHTHOUSE_RUNS = Number(process.env.AUDIT_RUNS ?? 3);

export function medianIndex(scores: readonly number[]): number {
  const order = scores.map((s, i) => [s, i] as const).sort((a, b) => a[0] - b[0]);
  return order[Math.floor((order.length - 1) / 2)]?.[1] ?? 0;
}

async function runLighthouseOnce(url: string, device: 'mobile' | 'desktop') {
  // Chromium keeps its sandbox on: audited pages may be third-party sites (review S2).
  const chrome = await chromeLauncher.launch({
    chromePath: chromium.executablePath(),
    chromeFlags: ['--headless=new'],
  });
  try {
    const result = await lighthouse(
      url,
      { port: chrome.port, output: 'json', logLevel: 'error' },
      device === 'desktop' ? desktopConfig : undefined,
    );
    if (!result) throw new Error(`Lighthouse returned no result for ${url}`);
    const lhr = result.lhr;
    // A failed load still yields an LHR full of zeros: refuse it (review C3).
    if (lhr.runtimeError) throw new Error(`Lighthouse failed on ${url}: ${lhr.runtimeError.code}`);
    if (lhr.categories.performance?.score == null)
      throw new Error(`Lighthouse could not score performance on ${url}`);
    return lhr;
  } finally {
    chrome.kill();
  }
}

async function runLighthouse(url: string, device: 'mobile' | 'desktop') {
  const runs = [];
  for (let i = 0; i < Math.max(1, LIGHTHOUSE_RUNS); i++)
    runs.push(await runLighthouseOnce(url, device));
  const pick = runs[medianIndex(runs.map((r) => r.categories.performance?.score ?? 0))];
  if (!pick) throw new Error(`no Lighthouse run for ${url}`);
  return { lhr: pick, runs: runs.length };
}

async function domChecks(page: Page, url: string) {
  return page.evaluate((pageUrl) => {
    const q = (s: string) => Array.from(document.querySelectorAll(s));
    const meta = (n: string) =>
      (document.querySelector(`meta[name="${n}"]`)?.getAttribute('content') ?? '').trim();
    const imgs = q('img') as HTMLImageElement[];
    const ld = q('script[type="application/ld+json"]').map((s) => s.textContent);
    let valid = ld.length > 0;
    const types: string[] = [];
    for (const raw of ld) {
      try {
        const parsed = JSON.parse(raw) as unknown;
        const list = Array.isArray(parsed) ? parsed : [parsed];
        for (const item of list as { '@type'?: string | string[] }[]) {
          const t = item['@type'];
          if (typeof t === 'string') types.push(t);
          else if (Array.isArray(t)) types.push(...t);
        }
      } catch {
        valid = false;
      }
    }
    const subresources = q(
      'img[src], script[src], link[rel="stylesheet"][href], iframe[src], source[srcset], form[action], video[src], audio[src]',
    );
    const insecure = subresources.filter((el) => {
      const v =
        el.getAttribute('src') ??
        el.getAttribute('href') ??
        el.getAttribute('srcset') ??
        el.getAttribute('action') ??
        '';
      return v.startsWith('http://');
    }).length;
    const cspMeta = (
      document
        .querySelector('meta[http-equiv="content-security-policy" i]')
        ?.getAttribute('content') ?? ''
    ).toLowerCase();
    return {
      title: document.title.trim().length > 0,
      description: meta('description').length > 0,
      viewport: Boolean(document.querySelector('meta[name="viewport"]')),
      lang: (document.documentElement.getAttribute('lang') ?? '').length > 0,
      hreflang: q('link[rel="alternate"][hreflang]').length,
      json_ld: { blocks: ld.length, valid, types: [...new Set(types)] },
      csp_meta: /script-src|default-src/.test(cspMeta),
      insecure_references: insecure,
      images: {
        count: imgs.length,
        without_dimensions: imgs.filter(
          (i) => !i.getAttribute('width') || !i.getAttribute('height'),
        ).length,
      },
      alt_missing: imgs.filter((i) => !i.hasAttribute('alt')).length,
      alts: imgs
        .map((i) => i.getAttribute('alt'))
        .filter((a): a is string => a !== null && a !== ''),
      origin: new URL(pageUrl).origin,
    };
  }, url);
}

async function exists(url: string): Promise<boolean> {
  try {
    const r = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(10_000) });
    return r.ok && !(r.headers.get('content-type') ?? '').includes('text/html');
  } catch {
    return false;
  }
}

/** sitemap.xml / llms.txt in the page's folder or its parent (documented heuristic in docs/scoring.md). */
async function findNear(pageUrl: string, file: string): Promise<boolean> {
  const u = new URL(pageUrl);
  const dir = u.pathname.endsWith('/') ? u.pathname : u.pathname.replace(/[^/]*$/, '');
  const parent = dir.replace(/[^/]+\/$/, '');
  for (const d of [dir, parent]) if (await exists(`${u.origin}${d}${file}`)) return true;
  return false;
}

export async function collect(url: string, device: 'mobile' | 'desktop'): Promise<Audit> {
  const { lhr, runs } = await runLighthouse(url, device);
  const cat = (k: string) => Math.round((lhr.categories[k]?.score ?? 0) * 100);
  const num = (k: string) => Math.round((lhr.audits[k]?.numericValue ?? 0) * 1000) / 1000;
  const requests = (
    (lhr.audits['network-requests']?.details as { items?: LhRequest[] } | undefined)?.items ?? []
  ).filter((r) => !r.url.startsWith('data:'));

  const byType = Object.fromEntries(
    resourceTypes.map((t) => [t, { kb: 0, requests: 0 }]),
  ) as Record<(typeof resourceTypes)[number], { kb: number; requests: number }>;
  for (const r of requests) {
    const t = byType[mapResourceType(r.resourceType)];
    t.kb += (r.transferSize ?? 0) / 1024;
    t.requests += 1;
  }
  for (const t of Object.values(byType)) t.kb = Math.round(t.kb * 10) / 10;
  const imageReqs = requests.filter((r) => mapResourceType(r.resourceType) === 'image');
  const legacy = imageReqs.filter(
    (r) => /image\/(jpeg|png|gif|bmp)/.test(r.mimeType ?? '') && (r.transferSize ?? 0) > 10 * 1024,
  ).length;

  const browser = await chromium.launch({ chromiumSandbox: true });
  try {
    const context = await browser.newContext(
      device === 'mobile' ? devices['Pixel 7'] : { viewport: { width: 1366, height: 900 } },
    );
    const page = await context.newPage();
    const seen: string[] = [];
    page.on('request', (r) => seen.push(r.url()));
    const response = await page.goto(url, { waitUntil: 'networkidle' });
    if (!response?.ok())
      throw new Error(`audit: ${url} answered ${String(response?.status() ?? 'nothing')}`);
    await page.waitForTimeout(500);
    const dom = await domChecks(page, url);
    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const cookies = (await context.cookies()).map((c) => ({
      name: c.name,
      secure: c.secure,
      same_site: c.sameSite,
      http_only: c.httpOnly,
      days: c.expires > 0 ? Math.round((c.expires * 1000 - Date.now()) / 86_400_000) : -1,
    }));
    const headerCsp = (response.headers()['content-security-policy'] ?? '').toLowerCase();
    const count = (impact: string) => axe.violations.filter((v) => v.impact === impact).length;
    const origin = new URL(url).origin;

    const base: AuditWithoutComposite = {
      schema: 'audit.v1',
      url,
      device,
      measured_at: new Date().toISOString(),
      tool: {
        lighthouse: lhr.lighthouseVersion,
        lighthouse_runs: runs,
        playwright: version('@playwright/test'),
        axe: axe.testEngine.version,
      },
      lighthouse: {
        performance: cat('performance'),
        accessibility: cat('accessibility'),
        best_practices: cat('best-practices'),
        seo: cat('seo'),
      },
      vitals: {
        lcp_ms: Math.round(num('largest-contentful-paint')),
        cls: Math.round(num('cumulative-layout-shift') * 1000) / 1000,
        tbt_ms: Math.round(num('total-blocking-time')),
        fcp_ms: Math.round(num('first-contentful-paint')),
      },
      weight: {
        total_kb: Math.round(requests.reduce((s, r) => s + (r.transferSize ?? 0), 0) / 102.4) / 10,
        requests: requests.length,
        by_type: byType,
      },
      images: {
        count: dom.images.count,
        without_dimensions: dom.images.without_dimensions,
        legacy_format: legacy,
        largest_kb:
          Math.round(Math.max(0, ...imageReqs.map((r) => r.transferSize ?? 0)) / 102.4) / 10,
      },
      a11y: {
        violations: {
          critical: count('critical'),
          serious: count('serious'),
          moderate: count('moderate'),
          minor: count('minor'),
        },
        rules: axe.violations.map((v) => ({
          id: v.id,
          impact: v.impact ?? 'unknown',
          nodes: v.nodes.length,
        })),
        alt_missing: dom.alt_missing,
        alt_generic: dom.alts.filter(isGenericAlt).length,
      },
      privacy: {
        trackers: detectTrackers(seen),
        cookies,
        insecure_cookies: cookies.filter((c) => !c.secure).length,
      },
      seo: {
        title: dom.title,
        description: dom.description,
        viewport: dom.viewport,
        lang: dom.lang,
        hreflang: dom.hreflang,
        json_ld: dom.json_ld,
        sitemap: await findNear(url, 'sitemap.xml'),
        llms_txt: await findNear(url, 'llms.txt'),
      },
      security: {
        csp: dom.csp_meta || /script-src|default-src/.test(headerCsp),
        insecure_references: dom.insecure_references,
        external_hosts: [
          ...new Set(
            seen.map((u) => new URL(u).origin).filter((o) => o !== origin && o.startsWith('http')),
          ),
        ],
      },
    };
    await context.close();
    return auditSchema.parse({ ...base, composite: composite(base) });
  } finally {
    await browser.close();
  }
}
