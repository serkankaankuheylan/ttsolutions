/**
 * /robots.txt (site/DEVIR.md §16.6): every page may be read; where the sitemap is. The address comes from the build's
 * `site` (astro.config.mjs; SITE_URL overrides it), so the file follows the domain.
 */
import type { APIRoute } from 'astro';
import { SITE } from '../data/seo';

export const GET: APIRoute = () =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
