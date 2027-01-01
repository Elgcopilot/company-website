/**
 * The product advisor's server side. It runs on the Vercel preview only and
 * keeps nothing: the page sends the whole conversation each time.
 *
 * Settings (environment variables on the preview):
 *   ADVISOR_MODEL      which Claude model answers, spelled the way the service below spells it
 *   ANTHROPIC_API_KEY  optional: talk to Anthropic directly. Without it, requests go
 *                      through Vercel AI Gateway with the deployment's own identity.
 */
import Anthropic from '@anthropic-ai/sdk';
import { answer, brief, catalogue, LIMITS, schema, type Said, type Sent, type Turn } from '../src/data/advisor.js';

const MODEL = process.env.ADVISOR_MODEL ?? '', KEY = process.env.ANTHROPIC_API_KEY;
const SYSTEM = brief + catalogue();
const out = (status: number, body: unknown) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const on = (r: Request) => process.env.VERCEL_ENV === 'preview' && !!MODEL && !!(KEY || r.headers.get('x-vercel-oidc-token'));

class Bad extends Error {}
const text = (v: unknown, max: number) => { if (typeof v !== 'string' || v.length > max) throw new Bad(); return v; };

function file(f: Sent): Anthropic.ContentBlockParam[] {
  const name = text(f.name, 200).replace(/[\r\n<>"]/g, ' ');
  if (f.kind === 'text') return [{ type: 'text', text: `<customer_file name="${name}">\n${text(f.text, LIMITS.fileText + 100)}\n</customer_file>` }];
  const data = text(f.data, LIMITS.total); if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data)) throw new Bad();
  if (f.kind === 'pdf') return [{ type: 'document', title: name, source: { type: 'base64', media_type: 'application/pdf', data } }];
  if (f.kind === 'image') return [{ type: 'text', text: `Customer picture: ${name}` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } }];
  throw new Bad();
}

function conversation(turns: Turn[]): Anthropic.MessageParam[] {
  if (!Array.isArray(turns) || !turns.length || turns.length > LIMITS.turns || turns.at(-1)!.role !== 'user') throw new Bad();
  return turns.map((t, i): Anthropic.MessageParam => {
    if (t.role !== (i % 2 ? 'advisor' : 'user')) throw new Bad();
    if (t.role === 'advisor') return { role: 'assistant', content: JSON.stringify({ reply: text(t.reply, 3000), picks: (t.picks ?? []).slice(0, 3).map((p) => ({ slug: text(p.slug, 60), codes: (p.codes ?? []).slice(0, 6).map((c) => text(c, 12)) })) }) };
    const files = t.files ?? []; if (files.length > LIMITS.files) throw new Bad();
    return { role: 'user', content: [...files.flatMap(file), { type: 'text', text: text(t.text, LIMITS.text).trim() || 'Please read the attached file and find what fits.' }] };
  });
}

export function GET(request: Request) { return out(200, { on: on(request) }); }

export async function POST(request: Request) {
  if (!['same-origin', null].includes(request.headers.get('sec-fetch-site'))) return out(403, { error: 'origin' });
  if (!on(request)) return out(503, { error: 'off' });
  try {
    const messages = conversation((await request.json() as { turns: Turn[] }).turns);
    const client = KEY ? new Anthropic({ apiKey: KEY }) : new Anthropic({ apiKey: request.headers.get('x-vercel-oidc-token')!, baseURL: 'https://ai-gateway.vercel.sh' });
    const m = await client.messages.create({
      model: MODEL, max_tokens: 8000, messages,
      system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
      output_config: { effort: 'low', format: { type: 'json_schema', schema } },
    }, { timeout: 90_000, maxRetries: 1, signal: request.signal });
    if (m.stop_reason === 'refusal') return out(200, { error: 'declined' });
    if (m.stop_reason !== 'end_turn') return out(502, { error: 'failed' });
    const said = JSON.parse(m.content.find((b) => b.type === 'text')?.text ?? '') as Said;
    return out(200, answer(said));
  } catch (e) {
    if (e instanceof Bad) return out(400, { error: 'request' });
    if (e instanceof Anthropic.APIError) {
      console.error('advisor', e.status, e.name);
      // No key, no credit or no permission: nobody can use it until ELG sorts that out.
      if (e.status && [401, 402, 403].includes(e.status)) return out(503, { error: 'off' });
      if (e.status === 413 || e.status === 400) return out(400, { error: 'request' });
      if (e.status === 429 || e.status === 529) return out(429, { error: 'busy' });
    } else console.error('advisor', e instanceof Error ? e.name : 'error');
    return out(502, { error: 'failed' });
  }
}
