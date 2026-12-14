import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwind from '@astrojs/tailwind';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// ELG Website — Phase 1 build config.
// Static output for Vercel. i18n routing (en default, th reserved)
// is enabled from day one so Thai content can land in Phase 2
// without restructuring routes.
export default defineConfig({
  output: 'static',
  site: 'https://www.embeddedlinuxgroup.com',
  redirects: {
    // Old slug described the wrong project; keep inbound links working.
    '/case-studies/s63-grass-cutting-robot': '/case-studies/s63-motorsport-telemetry',
  },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'th'],
  },
  integrations: [
    react({
      include: ['**/react/*'],
    }),
    tailwind(),
    mdx(),
    // Public pages only: private, stub and redirect pages stay out.
    sitemap({
      filter: (page) => !/\/(investors|login|preview-home|th)\/?$|s63-grass-cutting-robot/.test(page),
    }),
  ],
});
