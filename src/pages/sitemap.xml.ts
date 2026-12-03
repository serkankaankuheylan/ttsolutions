/**
 * /sitemap.xml (site/DEVIR.md §16.6): every page of the site at its one address (data/seo.ts canonicalOf), and every
 * Insights record with its date. Not the 404, not the review pages. The live site has one at the same address.
 */
import type { APIRoute } from 'astro';
import { canonicalOf, sitemapPaths } from '../data/seo';
import { posts } from '../data/posts';

export const GET: APIRoute = () => {
  const dated = new Map(posts.map((p) => [`/blog/${p.slug}`, p.date]));
  const urls = sitemapPaths(posts)
    .map((path) => {
      const lastmod = dated.get(path);
      return `  <url>\n    <loc>${canonicalOf(path)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}\n  </url>`;
    })
    .join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
