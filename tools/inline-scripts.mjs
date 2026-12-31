import { readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

/**
 * After the build, puts each page's own small scripts inside the page, so
 * nothing has to be fetched before it works. What a page loads later on
 * purpose (the 3D scenes) stays in separate files.
 */
export default () => ({
  name: 'inline-scripts',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const root = fileURLToPath(dir), made = new Map(), kept = new Set();
      const TAG = /<script type="module" src="(\/_astro\/[^"]+)"><\/script>\s*/g;
      const bundle = async (srcs) => {
        const out = await build({
          stdin: { contents: srcs.map((s) => `import ${JSON.stringify(s)};`).join('\n'), resolveDir: root },
          bundle: true, write: false, format: 'esm', minify: true, target: 'es2022', legalComments: 'none', metafile: true,
          plugins: [{ name: 'site-files', setup(b) {
            b.onResolve({ filter: /.*/ }, ({ path, importer, kind }) => {
              const url = path.startsWith('/') ? path : posix.join(posix.dirname(importer.replace(/^site:/, '')), path);
              if (kind === 'dynamic-import') { kept.add(url); return { path: url, external: true }; }
              return { path: url, namespace: 'site' };
            });
            b.onLoad({ filter: /.*/, namespace: 'site' }, async ({ path }) => ({ contents: await readFile(join(root, path), 'utf8'), loader: 'js' }));
          } }],
        });
        return { code: out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').trim(), files: Object.keys(out.metafile.inputs).filter((f) => f.startsWith('site:')).map((f) => f.slice(5)) };
      };
      const inlined = new Set();
      for (const file of await readdir(root, { recursive: true })) {
        if (!file.endsWith('.html')) continue;
        const html = await readFile(join(root, file), 'utf8'), srcs = [...html.matchAll(TAG)].map((m) => m[1]);
        if (!srcs.length) continue;
        const key = srcs.join(); if (!made.has(key)) made.set(key, bundle(srcs));
        const { code, files } = await made.get(key); files.forEach((f) => inlined.add(f));
        await writeFile(join(root, file), html.replace(TAG, '').replace('</head>', () => `<script type="module">${code}</script></head>`));
      }
      // A page script that a later file also imports would run a second time. Stop rather than ship that.
      const seen = new Set(), walk = async (url) => {
        if (seen.has(url)) return; seen.add(url);
        const code = await readFile(join(root, url), 'utf8');
        for (const m of code.matchAll(/(?:from|import)\s*\(?\s*["'](\.\/[^"']+\.js)["']/g)) await walk(posix.join(posix.dirname(url), m[1]));
      };
      for (const k of kept) await walk(k);
      const twice = [...seen].filter((f) => inlined.has(f) && !/\/shared\./.test(f));
      if (twice.length) throw new Error(`These scripts are inside the pages and also loaded later: ${twice.join(', ')}`);
      // Page scripts no page asks for any more: now inside the pages, or belonging to pages this build leaves out.
      const pages = (await Promise.all((await readdir(root, { recursive: true })).filter((f) => f.endsWith('.html')).map((f) => readFile(join(root, f), 'utf8')))).join('');
      for (const f of await readdir(join(root, '_astro'))) if (/^hoisted\..+\.js$/.test(f) && !seen.has(`/_astro/${f}`) && !pages.includes(f)) await unlink(join(root, '_astro', f));
      logger.info(`${made.size} script sets put inside the pages`);
    },
  },
});
