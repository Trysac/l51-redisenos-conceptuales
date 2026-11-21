# Metodología

1. **Construir** (`corepack pnpm build`): sitio de casos + sitios «después» de los casos 1 y 2 (Astro),
   sitios «antes» (HTML de 2015 con 12 defectos sembrados, ADR 0001) y caso 3 con la plantilla L55 v1.0.0
   (ADR 0004), todo en `dist/`.
2. **Auditar** (`corepack pnpm audit:all`): sirve `dist/` en `127.0.0.1:25102` con gzip (como Cloudflare
   Pages) y corre `packages/audit` sobre la página de inicio de cada sitio, en móvil (Pixel 7, Slow 4G
   simulado) y escritorio. Escribe `audits/<caso>/<before|after>/<device>.json` (`audit.v1`), el PDF de
   2 páginas por caso y las capturas del deslizador.
3. **Publicar números**: las páginas de caso leen esos JSON en el build (ADR 0002). La prueba de
   integridad compara cada cifra del HTML con su JSON.
4. **Verificar**:
   - los 12 defectos sembrados se detectan en el «antes» y no aparecen en el «después»
     (`tests/unit/defects.test.ts`);
   - cada «después» mejora al «antes» con LCP ≥ 50 %, peso ≥ 60 %, 0 violaciones axe y Lighthouse
     rendimiento ≥ 95 (`tests/unit/site.test.ts`, ficha §7; más accesibilidad 100, buenas prácticas ≥ 95, SEO 100 y LCP móvil < 2 s de la ficha común §6).
5. **Reproducir sobre cualquier web**: `corepack pnpm audit:site https://ejemplo.com/ --device both --pdf`.

Pesos del puntaje compuesto: [scoring.md](scoring.md). Las mediciones varían entre corridas (simulación de
Lighthouse y carga de la máquina); cada página muestra la fecha de su medición.
