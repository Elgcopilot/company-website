import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import inlineScripts from './tools/inline-scripts.mjs';

// Static site on Vercel. Clean URLs without trailing slashes; the matching
// host rules (cleanUrls, redirects, caching) live in vercel.json.
/** The colour panel for the dust: on the preview and in development, never in a live build. */
const tint = process.argv.includes('dev') || process.env.VERCEL_ENV === 'preview' || process.env.SHOW_DRAFTS === '1';

export default defineConfig({
  output: 'static',
  site: 'https://www.embeddedlinuxgroup.com',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'always' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  integrations: [
    mdx(),
    inlineScripts(),
    sitemap({ filter: (page) => !/\/(investors|login|404|thank-you)\/?$|\/products(\/|$)/.test(page) }),
  ],
  vite: {
    define: { __TINT__: JSON.stringify(tint) },
    build: {
      chunkSizeWarningLimit: 700,
      // Helpers the 3D scenes share with the page scripts get a file of their own. Page scripts travel inside
      // the page (tools/inline-scripts.mjs), so nothing loaded later may import one: it would run twice.
      rollupOptions: { output: { manualChunks: (id) => (/scripts\/gpu\.ts|vite\/preload-helper/.test(id) ? 'shared' : undefined) } },
    },
  },
});
