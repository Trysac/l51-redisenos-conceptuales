import type { APIRoute } from 'astro';
import { tours } from '../../../../sites/trekking.ts';

const BASE = '/demos/trekking/despues';
export const GET: APIRoute = ({ site }) => {
  const pages: string[] = [
    '',
    'tours/',
    'galeria/',
    'nosotros/',
    'reservas/',
    ...tours.map((t) => `tours/${t.slug}/`),
  ];
  const urls = pages.flatMap((p) =>
    ['es', 'en'].map(
      (l) => `<url><loc>${new URL(`${BASE}/${l}/${p}`, site).toString()}</loc></url>`,
    ),
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>\n`,
    { headers: { 'content-type': 'application/xml' } },
  );
};
