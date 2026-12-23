import { z, defineCollection } from 'astro:content';

// Every figure carries `verified`. Unverified figures always render with the
// "pending validation" mark: never present them as client-confirmed.
const metric = z.object({
  label: z.string(),
  value: z.string(),
  subtext: z.string().optional(),
  verified: z.boolean().default(false),
});

export const collections = {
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
