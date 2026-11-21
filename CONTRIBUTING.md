# Contributing

1. Branch from `main` with a short-lived `feat/`, `fix/` or `docs/` branch.
2. `make install`, then keep `make lint` and `make test` green; run `make eval` when
   behavior that the evals cover changes.
3. Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, ...); the commit-msg hook checks it.
4. Open a pull request; fill in the security, spend and evaluation checklists of the template.
5. Record meaningful decisions as ADRs in `docs/adr/` (copy `docs/adr/template.md`).

## Validating `portfolio.yaml`

The manifest schema is owned by portfolio-hub; this repository does not copy it. Validate
with the hub's validator:

```bash
make validate-manifest                      # uses ../portfolio-hub (HUB_DIR=... to override)
# equivalent: pnpm --dir ../portfolio-hub/schema validate "$PWD/portfolio.yaml"
```

CI validates it with the same validator.
