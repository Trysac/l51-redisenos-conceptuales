# Antes y después — tres rediseños web medidos

> Tres negocios ficticios de Latinoamérica, cada uno con su sitio «antes» envejecido y su sitio
> «después» accesible y bilingüe, medidos con la misma auditoría reproducible (Lighthouse + axe +
> Playwright). Cada número de las páginas se lee del JSON de la auditoría.

[Read in English](README.md) · [Licencia: MIT](LICENSE) · Demo: pendiente de despliegue

<p><img src="apps/site/src/assets/screens/contable-before-desktop.jpg" alt="Inicio del estudio contable antes del rediseño" width="49%"> <img src="apps/site/src/assets/screens/contable-after-desktop.jpg" alt="Inicio del estudio contable después del rediseño" width="49%"></p>

## Los tres casos (móvil, medido el 2026-11-21)

<!-- figures:es -->

| Caso                           | Puntaje compuesto | LCP                       | Peso transferido           | Reglas axe incumplidas |
| ------------------------------ | ----------------- | ------------------------- | -------------------------- | ---------------------- |
| Estudio contable, Lima         | 67 → 100          | 9,163 → 753 ms (+92 %)    | 1,604.3 → 58.8 KB (+96 %)  | 4 → 0                  |
| Agencia de trekking, Cusco     | 54 → 100          | 78,319 → 1,431 ms (+98 %) | 13,582.7 → 72.1 KB (+99 %) | 2 → 0                  |
| Exportador de café (sobre L55) | 69 → 100          | 9,622 → 754 ms (+92 %)    | 1,677.3 → 93.4 KB (+94 %)  | 1 → 0                  |

<!-- /figures:es -->

## Qué hay dentro

- `pnpm audit:site <url>`: audita cualquier web y genera `audit.v1` y un PDF de 2 páginas.
- Sitios «antes» con 12 defectos sembrados que la auditoría detecta (prueba automática).
- Sitios «después» bilingües con CSP estricta y datos estructurados; el caso 3 usa la plantilla L55 v1.0.0.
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
