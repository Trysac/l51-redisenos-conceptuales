/**
 * Builds the aged "before" sites into dist/demos/<case>/antes/ (ADR 0001): copies the committed HTML,
 * jQuery 1.12.4 from node_modules, the local tracker stubs, and generates the deliberately
 * unoptimised images (deterministic noise, so they compress badly like real camera photos).
 */
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const src = join(root, 'apps', 'before');
const out = join(root, 'dist', 'demos');

function noise(
  width: number,
  height: number,
  seed: number,
  tint: [number, number, number],
): Buffer {
  const buf = Buffer.alloc(width * height * 3);
  let s = seed >>> 0;
  for (let i = 0; i < width * height; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const n = s >>> 24;
    const y = Math.floor(i / width) / height;
    buf[i * 3] = Math.min(255, tint[0] * (1 - y) + n * 0.45);
    buf[i * 3 + 1] = Math.min(255, tint[1] * (1 - y * 0.5) + n * 0.45);
    buf[i * 3 + 2] = Math.min(255, tint[2] + n * 0.3);
  }
  return buf;
}

async function img(
  file: string,
  width: number,
  height: number,
  seed: number,
  tint: [number, number, number],
  format: 'jpeg' | 'png' | 'gif',
): Promise<void> {
  if (existsSync(file)) return;
  const raw = sharp(noise(width, height, seed, tint), { raw: { width, height, channels: 3 } });
  if (format === 'jpeg') await raw.jpeg({ quality: 95, mozjpeg: false }).toFile(file);
  else if (format === 'png') await raw.png({ compressionLevel: 0 }).toFile(file);
  else await raw.gif().toFile(file);
}

for (const slug of ['contable', 'trekking', 'cafe']) {
  const dest = join(out, slug, 'antes');
  mkdirSync(join(dest, 'img'), { recursive: true });
  for (const f of readdirSync(join(src, slug))) cpSync(join(src, slug, f), join(dest, f));
  mkdirSync(join(dest, 'vendor'), { recursive: true });
  cpSync(
    join(root, 'node_modules', 'jquery', 'dist', 'jquery.js'),
    join(dest, 'vendor', 'jquery-1.12.4.js'),
  );
  cpSync(join(src, 'stubs'), join(dest, 'stubs'), { recursive: true });
}
const c = (s: string) => join(out, s, 'antes', 'img');
await img(join(c('contable'), 'oficina.jpg'), 1800, 1200, 11, [40, 70, 120], 'jpeg');
await img(join(c('contable'), 'equipo.jpg'), 1800, 1200, 12, [60, 60, 90], 'jpeg');
for (let i = 1; i <= 8; i++)
  await img(
    join(c('trekking'), `galeria-${String(i)}.jpg`),
    1900,
    1260,
    100 + i,
    [150 - i * 8, 120, 90 + i * 10],
    'jpeg',
  );
await img(join(c('cafe'), 'sacos.png'), 900, 600, 21, [120, 80, 40], 'png');
await img(join(c('cafe'), 'catalogo-portada.gif'), 600, 840, 22, [90, 60, 30], 'gif');
console.log('build-before: 3 aged sites → dist/demos/*/antes/');
