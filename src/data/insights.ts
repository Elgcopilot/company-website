import { getCollection } from 'astro:content';

/** Drafts appear on Vercel previews and in dev only, never in the build that goes live. */
export const SHOW_DRAFTS = import.meta.env.DEV || process.env.VERCEL_ENV === 'preview' || process.env.SHOW_DRAFTS === '1';

export const listInsights = async (drafts = SHOW_DRAFTS) =>
  (await getCollection('insights', (a) => drafts || !a.data.draft)).sort((a, b) => +b.data.publishedAt - +a.data.publishedAt);

export const longDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
