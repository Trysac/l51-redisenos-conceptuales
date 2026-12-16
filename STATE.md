# Antes y después — state

## Estado: CERRADO EN CÓDIGO (2026-12-16)

## Falta (Miguel)
- [ ] Lectura con screen reader por caso — `odd/tasks/b6-release.md` T6 — solo Miguel
- [ ] Revisar textos, ADR 0003-0006 y nombres de negocio — `odd/tasks/b6-release.md` T7 — decisiones de Miguel
- [ ] Visibilidad: el repo es PÚBLICO en GitHub y `portfolio.yaml` dice `public`; cambiarla es decisión de Miguel (tras L55) — T8
- [ ] Cloudflare: despliegue y dominio del escaparate — `docs/deploy.md`
- [ ] CI Linux — ejecutar `make ci` en Linux — este PC no tiene WSL con Ubuntu
- [ ] trivy — no está instalado en este PC

Last update: 2026-11-22 (v1.0.5: showcase CSP allows Cloudflare Web Analytics, case 3 after still on the L55 CSP; v1.0.4: case pages close with the restored redesign call to action; showcase live at https://redisenos-conceptuales.josemiguelgomez.dev; repository PUBLIC)
Phase: F6 — Released v1.0.0; only owner tasks remain

## Waiting on Miguel

- Screen-reader pass per case (since 2026-11-21; ref odd/tasks/b6-release.md T6)
- Review texts, ADRs 0003-0006 and the business names (since 2026-11-21; ref odd/tasks/b6-release.md T7)
- Confirm and switch the repository to public, after L55 (since 2026-11-21; ref odd/tasks/b6-release.md T8)

## Blocked

none

## Next step

- Owner tasks in docs/handoff/miguel-checklist.md (screen-reader pass, reviews, publication)

## Blocks

| Block | Content | Status | Verify |
|---|---|---|---|
| B0 | Repo, tooling, local validation, devlog, tracking | done | `pnpm run ci` |
| B1 | packages/audit + audit.v1 + scoring + PDF report | done | `pnpm test` |
| B2 | Three "before" sites with 12 seeded defects | done | `pnpm audit:all` |
| B3 | After sites: accounting studio (case 1) and trekking agency (case 2), ES/EN | done | `pnpm e2e` |
| B4 | After site: coffee exporter on the L55 template v1.0.2 (case 3) | done | `pnpm build` |
| B5 | Showcase: index, case pages, before/after slider, methodology | done | `pnpm e2e` |
| B6 | Improvement gates, evidence, docs, reviews, release v1.0.0 | done | `pnpm eval` |
| DP | Docker phase (none needed) | done | `odd/tasks/docker-phase.md` |
