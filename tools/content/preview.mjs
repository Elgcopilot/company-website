/**
 * node tools/content/preview.mjs <slug> <output folder>
 *
 * Builds the site as if the article were approved, then copies that one page
 * and the files it uses into <output folder>/preview, ready to publish beside
 * the review page. The page is the real one: same HTML, CSS, images and motion.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { build } from 'esbuild';

const [slug, out] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(slug ?? '') || !out) { console.error('Give the article slug and an output folder.'); process.exit(1); }
const run = (cmd, args, env) => execFileSync(cmd, args, { env: { ...process.env, ...env }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const { hash } = JSON.parse(run('node', ['tools/content/review.mjs', 'export', slug]));
run('npx', ['astro', 'build', '--outDir', '.review-dist'], { REVIEW_PREVIEW: '1', SHOW_DRAFTS: '1' });
const dist = '.review-dist', dir = join(out, 'preview'), SITE = 'https://www.embeddedlinuxgroup.com';
mkdirSync(dir, { recursive: true });
let html = readFileSync(join(dist, 'insights', `${slug}.html`), 'utf8');

// The review page runs in a locked-down frame, where module scripts and font
// files may be refused. So scripts become one plain file and the font goes inline.
const modules = [...html.matchAll(/<script type="module" src="\/(_astro\/[^"]+)"><\/script>/g)].map((m) => m[1]);
const js = await build({
  stdin: { contents: modules.filter((m) => !basename(m).startsWith('page.')).map((m) => `import './${dist}/${m}';`).join('\n'), resolveDir: process.cwd() },
  bundle: true, format: 'iife', minify: true, write: false, logLevel: 'error',
});
writeFileSync(join(dir, `site-${hash}.js`), js.outputFiles[0].text);
html = html.replace(/<script type="module" src="[^"]+"><\/script>/g, '').replace(/<link rel="preload"[^>]*as="font"[^>]*>/g, '').replace(/<link rel="(?:canonical|alternate)"[^>]*>/g, '');

const asset = (path) => { const name = basename(path); copyFileSync(join(dist, path), join(dir, name)); return name; };
html = html.replace(/<link rel="stylesheet" href="\/(_astro\/[^"]+)">/g, (_, path) => {
  const css = readFileSync(join(dist, path), 'utf8').replace(/url\(["']?\/(_astro\/[^)"']+\.woff2)["']?\)/g, (__, f) => `url(data:font/woff2;base64,${readFileSync(join(dist, f)).toString('base64')})`);
  writeFileSync(join(dir, basename(path)), css);
  return `<link rel="stylesheet" href="${basename(path)}">`;
});
html = html.replace(/\/(_astro\/[^\s"',)]+\.(?:webp|jpg|png|svg))/g, (_, path) => asset(path))
  .replace(/(<link rel="(?:icon|apple-touch-icon)"[^>]*?)href="\/([^"?]+)[^"]*"/g, (_, a, path) => `${a}href="${asset(path)}"`)
  .replace(/<a\b([^>]*?)href="(\/[^"]*)"/g, (_, a, path) => (path.startsWith('/insights') ? `<a${a}data-soon` : `<a${a}target="_blank" rel="noopener" href="${SITE}${path}"`));
const left = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '').match(/(?:src|srcset|href)="\/[^"]*"/g);
if (left) { console.error('These still point at the live server:', left); process.exit(1); }

// The reviewer's own name and today's date, as the published page will show them.
const live = `<script src="site-${hash}.js"></script><script>addEventListener('message',e=>{const d=e.data||{};if(e.source!==parent||d.kind!=='byline')return;const n=String(d.name||'Your name').slice(0,80),r=String(d.role||'Your role').slice(0,80);document.querySelector('[data-by]').textContent=n+', '+r;document.querySelector('[data-checked]').textContent=n});document.querySelector('main time').textContent=new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();document.getElementById(a.hash.slice(1))?.scrollIntoView({behavior:'smooth'})}});parent.postMessage({kind:'preview-ready'},'*')</script>`;
html = html.replace('</body>', () => `${live}</body>`);
const name = `${slug}-${hash}.html`;
writeFileSync(join(dir, name), html);
console.log(JSON.stringify({ preview: `preview/${name}`, hash }));
