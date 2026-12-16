/**
 * Case 3 "after" (ADR 0004): builds the published L55 template at tag v1.0.0 with the exporter's
 * content, into dist/demos/cafe/despues/. The template is shallow-cloned once into .cache/l55 and
 * reused; only apps/after-cafe/ (content + images) belongs to this repository.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const L55_TAG = 'v1.0.2';
/** Tags can move; the build refuses any other commit (review S1). */
const L55_COMMIT = 'fbdfc8babbeb731ffff990f3dd0d2c85839c7bfd';
const L55_REPO = 'https://github.com/Trysac/l55-tienda-estatica-latam.git';
const PNPM = process.env.PNPM ?? 'corepack pnpm';
const root = process.cwd();
const clone = join(root, '.cache', 'l55');
const out = join(root, 'dist', 'demos', 'cafe', 'despues');
const images = join(root, 'apps', 'after-cafe', 'images');

function run(cmd: string, cwd: string, env: Record<string, string> = {}): void {
  const r = spawnSync(cmd, {
    cwd,
    shell: true,
    stdio: 'inherit',
    env: { ...process.env, COREPACK_ENABLE_DOWNLOAD_PROMPT: '0', ...env },
  });
  if (r.status !== 0) throw new Error(`build-cafe: "${cmd}" failed in ${cwd}`);
}

function sacks(label: string, color: string): string {
  const bags = Array.from({ length: 6 }, (_, i) => {
    const x = 220 + (i % 3) * 400;
    const y = 360 + Math.floor(i / 3) * 260;
    return `<rect x="${String(x)}" y="${String(y)}" width="340" height="240" rx="40" fill="#c8a978" stroke="#8b6b3f" stroke-width="8"/><text x="${String(x + 170)}" y="${String(y + 135)}" font-family="Georgia, serif" font-size="40" text-anchor="middle" fill="${color}">${label}</text>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000"><rect width="1600" height="1000" fill="#efe6d8"/><rect y="860" width="1600" height="140" fill="#b9a587"/>${bags}</svg>`;
}

async function exporterImages(): Promise<void> {
  const set: [string, string, string][] = [
    ['lot-amazonas', 'AMAZONAS', '#5a2d0c'],
    ['lot-cajamarca', 'CAJAMARCA', '#7a1f1f'],
    ['lot-junin', 'JUNÍN · ORG', '#1f4d2b'],
    ['samples', 'MUESTRAS', '#2d3a5a'],
  ];
  mkdirSync(join(images, 'sumaq'), { recursive: true });
  for (const [name, label, color] of set) {
    const file = join(images, 'sumaq', `${name}.png`);
    if (!existsSync(file))
      await sharp(Buffer.from(sacks(label, color)))
        .png()
        .toFile(file);
  }
}

await exporterImages();
if (!existsSync(join(clone, 'package.json'))) {
  rmSync(clone, { recursive: true, force: true });
  mkdirSync(join(root, '.cache'), { recursive: true });
  run(`git clone --quiet --depth 1 --branch ${L55_TAG} ${L55_REPO} "${clone}"`, root);
}
const head = (): string =>
  execFileSync('git', ['-C', clone, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (head() !== L55_COMMIT) {
  // A stale or tampered cache is rebuilt from scratch, then checked again.
  rmSync(clone, { recursive: true, force: true });
  run(`git clone --quiet --depth 1 --branch ${L55_TAG} ${L55_REPO} "${clone}"`, root);
  if (head() !== L55_COMMIT)
    throw new Error(`build-cafe: L55 ${L55_TAG} is ${head()}, expected ${L55_COMMIT}`);
}
if (!existsSync(join(clone, 'node_modules'))) run(`${PNPM} install --frozen-lockfile`, clone);

// The template resolves merchant photos from src/assets/catalog/ (L55 ADR, review A-F1).
cpSync(images, join(clone, 'src', 'assets', 'catalog'), { recursive: true });
mkdirSync(join(clone, 'public', 'generated', 'sumaq'), { recursive: true });
const og = join(clone, 'public', 'generated', 'sumaq', 'og.png');
if (!existsSync(og))
  await sharp(Buffer.from(sacks('SUMAQ', '#5a2d0c')))
    .resize({ width: 1200, height: 630, fit: 'cover' })
    .png()
    .toFile(og);

rmSync(out, { recursive: true, force: true });
const site = process.env.SITE_URL ?? 'https://redisenos-conceptuales.example.com';
run(`${PNPM} exec astro build --outDir "${out}"`, clone, {
  STORE_CONTENT_DIR: resolve(root, 'apps', 'after-cafe', 'content'),
  STORE_DEMO: 'sumaq',
  STORE_BASE: '/demos/cafe/despues/',
  SITE_URL: site,
});
writeFileSync(
  join(out, 'TEMPLATE.txt'),
  `Built with Trysac/l55-tienda-estatica-latam ${L55_TAG} (ADR 0004).\n`,
);
console.log(
  `build-cafe: L55 ${L55_TAG} → dist/demos/cafe/despues/ (${String(readdirSync(out).length)} entries)`,
);
