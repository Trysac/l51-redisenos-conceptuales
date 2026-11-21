import type { APIRoute } from 'astro';
import { cases } from '../server/cases.ts';

export const GET: APIRoute = ({ site }) =>
  new Response(
    `# Before and after: three measured website redesigns\n\n> Fictitious Latin American businesses. Each case has an aged "before" site, an accessible bilingual "after" site and audit.v1 JSON measured with Lighthouse and axe.\n\n${cases()
      .map(
        (c) =>
          `- [${c.business.name}](${new URL(`/en/casos/${c.slug}/`, site).toString()}): ${c.summary.en}`,
      )
      .join('\n')}\n- [Methodology](${new URL('/en/metodologia/', site).toString()})\n`,
    { headers: { 'content-type': 'text/plain; charset=utf-8' } },
  );
