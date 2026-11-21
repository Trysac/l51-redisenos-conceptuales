# Security notes

- Static output, no server, no secrets; the after-site forms only open WhatsApp or `mailto:` with
  the text the visitor typed (no passport or payment data is asked for).
- Showcase and after sites: Astro-generated meta CSP with SHA-256 hashes (no `unsafe-inline`),
  `_headers` with HSTS, `nosniff`, `Referrer-Policy` and `frame-ancestors 'none'`; JSON-LD is
  serialised with `safeJsonLd()` so content cannot close its script element.
- "Before" sites are intentionally outdated but harmless for a visitor:
  - the tracker scripts are local stubs (no request leaves the origin); their cookies are scoped to
    `/demos/cafe/antes/` so they never reach the showcase;
  - the seeded `http://` reference points at a `.invalid` host, which never resolves;
  - their forms are unlabelled on purpose (defect D3) but do not submit anything;
  - they have no CSP of their own (accepted, review S6: no user input is rendered and they share
    nothing sensitive with the showcase); they are excluded from search results with
    `X-Robots-Tag: noindex` and from the dist gate.
- Case 3 is built from L55 at a pinned commit (`scripts/build-cafe.ts` refuses any other) and
  inherits L55's controls (payment allow-list, sanitised WhatsApp message). Its `_headers` and
  `robots.txt` rules are folded into the root files, the only ones Pages and crawlers read.
- The audit CLI only fetches the URL you pass, with Chromium's sandbox on.
