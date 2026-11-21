/**
 * Portfolio captures (UX audit 2026-11-21): the Hub preview (`media.cover` in portfolio.yaml,
 * docs/img/preview.png, 1440 × 900) and the gallery that opens the README (desktop dark, mobile
 * light and dark, and one "after" site). Needs the showcase served on BASE
 * (`pnpm build && node scripts/serve.ts dist 25101`).
 *
 * Usage: node scripts/screenshots.ts
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const BASE = process.env.BASE ?? 'http://127.0.0.1:25101';
mkdirSync('docs/img/screenshots', { recursive: true });

interface Shot {
  out: string;
  path: string;
  scheme: 'light' | 'dark';
  width: number;
  height: number;
}

const SHOTS: Shot[] = [
  { out: 'docs/img/preview.png', path: '/es/', scheme: 'light', width: 1440, height: 900 },
  {
    out: 'docs/img/screenshots/case-trekking-desktop-dark.png',
    path: '/es/casos/trekking/',
    scheme: 'dark',
    width: 1366,
    height: 854,
  },
  {
    out: 'docs/img/screenshots/showcase-mobile-light.png',
    path: '/es/',
    scheme: 'light',
    width: 390,
    height: 844,
  },
  {
    out: 'docs/img/screenshots/case-contable-mobile-dark.png',
    path: '/es/casos/contable/',
    scheme: 'dark',
    width: 390,
    height: 844,
  },
  {
    out: 'docs/img/screenshots/trekking-after-desktop.png',
    path: '/demos/trekking/despues/es/',
    scheme: 'light',
    width: 1366,
    height: 854,
  },
];

const browser = await chromium.launch();
for (const shot of SHOTS) {
  const context = await browser.newContext({
    viewport: { width: shot.width, height: shot.height },
    deviceScaleFactor: shot.width < 800 ? 2 : 1,
    colorScheme: shot.scheme,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await page.goto(BASE + shot.path, { waitUntil: 'networkidle' });
  // Load lazy images below the fold, wait until every image has decoded, then capture the top.
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 50));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState('networkidle');
  await page.evaluate(() =>
    Promise.all([...document.images].map((img) => img.decode().catch(() => undefined))),
  );
  await page.waitForTimeout(200);
  await sharp(await page.screenshot())
    .png({ compressionLevel: 9 })
    .toFile(shot.out);
  await context.close();
}
await browser.close();
console.log(`screenshots: Hub preview and ${String(SHOTS.length - 1)} gallery captures written`);
