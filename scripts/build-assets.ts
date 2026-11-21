/**
 * Synthetic illustrations for the "after" sites (git-ignored, regenerated in ~1 s, declared on the
 * case pages): Andean landscapes for case 2, an office and portraits for case 1, and the Open Graph
 * image of the showcase. Astro turns them into AVIF/WebP at build time.
 */
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const gen = join(root, 'apps', 'site', 'src', 'assets', 'generated');

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function ridge(r: () => number, y: number, amp: number, w = 1600): string {
  let d = `M0 ${String(y)}`;
  for (let x = 0; x <= w; x += 80) d += ` L${String(x)} ${String(Math.round(y - r() * amp))}`;
  return `${d} L${String(w)} 1000 L0 1000 Z`;
}

function landscape(kind: string, seed: number): string {
  const r = rng(seed);
  const sky: Record<string, [string, string]> = {
    salkantay: ['#f4c7a1', '#7aa6c9'],
    lares: ['#cfe3f2', '#8fb9d8'],
    choquequirao: ['#fde7c4', '#d59a63'],
    vinicunca: ['#d9ecf7', '#9cc5e0'],
    camp: ['#141b3a', '#2b356b'],
    guides: ['#ffe2b8', '#e9a86b'],
  };
  const [top, bottom] = sky[kind] ?? ['#dbe7f2', '#9cbcd8'];
  const stars =
    kind === 'camp'
      ? Array.from(
          { length: 90 },
          () =>
            `<circle cx="${String(Math.round(r() * 1600))}" cy="${String(Math.round(r() * 500))}" r="${(r() * 2 + 0.6).toFixed(1)}" fill="#fff" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`,
        ).join('')
      : '';
  const sun =
    kind === 'camp'
      ? ''
      : `<circle cx="${String(1150 + Math.round(r() * 200))}" cy="230" r="70" fill="#fff6e0" opacity="0.85"/>`;
  const far = `<path d="${ridge(r, 560, 260)}" fill="#8a9bb3" opacity="0.65"/>`;
  const peak =
    kind === 'salkantay'
      ? '<path d="M520 640 L800 250 L1080 640 Z" fill="#6f7f97"/><path d="M700 390 L800 250 L900 390 L860 370 L820 400 L780 365 L740 395 Z" fill="#fbfdff"/>'
      : '';
  const stripes =
    kind === 'vinicunca'
      ? ['#b5523b', '#d98a3d', '#e7c36a', '#8fa66b', '#c86b5a', '#9a5e8c']
          .map(
            (c, i) =>
              `<path d="M300 ${String(760 - i * 40)} Q800 ${String(480 - i * 40)} 1300 ${String(760 - i * 40)} L1300 ${String(800 - i * 40)} Q800 ${String(520 - i * 40)} 300 ${String(800 - i * 40)} Z" fill="${c}"/>`,
          )
          .join('')
      : '';
  const lake =
    kind === 'lares'
      ? '<ellipse cx="800" cy="820" rx="420" ry="70" fill="#5f9ec4" opacity="0.9"/>'
      : '';
  const terraces =
    kind === 'choquequirao'
      ? Array.from(
          { length: 9 },
          (_, i) =>
            `<path d="M${String(480 + i * 20)} ${String(840 - i * 34)} H${String(1120 - i * 20)}" stroke="#7d6a4c" stroke-width="12" fill="none"/>`,
        ).join('')
      : '';
  const tents =
    kind === 'camp'
      ? '<path d="M560 860 L660 740 L760 860 Z" fill="#f2b45a"/><path d="M820 870 L930 740 L1040 870 Z" fill="#e0794f"/><circle cx="700" cy="900" r="10" fill="#ffd27a"/>'
      : '';
  const guide =
    kind === 'guides'
      ? '<circle cx="760" cy="640" r="34" fill="#4a2f22"/><path d="M700 690 L820 690 L850 860 L670 860 Z" fill="#b23a2f"/><path d="M820 700 L960 620" stroke="#4a2f22" stroke-width="16" stroke-linecap="round"/>'
      : '';
  const near = `<path d="${ridge(r, 820, 180)}" fill="${kind === 'camp' ? '#1d2a2a' : '#4f6b4a'}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="1600" height="1000" fill="url(#s)"/>${stars}${sun}${far}${peak}${stripes}${near}${lake}${terraces}${tents}${guide}</svg>`;
}

