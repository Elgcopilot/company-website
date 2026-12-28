import type { APIRoute } from 'astro';
import { listInsights } from '@/data/insights';
import { url } from '@/data/seo';

// No feed until there is something published in it.
export const getStaticPaths = async () => ((await listInsights(false)).length ? [{ params: { feed: 'feed' } }] : []);

const x = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const GET: APIRoute = async () => {
  const items = (await listInsights(false)).map((a) => {
    const link = url(`/insights/${a.slug}`);
    return `<item><title>${x(a.data.title)}</title><link>${link}</link><guid>${link}</guid><pubDate>${a.data.publishedAt.toUTCString()}</pubDate><description>${x(a.data.description)}</description></item>`;
  });
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>ELG Insights</title><link>${url('/insights')}</link><description>Engineering notes from Embedded Linux Group, Bangkok.</description><language>en</language>${items.join('')}</channel></rss>`, { headers: { 'Content-Type': 'application/xml' } });
};
