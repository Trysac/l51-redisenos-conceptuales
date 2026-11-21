import type { APIRoute } from 'astro';
import { contable as s } from '../../../../sites/contable.ts';

export const GET: APIRoute = () =>
  new Response(
    `# ${s.name} (fictitious)\n\n> Accounting firm in Lima: bookkeeping, tax returns, payroll and company formation. Spanish and English.\n\n${s.services.map((x) => `- ${x.en[0]}: from ${x.price}`).join('\n')}\n`,
    { headers: { 'content-type': 'text/plain; charset=utf-8' } },
  );
