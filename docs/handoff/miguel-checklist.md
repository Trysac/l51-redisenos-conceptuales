# Miguel's checklist — L51 Antes y después

Everything that only the account owner can do, in order. The code side is finished and validated
locally; each item says what, where, why and how to verify. It mirrors `STATE.md` → _Waiting on
Miguel_ and the `needs-miguel` rows of `odd/tasks/b6-release.md`.

## Keys and accounts

1. **Cloudflare API token and account ID** (the same ones as L55) — _why:_ `make deploy` uploads
   `dist/` to Pages. _Where:_ Cloudflare dashboard → My Profile → API Tokens → Custom: **Account →
   Cloudflare Pages → Edit**; the Account ID is on Workers & Pages. Put both in `.env`
   (`cp .env.example .env`). _Verify:_
   ```bash
   npx -y wrangler@4.161.0 whoami
   ```

## Deploy

2. **First deploy** at `https://redisenos-conceptuales.<PORTFOLIO_DOMAIN>` —
   ```bash
   make deploy
   ```
   _Verify:_ `curl -sI https://redisenos-conceptuales.<PORTFOLIO_DOMAIN>/demos/trekking/antes/`
   shows `x-robots-tag: noindex, nofollow`, and `/es/` loads.
3. **Repository Website field and `links.demo`** in `portfolio.yaml` once the URL is live.
   _Verify:_ `python -I scripts/validate-manifest.py` prints ok.
4. **Production audit (optional)** — re-measure the public URL to compare with the local numbers.
   _Verify:_
   ```bash
   corepack pnpm audit:site https://redisenos-conceptuales.<PORTFOLIO_DOMAIN>/demos/contable/despues/es/ --out audits/prod-contable --pdf
   ```

## Human review (sheet §7 and §13)

5. **Screen-reader pass** — one pass per case with NVDA or TalkBack on the "after" home and the case
   page, slider included. _Verify:_ record the result in the "Manual checks" section of the
   accessibility statement (`/es/accesibilidad/`, source `apps/site/src/pages/[locale]/accesibilidad.astro`).
6. **Texts, visual hierarchy and ADRs** marked `revisable-por-miguel` (0003, 0004, 0005, 0006).
   _Verify:_ change each ADR's status line to `accepted` (or ask for changes).
7. **Business names** "Contadores Valdivia & Asociados", "Senderos Qhapaq Trek" and "Sumaq Coffee
   Export": check Google Maps and Indecopi. _Verify:_ no registered business uses them, or rename
   them in `apps/site/src/content/cases/*.yaml`.
8. **Photos for case 2 (optional)** — the demo uses generated illustrations; real photos would come
   from Pexels/Unsplash or your own trips, credited on `/licencias`.

## Publication

9. **Make the repository public** when you decide (kept private at close, by your instruction).
   Case 3 builds from `Trysac/l55-tienda-estatica-latam`, so a fresh public clone can build it only
   once L55 is public too. _Verify:_
   ```bash
   gh repo edit Trysac/l51-redisenos-conceptuales --visibility public --accept-visibility-change-consequences
   ```
