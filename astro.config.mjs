// @ts-check
import { writeFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// The one switch for the custom domain: set SITE_DOMAIN (e.g. network.example.org).
// Unset, the site/base come from GitHub Pages (SITE_ORIGIN / BASE_PATH, set by the workflow from actions/configure-pages).
const domain = process.env.SITE_DOMAIN?.trim();
const site = domain ? `https://${domain}` : process.env.SITE_ORIGIN || undefined;
const base = domain ? '/' : process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  integrations: [
    react(),
    {
      name: 'cname',
      hooks: {
        'astro:build:done': ({ dir }) => {
          if (domain) writeFileSync(new URL('CNAME', dir), domain + '\n');
        }
      }
    }
  ]
});
