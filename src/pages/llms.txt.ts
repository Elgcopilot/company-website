import base from '@/data/llms.txt?raw';
import { listInsights } from '@/data/insights';
import { url } from '@/data/seo';

// The company facts live in src/data/llms.txt; published articles add themselves.
export async function GET() {
  const list = (await listInsights(false)).map((a) => `- [${a.data.title}](${url(`/insights/${a.slug}`)}): ${a.data.description}`);
  return new Response(list.length ? `${base.trimEnd()}\n\n## Insights\n\n${list.join('\n')}\n` : base);
}
