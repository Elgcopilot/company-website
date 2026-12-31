/**
 * Connects the articles in this repo to the CTO review page.
 *
 *   node tools/content/review.mjs export <slug>
 *       Prints the article as JSON for the review page's database.
 *   node tools/content/review.mjs approve <slug> <review.json>
 *       Applies one approval. Refuses if the article changed after it was
 *       reviewed, or if any fact was not confirmed.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import yaml from 'js-yaml';

const [cmd, slug, reviewFile] = process.argv.slice(2);
const stop = (m) => { console.error(m); process.exit(1); };
if (!/^[a-z0-9-]+$/.test(slug ?? '')) stop('Give the article slug.');
const file = new URL(`../../src/content/insights/${slug}.mdx`, import.meta.url);
const source = readFileSync(file, 'utf8');
const [, front, body] = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? stop('No frontmatter found.');
const d = yaml.load(front);

/** The parts of MDX our articles use, as plain data. Anything else stops the export. */
function blocks(text) {
  const out = [];
  const flow = /<Flow label="([^"]*)" steps=\{\[([\s\S]*?)\]\} \/>/g;
  text = text.replace(/^import .*$/gm, '').replace(flow, (_, label, steps) =>
    `\n\n@@${JSON.stringify([...steps.matchAll(/name: '([^']*)', text: '([^']*)'/g)].map((m) => ({ name: m[1], text: m[2] })))}\n\n`);
  for (const raw of text.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean)) {
    if (raw.startsWith('@@')) out.push({ t: 'flow', items: JSON.parse(raw.slice(2)) });
    else if (/^#{2,3} /.test(raw)) out.push({ t: raw.startsWith('###') ? 'h3' : 'h2', x: raw.replace(/^#+ /, '') });
    else if (raw.startsWith('- ')) out.push({ t: 'ul', items: raw.split(/\n- /).map((x) => x.replace(/^- /, '').replace(/\n\s*/g, ' ')) });
    // Rows are objects: the database does not keep arrays inside arrays.
    else if (raw.startsWith('|')) out.push({ t: 'table', rows: raw.split('\n').filter((r) => !/^\|[\s|:-]+\|$/.test(r)).map((r) => ({ c: r.slice(1, -1).split('|').map((c) => c.trim()) })) });
    else if (/^[<{]|^```/.test(raw)) stop(`The review page can't show this block yet:\n${raw.slice(0, 120)}`);
    else out.push({ t: 'p', x: raw.replace(/\n/g, ' ') });
  }
  return out;
}

const content = { title: d.title, description: d.description, topic: d.topic, answer: d.answer, cases: d.cases, solution: d.solution, blocks: blocks(body), faq: d.faq, sources: d.sources };
const checks = d.checks ?? [];
const hash = createHash('sha256').update(JSON.stringify([content, checks])).digest('hex').slice(0, 16);

if (cmd === 'export') {
  console.log(JSON.stringify({ ...content, checks, hash, status: 'waiting' }));
} else if (cmd === 'approve') {
  const r = JSON.parse(readFileSync(reviewFile, 'utf8'));
  if (r.decision !== 'approved') stop('This review is not an approval.');
  if (r.hash !== hash) stop(`Not published: the article changed after it was reviewed (reviewed ${r.hash}, now ${hash}). Send it for review again.`);
  if (!checks.every((_, i) => r.answers?.[i]?.ok === true)) stop('Not published: not every fact was confirmed.');
  const name = String(r.name ?? '').trim(), role = String(r.role ?? '').trim(), at = new Date(r.at);
  if (!name || !role || Number.isNaN(+at)) stop('Not published: the name, role or date is missing.');
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(at), who = `{ name: ${JSON.stringify(name)}, role: ${JSON.stringify(role)} }`;
  const next = front.replace(/^checks:\n(?:  - .*\n?)*/m, '').replace(/^draft: true$/m, 'draft: false').replace(/^publishedAt: .*$/m, `publishedAt: ${day}`).trimEnd()
    + `\nauthor: ${who}\nreviewedBy: ${who}\napprovedOn: ${day}`;
  writeFileSync(file, `---\n${next}\n---\n${body}`);
  console.log(`Approved by ${name}, ${role}, on ${day}. Build, check, then publish.`);
} else stop('Use export or approve.');
