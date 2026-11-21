# Security notes

- Static output, no server, no secrets; forms only open WhatsApp or `mailto:`.
- Showcase and after sites: Astro-generated meta CSP with SHA-256 hashes (no `unsafe-inline`),
  `_headers` with HSTS and `frame-ancestors 'none'`; JSON-LD serialised with `safeJsonLd()`.
- "Before" sites are intentionally insecure but harmless: no network calls (tracker stubs are local
  files), excluded from the dist gate and from search engines.
- `catalog:import`-style inputs do not exist here; the audit CLI only fetches the URL you pass.
- Case 3 inherits L55's controls (payment allow-list, sanitised WhatsApp message).
