import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import modulepreload from './tools/modulepreload.mjs';

// Static site on Vercel. Clean URLs without trailing slashes; the matching
// host rules (cleanUrls, redirects, caching) live in vercel.json.
export default defineConfig({
  output: 'static',
  site: 'https://www.embeddedlinuxgroup.com',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'always' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  integrations: [
    mdx(),
    modulepreload(),
    sitemap({ filter: (page) => !/\/(investors|login|404|thank-you)\/?$/.test(page) }),
  ],
  vite: { build: { chunkSizeWarningLimit: 700 } },
});
