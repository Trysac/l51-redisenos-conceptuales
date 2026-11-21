# evidence/

Dated, commit-bound artifacts produced by CI. Every number published about Tienda estática LatAm
(README "Key metrics", `portfolio.yaml` outcomes and commercial proofs, the hub's case study,
the video in phase F7) is read from these files, **never typed by hand**.

| File | Produced by | Kind |
|---|---|---|
| `eval-summary.json` | `.github/workflows/eval.yml` (platform `reusable-eval.yml`, `pfeval`) | `eval` |
| `load-report.json` | `scripts/load-test.sh` in CI | `load` |
| `lighthouse.json` | node stacks with a UI, in CI | `lighthouse` |
| `sbom.cdx.json` | `security.yml` (Syft, CycloneDX) | SBOM, referenced by `mesh.tech: auto` |

Each JSON file validates against `evidence.schema.json` of portfolio-hub (pinned copy in
`portfolio-platform/schema/`): `schemaVersion`, `kind`, `project`, `generatedAt`, `commit`,
optional `workflowRun`, `hardware`, `model`, `dataset`, `metrics[]` and `baseline`.

Rules:

- Files here are written by CI and attached to the GitHub release (`release.yml`);
  `portfolio.yaml` points at them as `releases/latest/evidence/<file>`.
- Do not edit them by hand. Local experiments go to `evidence/local/` (git-ignored).
- Until the first release this directory holds only this README: the README's metrics
  table says "pending evidence".
