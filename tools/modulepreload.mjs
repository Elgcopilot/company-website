import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * After the build, tells each page about every script its own scripts import, so
 * the browser fetches them together instead of finding them one after another.
 * Scripts loaded later on purpose (the 3D scenes) are not listed.
 */
export default () => ({
  name: 'modulepreload',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const root = fileURLToPath(dir), seen = new Map();
      const imports = async (path) => {
        if (!seen.has(path)) {
          const code = await readFile(join(root, path), 'utf8').catch(() => '');
          const direct = [...code.matchAll(/(?:^|[;}\s])(?:import|export)\s*(?:[\w$*{][^;"'()]*?from\s*)?["'](\.{1,2}\/[^"']+\.js)["']/g)].map((m) => posix.join(posix.dirname(path), m[1]));
          seen.set(path, direct);
          await Promise.all(direct.map(imports));
        }
        return seen.get(path);
      };
      const all = async (path, into) => { for (const p of await imports(path)) if (!into.has(p)) { into.add(p); await all(p, into); } return into; };
      for (const file of await readdir(root, { recursive: true })) {
        if (!file.endsWith('.html')) continue;
        const html = await readFile(join(root, file), 'utf8');
        const own = [...html.matchAll(/<script type="module" src="([^"]+)"/g)].map((m) => m[1]);
        const need = new Set(); for (const s of own) await all(s, need); own.forEach((s) => need.delete(s));
        if (need.size) await writeFile(join(root, file), html.replace('</head>', [...need].map((p) => `<link rel="modulepreload" href="${p}">`).join('') + '</head>'));
      }
    },
  },
});
