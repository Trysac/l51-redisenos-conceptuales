# Antes y después — tres rediseños web medidos

> Tres negocios ficticios de Latinoamérica, cada uno con su sitio «antes» envejecido y su sitio
> «después» accesible y bilingüe, medidos con la misma auditoría reproducible (Lighthouse + axe +
> Playwright). Cada número de las páginas se lee del JSON de la auditoría.

[Read in English](README.md) · [Licencia: MIT](LICENSE) · [Demo](https://redisenos-conceptuales.josemiguelgomez.dev)

<p><img src="docs/img/preview.png" alt="Inicio de la vitrina: tres rediseños con resultados medidos y un par antes/después por caso" width="100%"></p>
<p><img src="docs/img/screenshots/case-trekking-desktop-dark.png" alt="Página del caso trekking en tema oscuro con los comparadores antes/después de teléfono y escritorio" width="49%"> <img src="docs/img/screenshots/trekking-after-desktop.png" alt="El sitio de la agencia de trekking después del rediseño" width="49%"></p>
<p><img src="docs/img/screenshots/showcase-mobile-light.png" alt="Inicio de la vitrina en un teléfono, tema claro" width="24%"> <img src="docs/img/screenshots/case-contable-mobile-dark.png" alt="Caso del estudio contable en un teléfono, tema oscuro" width="24%"> <img src="apps/site/src/assets/screens/contable-before-desktop.jpg" alt="Inicio del estudio contable antes del rediseño" width="49%"></p>

## Los tres casos (móvil, medido el 2026-11-21)

<!-- figures:es -->

| Caso                           | Puntaje compuesto | LCP                       | Peso transferido           | Reglas axe incumplidas |
| ------------------------------ | ----------------- | ------------------------- | -------------------------- | ---------------------- |
| Estudio contable, Lima         | 67 → 100          | 9,162 → 754 ms (+92 %)    | 1,604.4 → 58.8 KB (+96 %)  | 4 → 0                  |
| Agencia de trekking, Cusco     | 54 → 100          | 78,314 → 1,430 ms (+98 %) | 13,582.8 → 72.2 KB (+99 %) | 2 → 0                  |
| Exportador de café (sobre L55) | 69 → 100          | 9,619 → 755 ms (+92 %)    | 1,677.4 → 96.2 KB (+94 %)  | 1 → 0                  |

<!-- /figures:es -->

## Qué hay dentro

- `pnpm audit:site <url>`: audita cualquier web y genera `audit.v1` y un PDF de 2 páginas.
- Sitios «antes» con 12 defectos sembrados que la auditoría detecta (prueba automática).
- Sitios «después» bilingües con CSP estricta y datos estructurados; el caso 3 usa la plantilla L55 v1.0.2.
- Páginas de caso con deslizador antes/después accesible y métricas leídas del JSON.

Metodología: [docs/metodologia.md](docs/metodologia.md) · Puntaje: [docs/scoring.md](docs/scoring.md).

## Inicio rápido

```bash
corepack pnpm install
corepack pnpm build
corepack pnpm audit:all
```

## ¿Quiere ver su web así antes de pagar?

El PDF de auditoría es el mismo formato que recibe un prospecto del servicio «Vitrina» (mC001).

## Licencia

MIT. Negocios, personas y cifras de las demos son ficticios.
