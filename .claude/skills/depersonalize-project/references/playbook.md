# Depersonalization playbook (portfolio-hub doc 06 §7)

Goal: from a project tied to a concrete context (employer, client, real data), produce an
**alternative, agnostic, publishable version** that keeps what demonstrates competence.

## 1. Viability decision

Answer with the human, in `PROJECT-INTAKE.md`:

- Are there rights to publish a generic version (contract, NDA, employer IP policy)?
- Which parts are someone else's intellectual property: specific business rules, data, brand,
  proprietary algorithms, integrations under contract?
- What may be told in the abstract only?

Any doubt -> `visibility: private-summary` in `portfolio.yaml` and only the card is published.

## 2. Clean duplicate

Default: new repository **without history**. The history can hold secrets, names, e-mails,
real data and deleted files even when the current tree is clean.

```bash
python3 scripts/clean_copy.py --src ../original --dest ../work/generic --dry-run      # plan
python3 scripts/clean_copy.py --src ../original --dest ../work/generic \
  --exclude 'data/real/*' --exclude 'assets/brand/*'                                   # execute
```

Never `fork`: a fork keeps the full history and the link to the original.

Variant when the history is worth keeping (the human decides):

```bash
git clone --mirror ../original work/original.git
cd work/original.git
git filter-repo --replace-text ../replacements.txt --path data/real --invert-paths \
  --mailmap ../mailmap.txt          # names and e-mails in commit metadata too
```

then review every commit (`git log -p --all`) and run all the scans on the result. Messages and
author identities are rewritten with `--mailmap`/`--message-callback`; old tags and refs are
dropped. It is slower and riskier than the clean duplicate.

## 3. Context inventory

`CONTEXT-INVENTORY.md` (template in `intake-and-inventory.md`) lists, with location and the
planned treatment for each entry:

1. company, product, client and person names (code, comments, docs, commit metadata);
2. domains, URLs, hostnames, IPs, e-mail addresses;
3. credentials and endpoints (keys, tokens, connection strings, internal API base URLs);
4. real data or schemas that reveal the business (table names, columns, sample rows);
5. the organization's own business rules (thresholds, formulas, workflows);
6. specific integrations (vendors, internal systems, tenants);
7. UI texts with brand (titles, slogans, e-mail templates, error messages);
8. copyrighted assets (logos, images, fonts, PDFs, screenshots).

Every term that must disappear goes into `terms.txt` for `scan_terms.py`.

## 4. Extraction to configuration

Everything specific moves out of the code:

| Specific thing | Goes to |
|---|---|
| names, branding, UI copy | `config/brand.yaml` (fictitious values) or i18n files |
| URLs, hosts, tenants | env vars documented in `.env.example` |
| credentials | env vars only; never in files |
| vendor integrations | a port (interface) in `application/`, one adapter per vendor in `adapters/`, plus a fake adapter for the demo |
| business thresholds and formulas | `config/rules.yaml` with documented generic defaults |
| sample data | `fixtures/` produced by the synthetic generator |

Rename the domain to a coherent fictitious one (for example "Acme Logistics"), consistently in
code identifiers, docs, UI and data. Use reserved names for anything that looks addressable:
`*.example` domains (RFC 2606), `555-01xx` phone numbers, `198.51.100.0/24` addresses.

## 5. Synthetic data

A reproducible generator replaces any real data; never anonymize real records by hand.

- `scripts/generate_synthetic.py --seed 42 --rows 500 --out fixtures/` (standard library or the
  project's stack), schema shaped like the real one, distributions plausible but invented.
- The seed and generator version are recorded in the fixture header; `make seed` loads it.
- Dataset license CC BY (doc 00 §5.12); state in `docs/legal.md` that no real data is included.

```python
import random

rng = random.Random(42)
CITIES = ["Port Ellery", "Northgate", "Lowmere"]  # invented


def shipment(i: int) -> dict:
    return {
        "id": f"SHP-{i:05d}",
        "city": rng.choice(CITIES),
        "weight_kg": round(rng.uniform(1, 900), 1),
    }
```

## 6. Scans

On the ORIGINAL (baseline, to know what exists) and on the CLEAN copy (must be clean):

```bash
python3 scripts/secret_scan.py --repo <repo> --out-dir <work>/reports --label original|clean
python3 scripts/scan_terms.py --repo <repo> --terms terms.txt --out <work>/reports/<label>-terms.md
```

- gitleaks (`zricethezav/gitleaks:v8.30.0`, pinned by digest) and trufflehog
  (`trufflesecurity/trufflehog:3.99.2`, pinned by digest) on tree and history; trufflehog runs
  with `--no-verification` so no found key is sent anywhere.
- `scan_terms.py` covers file paths, contents, binary files, every patch of every ref, commit
  messages, author and committer identities and ref names.
- Images and PDFs: open every file in the "manual review" list; check visible text, EXIF
  (camera, GPS, author) and PDF metadata (`Author`, `Producer`); replace or regenerate.

Validate-fix-repeat until the clean copy reports zero findings and zero matches.

## 7. Re-documentation

README (doc 00 §5.2), ADRs including one that explains what was generalized and why, C4
L1-L2, user guide, evals where they apply, `docs/legal.md` (no real data, assets' licenses).

## 8. Manifest and hub

`portfolio.yaml` (schema of portfolio-hub), evidence from CI, and the entry in the hub's
`sources.yaml`.

## 9. Final review

A third party (or the `security-auditor` agent in auditor mode with `terms.txt`) reads the
clean repository before it becomes public. Record who reviewed and when in
`CONTEXT-INVENTORY.md`.
