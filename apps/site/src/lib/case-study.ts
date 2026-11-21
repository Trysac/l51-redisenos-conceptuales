/**
 * case-study.v1 (sheet §4). Content files (`apps/site/src/content/cases/*.yaml`) hold only words and
 * references; every metric is computed from the audit JSON files they point to (ADR 0002), so the
 * schema has no place for a hand-typed number.
 */
import { z } from 'zod';

const i18n = z.object({ es: z.string().min(1), en: z.string().min(1) }).strict();
const auditRef = z
  .string()
  .regex(
    /^audits\/[a-z0-9-]+\/(before|after)\/(mobile|desktop)\.json$/,
    'audits/<case>/<before|after>/<device>.json',
  );

export const METRIC_KEYS = [
  'composite',
  'lcp',
  'cls',
  'tbt',
  'weight_kb',
  'requests',
  'a11y_violations',
  'lighthouse_perf',
  'lighthouse_a11y',
  'lighthouse_seo',
] as const;
export type MetricKey = (typeof METRIC_KEYS)[number];

export const caseStudySchema = z
  .object({
    schema: z.literal('case-study.v1'),
    slug: z.enum(['contable', 'trekking', 'cafe']),
    order: z.number().int().min(1),
    business: z
      .object({
        name: z.string().min(1),
        sector: i18n,
        city: z.string().min(1),
        fictional: z.literal(true),
      })
      .strict(),
    summary: i18n,
    problem: z.array(i18n).min(2),
    decisions: z.array(z.object({ title: i18n, why: i18n, evidence: i18n }).strict()).min(3),
    not_done: z.array(i18n).min(1),
    before: z
      .object({
        path: z.string().startsWith('/demos/'),
        audits: z.object({ mobile: auditRef, desktop: auditRef }).strict(),
      })
      .strict(),
    after: z
      .object({
        path: z.string().startsWith('/demos/'),
        audits: z.object({ mobile: auditRef, desktop: auditRef }).strict(),
      })
      .strict(),
    metrics: z.array(z.enum(METRIC_KEYS)).min(4),
    screenshots: z
      .array(
        z
          .object({
            before: z.string(),
            after: z.string(),
            device: z.enum(['mobile', 'desktop']),
            alt: i18n,
          })
          .strict(),
      )
      .min(1),
  })
  .strict();

export type CaseStudy = z.infer<typeof caseStudySchema>;
