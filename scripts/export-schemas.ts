/** Writes schemas/*.json from the zod contracts; `--check` fails when they are stale. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { z } from 'zod';
import { auditSchema } from '../packages/audit/schema.ts';

const check = process.argv.includes('--check');
const targets: { file: string; title: string; description: string; schema: z.ZodType }[] = [
  {
    file: 'schemas/audit.v1.json',
    title: 'audit.v1',
    description: 'One audit of one URL on one device (pnpm audit:site). Shared with mC001.',
    schema: auditSchema,
  },
];
try {
  const mod = (await import('../apps/site/src/lib/case-study.ts')) as {
    caseStudySchema?: z.ZodType;
  };
  if (mod.caseStudySchema)
    targets.push({
      file: 'schemas/case-study.v1.json',
      title: 'case-study.v1',
      description:
        'One redesign case (sheet §4); numbers are read from the referenced audit.json files.',
      schema: mod.caseStudySchema,
    });
} catch {
  /* case-study contract not written yet */
}
mkdirSync('schemas', { recursive: true });
let stale = 0;
for (const t of targets) {
  const doc = {
    $id: `https://github.com/Trysac/l51-redisenos-conceptuales/schemas/${t.title}.json`,
    title: t.title,
    description: t.description,
    ...z.toJSONSchema(t.schema, { io: 'input', unrepresentable: 'any', target: 'draft-2020-12' }),
  };
  const text = `${JSON.stringify(doc, null, 2)}\n`;
  if (check) {
    if (!existsSync(t.file) || readFileSync(t.file, 'utf8') !== text) {
      console.error(`${t.file} is stale: run pnpm schemas`);
      stale++;
    }
  } else writeFileSync(t.file, text);
}
console.log(
  `schemas: ${targets.map((t) => t.file).join(', ')} ${check ? (stale ? 'STALE' : 'up to date') : 'written'}`,
);
process.exit(stale ? 1 : 0);
