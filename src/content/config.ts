import { z, defineCollection } from 'astro:content';

// Every figure carries `verified`. Unverified figures always render with the
// "pending validation" mark: never present them as client-confirmed.
const metric = z.object({
  label: z.string(),
  value: z.string(),
  subtext: z.string().optional(),
  verified: z.boolean().default(false),
});

const person = z.object({ name: z.string(), role: z.string() });

// Articles. The build refuses to publish one that nobody has checked:
// `draft: false` needs an author, a reviewer, an approval date and no open checks.
const insight = z.object({
  title: z.string().max(70),
  description: z.string().min(110).max(160),
  topic: z.enum(['Embedded Linux', 'Telemetry', 'Remote sites', 'Connected products', 'Edge AI', 'Working with ELG']),
  /** The direct answer, shown first. Search and AI tools quote this part. */
  answer: z.string().refine((t) => { const n = t.split(/\s+/).length; return n >= 35 && n <= 90; }, 'answer must be 35 to 90 words'),
  solution: z.string(),
  cases: z.array(z.string()).min(1),
  faq: z.array(z.object({ q: z.string().endsWith('?'), a: z.string() })).min(2),
  sources: z.array(z.object({ label: z.string(), url: z.string().url() })).min(1),
  draft: z.boolean().default(true),
  publishedAt: z.date(),
  updatedAt: z.date().optional(),
  author: person.optional(),
  reviewedBy: person.optional(),
  approvedOn: z.date().optional(),
  /** Facts an engineer still has to confirm. Shown on previews only. */
  checks: z.array(z.string()).default([]),
}).superRefine((a, ctx) => {
  if (a.draft) return;
  const need = (ok: unknown, message: string) => { if (!ok) ctx.addIssue({ code: 'custom', message: `Cannot publish: ${message}` }); };
  need(a.author, 'add the author'); need(a.reviewedBy, 'add the engineer who reviewed it');
  need(a.approvedOn, 'add the approval date'); need(a.checks.length === 0, 'settle every item in checks');
});

export const collections = {
  insights: defineCollection({ type: 'content', schema: insight }),
  'case-studies': defineCollection({
    type: 'content',
    schema: z.object({
      title: z.string(),
      subtitle: z.string(),
      result: z.string(),
      clientPartner: z.string().optional(),
      industry: z.string(),
      projectType: z.string(),
      capabilityModules: z.array(z.string()),
      status: z.enum(['In Production', 'Field Deployed', 'Active Operation', 'Delivered']),
      environmentConstraints: z.array(z.string()),
      deliverables: z.array(z.string()),
      metrics: z.array(metric),
      publishedAt: z.date(),
      // Overview-level layer descriptions only: never per-client internals.
      architectureLayers: z
        .array(z.object({ layerName: z.string(), description: z.string() }))
        .default([]),
    }),
  }),
};
