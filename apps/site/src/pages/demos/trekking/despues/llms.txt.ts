import type { APIRoute } from 'astro';
import { trekking as s, tours } from '../../../../sites/trekking.ts';

export const GET: APIRoute = () =>
  new Response(
    `# ${s.name} (fictitious)\n\n> Trekking agency in Cusco with small groups. English and Spanish.\n\n${tours.map((t) => `- ${t.en.name}: ${String(t.days)} days, max ${String(t.maxAltitude)} m, US$ ${String(t.priceUsd)}`).join('\n')}\n`,
    { headers: { 'content-type': 'text/plain; charset=utf-8' } },
  );
