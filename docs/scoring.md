# Composite score (0–100)

Implemented in [`packages/audit/score.ts`](../packages/audit/score.ts) and covered by
`tests/unit/audit.test.ts`. Change the code and this page together.

| Part                 | Weight | How it is computed                                                                                                                                                                                                             |
| -------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Performance          | 25 %   | Lighthouse performance score (lab, simulated throttling: mobile = Moto G Power on slow 4G; desktop preset)                                                                                                                     |
| Accessibility        | 25 %   | `min(Lighthouse accessibility, 100 − penalty)`; penalty = 25 per critical, 10 per serious, 4 per moderate and 1 per minor axe rule violated, plus 5 per image without `alt` and 2 per generic `alt` ("imagen", "IMG_0042.jpg") |
| Weight               | 15 %   | 60 % transferred bytes (100 at ≤ 500 KB, 0 at ≥ 5,000 KB, linear), 20 % requests (100 at ≤ 30, 0 at ≥ 150), 20 % images with dimensions and modern formats                                                                     |
| SEO                  | 15 %   | 60 % own checks (title, meta description, viewport, `lang`, `hreflang`, valid JSON-LD, `sitemap.xml`, `llms.txt`) + 40 % Lighthouse SEO                                                                                        |
| Privacy and security | 10 %   | 100 − 30 per tracker − 15 per cookie without `Secure` − 15 per `http://` subresource − 10 without a CSP (`script-src` or `default-src`)                                                                                        |
| Best practices       | 10 %   | Lighthouse best practices                                                                                                                                                                                                      |

## What is collected (`audit.v1`, [schema](../schemas/audit.v1.json))

- **Lighthouse** 13 categories and lab vitals (LCP, CLS, TBT, FCP) on the mobile or desktop preset.
- **Requests** from Lighthouse's network log: transferred KB and count by type.
- **axe-core** WCAG 2.0/2.1/2.2 A and AA rules, violations grouped by impact.
- **DOM** checks in Playwright (Pixel 7 emulation for mobile, 1366×900 for desktop): images without
  `width`/`height`, missing or generic `alt`, `http://` subresources, CSP meta, title, description,
  viewport, `lang`, `hreflang`, JSON-LD blocks and their validity.
- **Privacy:** requests matching known tracker patterns (Google Analytics/Tag Manager, Facebook pixel,
  Hotjar, TikTok, DoubleClick, Clarity) and every cookie with its `Secure`, `SameSite`, `HttpOnly`
  and lifetime.
- **Discovery files:** `sitemap.xml` and `llms.txt` are searched in the page's folder and its parent
  (a site published under a sub-path keeps them next to its locale folders).

## Reproducing

```bash
corepack pnpm audit:site https://example.com/ --out audits/example --device both --pdf
```

Results vary slightly between runs (Lighthouse's simulation and machine load); the case pages show
the stored measurement and its date, never a re-typed number.
