// @ts-check
import { defineConfig } from 'astro/config';

// (read through globalThis: the project has no Node type definitions)
const env = /** @type {{ process?: { env: Record<string, string | undefined> } }} */ (globalThis).process?.env ?? {};

export default defineConfig({
  // the site's address: canonical addresses, share images, structured data, robots.txt and sitemap.xml are made from
  // it (src/data/seo.ts). Another domain: SITE_URL=https://… npx astro build (site/DEVIR.md §16.7)
  site: env.SITE_URL || 'https://ttsolutionsintl.com',
  // the live site's one dead address (its catalogue's “Learn More” for the Virtual CTO): to the page it meant. A static
  // build writes a page there that moves on at once (with its canonical); a host adapter makes it a real 301
  redirects: {
    '/services/cto-it': '/services/virtual-cto',
  },
  // Astro 7 defaults to 'jsx' whitespace handling; keep classic HTML whitespace so inline text never loses spaces.
  compressHTML: true,
  // the address format (site/DEVIR.md §15.1): one address per page, without a trailing slash, as the live site
  // serves them and as every link, canonical and sitemap entry is written. Pages are built as files (about.html), which
  // a static host serves at /about with no redirect; a folder (about/index.html) would answer /about with a 301 to /about/
  trailingSlash: 'never',
  build: {
    format: 'file',
    inlineStylesheets: 'auto',
  },
  // page transitions (ClientRouter + Interlude): a link's page is fetched as soon as it is hovered or focused, so it
  // is usually there before the click; the line of light then runs without a wait
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  devToolbar: { enabled: false },
});