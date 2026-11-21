import type { APIRoute } from 'astro';
import { cases } from '../server/cases.ts';

export const GET: APIRoute = ({ site }) => {
  const paths = [
    '',
    'metodologia/',
    'licencias/',
    'accesibilidad/',
    ...cases().map((c) => `casos/${c.slug}/`),
  ];
  const urls = paths.flatMap((p) =>
    ['es', 'en'].map((l) => `<url><loc>${new URL(`/${l}/${p}`, site).toString()}</loc></url>`),
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>\n`,
    { headers: { 'content-type': 'application/xml' } },
  );
};
