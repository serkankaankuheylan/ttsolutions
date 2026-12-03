/**
 * The share images (TASARIM.md §14.2, §21 step 8): one 1200 × 630 card per page, the image a link shows when it is
 * shared (Open Graph, Twitter/X, LinkedIn, messengers). Each is made from the cover system (data/cover-art.ts): the
 * deep ground with its points, and on the right the page's own picture: a service's object, the home page's
 * structure, About's emblem, the catalogue's row, How We Work's line, or a drawing of the page's first section. The words on a card are
 * the page's own, verbatim from the inventory (ids in the comments); the service codes are the site's own index.
 *
 * Drawn by components/share/ShareCard.astro on the review page /review/share/<id> (development, or a build with
 * TT_REVIEW=1) and photographed into public/share/<id>.jpg by scripts/make-share-images.py: run it again after a card
 * or a page changes, and after an Insights record is added (site/DEVIR.md §16.3).
 */
import { servicePages } from './services';
import { siteMap } from './sitemap';
import { insights, type InsightType } from './insights';
import type { PageArt } from './cover-art';
import type { PageId } from './pages';
import { privacy, cookie } from './legal';

export type ShareArt =
  | { kind: 'object'; id: string } // public/media/objects/<id>-scene-*.webp (a service's object, the emblem, the row)
  | { kind: 'structure' } // the home hero's three slabs and the sphere (data/structure.ts)
  | { kind: 'line' } // How We Work's two-lane line, drawn by the page's own styles (styles/hww-line.css)
  | { kind: 'page'; family: PageArt; seed: string; leaves?: number[] }
  | { kind: 'record'; type: InsightType; title: string };

export interface ShareCard {
  /** the file: public/share/<id>.jpg */
  id: string;
  /** the small line over the title */
  kicker?: string;
  title: string;
  sub?: string;
  art: ShareArt;
  /** 404: the title is the number, drawn as the page draws it (a signal that cannot lock) */
  signal?: boolean;
}

/** the card's size, and where its file is */
export const SHARE = { w: 1200, h: 630, type: 'image/jpeg', dir: '/share/' };
export const shareSrc = (id: string) => `${SHARE.dir}${id}.jpg`;

/** the words on a card, for the image's alternative text (no new words: its kicker, title and line) */
export const shareAlt = (c: ShareCard) => [c.title, c.sub].filter(Boolean).join(' — ');

const services = Object.fromEntries(
  servicePages.map((s) => [
    `service-${s.slug}`,
    {
      id: `service-${s.slug}`,
      kicker: `${s.code} · Our Services`, // the site's index number · the section's heading (home.u070)
      title: s.hero.title.join(' '), // the H1 (services-<slug>.u026)
      // the promise (u027); S—01's has two sentences: the first one (the card keeps to one line of thought)
      sub: s.hero.promise.split(/(?<=\.)\s+/)[0],
      art: { kind: 'object', id: s.object },
    } satisfies ShareCard,
  ]),
);

export const shareCards: Record<string, ShareCard> = {
  home: {
    id: 'home',
    kicker: 'Strategy • Delivery • Execution', // home.u019
    title: 'Structured Delivery for Growth and Transformation', // home.u020
    sub: 'We help founders and SMEs plan, prioritize, and deliver with clear scope and measurable outcomes.', // home.u021
    art: { kind: 'structure' },
  },
  services: {
    id: 'services',
    title: 'Our Services', // services.u027
    sub: 'Comprehensive solutions designed to drive your business forward', // services.u028
    art: { kind: 'object', id: 'row' },
  },
  ...services,
  'how-we-work': {
    id: 'how-we-work',
    title: 'How We Work', // services.u107
    sub: 'A lean, structured delivery approach designed for founders and growing teams.', // services.u108
    art: { kind: 'line' },
  },
  about: {
    id: 'about',
    title: 'About TT Solutions', // about.u018
    sub: 'A senior, founder-led consultancy that turns strategy into delivery with clear governance and measurable outcomes.', // about.u019
    art: { kind: 'object', id: 'emblem' },
  },
  blog: {
    id: 'blog',
    title: insights.title, // blog.u017
    sub: insights.lead, // blog.u018
    art: { kind: 'page', family: 'log', seed: 'blog' },
  },
  careers: {
    id: 'careers',
    title: 'Careers at TT Solutions', // careers.u017
    sub: 'Build your future with a team that values clarity, ownership, and execution.', // careers.u018
    art: { kind: 'page', family: 'quad', seed: 'careers' },
  },
  contact: {
    id: 'contact',
    title: "Let's discuss your next move.", // contact.u017
    sub: 'Tell us what you need. We respond within 1 business day and share a discovery meeting link.', // contact.u018
    art: { kind: 'page', family: 'link', seed: 'contact' },
  },
  'privacy-policy': {
    id: 'privacy-policy',
    kicker: privacy.updated, // privacy-policy.u018
    title: privacy.title, // privacy-policy.u017
    art: { kind: 'page', family: 'document', seed: 'privacy-policy' },
  },
  'cookie-policy': {
    id: 'cookie-policy',
    kicker: cookie.updated, // cookie-policy.u018
    title: cookie.title, // cookie-policy.u017
    art: { kind: 'page', family: 'document', seed: 'cookie-policy' },
  },
  'site-map': {
    id: 'site-map',
    title: siteMap.title, // site-map.u017
    sub: siteMap.lead, // site-map.u018
    art: { kind: 'page', family: 'tree', seed: 'site-map', leaves: siteMap.branches.map((b) => b.leaves.length) },
  },
  '404': {
    id: '404',
    title: '404', // _404.u017
    sub: 'This page could not be found.', // _404.u018
    art: { kind: 'page', family: 'missing', seed: '404' },
    signal: true,
  },
};

/** an Insights record's card: its kind over its title, and its own cover's drawing */
export const recordCard = (p: { slug: string; type: InsightType; title: string }): ShareCard => ({
  id: `blog-${p.slug}`,
  kicker: insights.types.find((t) => t.key === p.type)?.name, // blog.u031 / u034 / u037
  title: p.title,
  art: { kind: 'record', type: p.type, title: p.title },
});

/** the card of a page of data/pages.ts (a record's page passes its own) */
export const cardFor = (page: PageId | string): ShareCard | undefined => shareCards[page];