function office(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000"><rect width="1600" height="1000" fill="#eef2f6"/><rect x="980" y="120" width="460" height="420" fill="#cfe0ee" stroke="#1d3f6e" stroke-width="14"/><line x1="1210" y1="120" x2="1210" y2="540" stroke="#1d3f6e" stroke-width="10"/><rect x="160" y="640" width="1280" height="40" fill="#8a6b4f"/><rect x="200" y="680" width="40" height="260" fill="#6f5640"/><rect x="1360" y="680" width="40" height="260" fill="#6f5640"/><rect x="420" y="460" width="360" height="200" rx="12" fill="#22303f"/><rect x="440" y="480" width="320" height="150" fill="#9fc4e4"/><rect x="560" y="660" width="80" height="20" fill="#22303f"/><rect x="860" y="560" width="200" height="80" fill="#f7f3e8" stroke="#c9bfa6"/><path d="M1180 640 q-30 -120 20 -200 q40 80 10 200 Z" fill="#3f7a52"/><rect x="1160" y="600" width="60" height="40" fill="#b9673b"/></svg>`;
}

function portrait(seed: number): string {
  const r = rng(seed);
  const skin = ['#8d5a3b', '#b07a55', '#6e4630'][Math.floor(r() * 3)] ?? '#8d5a3b';
  const shirt = ['#1d3f6e', '#2f6f6a', '#5b4b8a'][Math.floor(r() * 3)] ?? '#1d3f6e';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="#e3ebf3"/><circle cx="300" cy="250" r="110" fill="${skin}"/><path d="M190 230 q110 -150 220 0 q-20 -110 -110 -110 q-90 0 -110 110 Z" fill="#2a1d16"/><path d="M110 600 q30 -200 190 -200 q160 0 190 200 Z" fill="${shirt}"/></svg>`;
}

function og(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#f8f8fb"/><rect x="0" y="0" width="600" height="630" fill="#d8d6e4"/><text x="300" y="330" font-family="Georgia, serif" font-size="64" text-anchor="middle" fill="#55536b">Antes</text><text x="900" y="330" font-family="Georgia, serif" font-size="64" text-anchor="middle" fill="#3f3cbb">Después</text><rect x="597" y="0" width="6" height="630" fill="#3f3cbb"/><text x="600" y="580" font-family="Arial, sans-serif" font-size="28" text-anchor="middle" fill="#1c1b29">3 rediseños medidos · Lighthouse · axe · Core Web Vitals</text></svg>`;
}

async function png(file: string, svg: string, width: number): Promise<void> {
  if (existsSync(file)) return;
  mkdirSync(dirname(file), { recursive: true });
  await sharp(Buffer.from(svg)).resize({ width }).png().toFile(file);
}

let n = 0;
for (const [i, k] of [
  'salkantay',
  'lares',
  'choquequirao',
  'vinicunca',
  'camp',
  'guides',
].entries()) {
  await png(join(gen, 'trekking', `${k}.png`), landscape(k, 40 + i), 1600);
  n++;
}
await png(join(gen, 'contable', 'office.png'), office(), 1600);
for (const i of [1, 2, 3])
  await png(join(gen, 'contable', `team-${String(i)}.png`), portrait(70 + i), 600);
await png(join(root, 'apps', 'site', 'public', 'og.png'), og(), 1200);
console.log(`build-assets: ${String(n + 5)} images`);
