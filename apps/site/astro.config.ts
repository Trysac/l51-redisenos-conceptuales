import { defineConfig } from 'astro/config';
import { createHash } from 'node:crypto';
import { THEME_INIT } from './src/scripts/theme-init.ts';

const themeHash = `sha256-${createHash('sha256').update(THEME_INIT).digest('base64')}` as const;
const site = process.env.SITE_URL ?? 'https://redisenos-conceptuales.example.com';

// One app for the showcase and the after sites of cases 1 and 2 (ADR 0003); output merged into
// dist/ by scripts/build-all.ts together with the before sites and case 3 (L55).
export default defineConfig({
  site,
  output: 'static',
  outDir: '../../dist',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'never', format: 'directory', assets: '_assets' },
  security: {
    csp: {
      algorithm: 'SHA-256',
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        // Cloudflare Web Analytics (cookieless): Pages injects its beacon, which reports here.
        "connect-src 'self' https://cloudflareinsights.com",
        "font-src 'self'",
        "base-uri 'self'",
        "form-action 'self'",
        "object-src 'none'",
      ],
      scriptDirective: {
        resources: ["'self'", 'https://static.cloudflareinsights.com'],
        hashes: [themeHash],
      },
    },
  },
  vite: { build: { assetsInlineLimit: 0 } },
  markdown: { syntaxHighlight: false },
  devToolbar: { enabled: false },
  server: { host: '127.0.0.1', port: 25100 },
});
