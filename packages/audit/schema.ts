/**
 * audit.v1 — output of `pnpm audit:site` (sheet §3, §5). Exported to schemas/audit.v1.json; the
 * same contract mC001's private auditor consumes (it imports the schema, not this code).
 */
import { z } from 'zod';

const nonneg = z.number().nonnegative();
const score = z.number().min(0).max(100);

export const resourceTypes = [
  'document',
  'script',
  'stylesheet',
  'image',
  'font',
  'media',
  'other',
] as const;

export const auditSchema = z
  .object({
    schema: z.literal('audit.v1'),
    url: z.url(),
    device: z.enum(['mobile', 'desktop']),
    measured_at: z.string().min(10),
    tool: z
      .object({
        lighthouse: z.string(),
        lighthouse_runs: z.number().int().positive().optional(),
        playwright: z.string(),
        axe: z.string(),
      })
      .strict(),
    lighthouse: z
      .object({ performance: score, accessibility: score, best_practices: score, seo: score })
      .strict(),
    vitals: z.object({ lcp_ms: nonneg, cls: nonneg, tbt_ms: nonneg, fcp_ms: nonneg }).strict(),
    weight: z
      .object({
        total_kb: nonneg,
        requests: z.number().int().nonnegative(),
        by_type: z.record(
          z.enum(resourceTypes),
          z.object({ kb: nonneg, requests: z.number().int().nonnegative() }).strict(),
        ),
      })
      .strict(),
    images: z
      .object({
        count: z.number().int().nonnegative(),
        without_dimensions: z.number().int().nonnegative(),
        legacy_format: z.number().int().nonnegative(),
        largest_kb: nonneg,
      })
      .strict(),
    a11y: z
      .object({
        violations: z
          .object({
            critical: z.number().int(),
            serious: z.number().int(),
            moderate: z.number().int(),
            minor: z.number().int(),
          })
          .strict(),
        rules: z.array(
          z.object({ id: z.string(), impact: z.string(), nodes: z.number().int() }).strict(),
        ),
        alt_missing: z.number().int().nonnegative(),
        alt_generic: z.number().int().nonnegative(),
      })
      .strict(),
    privacy: z
      .object({
        trackers: z.array(z.object({ name: z.string(), url: z.string() }).strict()),
        cookies: z.array(
          z
            .object({
              name: z.string(),
              secure: z.boolean(),
              same_site: z.string(),
              http_only: z.boolean(),
              days: z.number(),
            })
            .strict(),
        ),
        insecure_cookies: z.number().int().nonnegative(),
      })
      .strict(),
    seo: z
      .object({
        title: z.boolean(),
        description: z.boolean(),
        viewport: z.boolean(),
        lang: z.boolean(),
        hreflang: z.number().int().nonnegative(),
        json_ld: z
          .object({
            blocks: z.number().int().nonnegative(),
            valid: z.boolean(),
            types: z.array(z.string()),
          })
          .strict(),
        sitemap: z.boolean(),
        llms_txt: z.boolean(),
      })
      .strict(),
    security: z
      .object({
        csp: z.boolean(),
        insecure_references: z.number().int().nonnegative(),
        external_hosts: z.array(z.string()),
      })
      .strict(),
    composite: z.object({ score, parts: z.record(z.string(), score) }).strict(),
  })
  .strict();

export type Audit = z.infer<typeof auditSchema>;
export type AuditWithoutComposite = Omit<Audit, 'composite'>;
