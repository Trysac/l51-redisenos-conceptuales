/** Showcase dictionaries (ES/EN). Keys must match; tests/unit/site.test.ts checks parity. */
export type Locale = 'es' | 'en';

const es = {
  'site.name': 'Antes y después',
  'site.tagline':
    'Tres rediseños web de negocios ficticios, medidos con la misma auditoría antes y después.',
  'demo.band': 'Negocios ficticios · reconstrucciones para un caso de estudio',
  skip: 'Saltar al contenido',
  'nav.main': 'Navegación principal',
  'nav.cases': 'Casos',
  'nav.method': 'Metodología',
  'nav.lang': 'English',
  'theme.toggle': 'Cambiar tema claro u oscuro',
  'home.lead':
    'No es una lámina de Behance: son dos sitios vivos por caso, los números de la auditoría y el código.',
  'home.cases': 'Los tres casos',
  'home.jump': 'Mayor salto medido',
  'home.score': 'Puntaje compuesto (móvil)',
  'home.see': 'Ver el caso',
  'case.problem': 'El problema',
  'case.decisions': 'Decisiones',
  'case.why': 'Por qué',
  'case.evidence': 'Evidencia',
  'case.notdone': 'Lo que no se hizo',
  'case.compare': 'Antes y después',
  'case.slider': 'Comparar antes y después',
  'case.metrics': 'Métricas medidas',
  'case.metric': 'Métrica',
  'case.before': 'Antes',
  'case.after': 'Después',
  'case.change': 'Mejora',
  'case.device': 'Dispositivo',
  'case.mobile': 'Móvil',
  'case.desktop': 'Escritorio',
  'case.measured': 'Medido el {date} con Lighthouse {lh} y axe-core {axe}.',
  'case.pending': 'Medición pendiente: ejecuta pnpm audit:all.',
  'case.visitBefore': 'Visitar el sitio «antes»',
  'case.visitAfter': 'Visitar el sitio «después»',
  'case.report': 'Informe de auditoría (PDF, 2 páginas)',
  'case.fictional': 'Negocio ficticio en {city}.',
  'case.cta': '¿Quiere ver su web así antes de pagar?',
  'case.ctaLink': 'Pida una demo previa a precio fijo',
  'method.title': 'Metodología',
  'notfound.title': 'Página no encontrada',
  'notfound.back': 'Volver al inicio',
  'footer.repo': 'Código fuente',
  'footer.made': 'Auditoría reproducible con pnpm audit:site. Licencia MIT.',
  'footer.licenses': 'Licencias y créditos',
  'footer.a11y': 'Declaración de accesibilidad',
} as const;

export type Key = keyof typeof es;
const en: Record<Key, string> = {
  'site.name': 'Before and after',
  'site.tagline':
    'Three website redesigns of fictitious businesses, measured with the same audit before and after.',
  'demo.band': 'Fictitious businesses · reconstructions for a case study',
  skip: 'Skip to content',
  'nav.main': 'Main navigation',
  'nav.cases': 'Cases',
  'nav.method': 'Methodology',
  'nav.lang': 'Español',
  'theme.toggle': 'Switch between light and dark theme',
  'home.lead': 'Not a Behance board: two live sites per case, the audit numbers and the code.',
  'home.cases': 'The three cases',
  'home.jump': 'Largest measured jump',
  'home.score': 'Composite score (mobile)',
  'home.see': 'See the case',
  'case.problem': 'The problem',
  'case.decisions': 'Decisions',
  'case.why': 'Why',
  'case.evidence': 'Evidence',
  'case.notdone': 'What we did not do',
  'case.compare': 'Before and after',
  'case.slider': 'Compare before and after',
  'case.metrics': 'Measured metrics',
  'case.metric': 'Metric',
  'case.before': 'Before',
  'case.after': 'After',
  'case.change': 'Improvement',
  'case.device': 'Device',
  'case.mobile': 'Mobile',
  'case.desktop': 'Desktop',
  'case.measured': 'Measured on {date} with Lighthouse {lh} and axe-core {axe}.',
  'case.pending': 'Measurement pending: run pnpm audit:all.',
  'case.visitBefore': 'Visit the "before" site',
  'case.visitAfter': 'Visit the "after" site',
  'case.report': 'Audit report (PDF, 2 pages)',
  'case.fictional': 'Fictitious business in {city}.',
  'case.cta': 'Want to see your website like this before paying?',
  'case.ctaLink': 'Ask for a fixed-price preview',
  'method.title': 'Methodology',
  'notfound.title': 'Page not found',
  'notfound.back': 'Back to home',
  'footer.repo': 'Source code',
  'footer.made': 'Reproducible audit with pnpm audit:site. MIT license.',
  'footer.licenses': 'Licenses and credits',
  'footer.a11y': 'Accessibility statement',
};

export const dictionaries: Record<Locale, Record<Key, string>> = { es, en };

export function t(locale: Locale, key: Key, params: Record<string, string | number> = {}): string {
  return dictionaries[locale][key].replace(/\{(\w+)\}/g, (m, n: string) =>
    n in params ? String(params[n]) : m,
  );
}

export function asLocale(v: string | undefined): Locale {
  return v === 'en' ? 'en' : 'es';
}

export const REPO_URL = 'https://github.com/Trysac/l51-redisenos-conceptuales';
/** mC001 landing (sheet §12); set when the service page is published. */
export const MC001_URL = `${REPO_URL}#want-this-for-your-website`;
