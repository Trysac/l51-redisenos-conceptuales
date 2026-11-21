import type { APIRoute } from 'astro';

const BASE = '/demos/contable/despues';
export const GET: APIRoute = ({ site }) => {
  const pages: string[] = ['', 'servicios/', 'nosotros/', 'preguntas/', 'contacto/'];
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
