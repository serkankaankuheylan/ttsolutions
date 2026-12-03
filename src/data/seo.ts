/**
 * How the site is found and shared (TASARIM.md §19 items 18, 29 and 59; site/DEVIR.md §16): every page's canonical
 * address, its share image, and its structured data (JSON-LD, schema.org), read by components/Seo.astro.
 *
 * Only what the site itself says, in its own words: the company (its names, both offices, the phones, the business
 * hours, the address and e-mail of the legal pages, LinkedIn), the six services, the page itself, and the way back up
 * (breadcrumbs, in the menu's and the site map's names). No field is filled in that the site does not state: no
 * prices, no ratings, no area served, no founding date, no author for records that have none.
 * The FAQs are marked where they are drawn: components/Faq.astro gives every FAQ its own FAQPage block, with exactly
 * the questions the page shows (so the two cannot drift apart); this graph does not repeat them.
 *
 * The site's address is the build's `site` (astro.config.mjs; SITE_URL overrides it): every absolute address here is
 * made from it, so the domain can change without touching a page.
 */
import { company, footer } from './site';
import { servicePages } from './services';
import { insights, type InsightType } from './insights';
import { pages, type PageId } from './pages';
import { shareCards, shareSrc, shareAlt, recordCard, SHARE, type ShareCard } from './share';
// the cards photographed into public/share/ (written by scripts/make-share-images.py)
import made from './share-made.json';

/** the site's origin, without a trailing slash */
export const SITE = String(import.meta.env.SITE ?? 'https://ttsolutionsintl.com').replace(/\/+$/, '');

/**
 * Where this build is actually served, for the share card (og:url, og:image): a messenger must be able to fetch the
 * image the moment a link is shared, also while the domain still points elsewhere. On Vercel that is the project's
 * own production address (the custom domain once it is connected, the *.vercel.app address before; a preview build:
 * its own address); everywhere else, and whenever SITE_URL is given, the site's address. The canonical address, the
 * sitemap, robots.txt and the structured data always use SITE.
 */
const buildEnv = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const servedAt = buildEnv.SITE_URL ? '' : buildEnv.VERCEL_ENV === 'production' ? buildEnv.VERCEL_PROJECT_PRODUCTION_URL : buildEnv.VERCEL_URL;
export const SHARE_ORIGIN = servedAt ? `https://${servedAt.replace(/^https?:\/\//, '').replace(/\/+$/, '')}` : SITE;

/** a page's one address: no trailing slash (as the live site serves them, and as every link of the site is written) */
export const canonicalOf = (path: string) => {
  // (pages are built as files: a page's own path reads /about.html at build time; site/DEVIR.md §15.1)
  const p = path.replace(/(?:\/index)?\.html$/, '').replace(/\/+$/, '');
  return p ? SITE + p : SITE + '/';
};
export const abs = (path: string) => (/^https?:/.test(path) ? path : SITE + (path.startsWith('/') ? path : '/' + path));

/** what an Insights record's page adds (pages/blog/[slug].astro) */
export interface ArticleSeo {
  slug: string;
  title: string;
  lead: string;
  type: InsightType;
  /** YYYY-MM-DD */
  date: string;
  author?: { name: string; title: string };
}

// --- the company ---------------------------------------------------------------------------------------------
const ORG = `${SITE}/#organization`;
const WEBSITE = `${SITE}/#website`;
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** the business hours (contact.u068–u077: Pacific Time, the Los Angeles office's own time), grouped by span */
const hours = (() => {
  const spans = new Map<string, string[]>();
  footer.hours.open.forEach((o, d) => {
    if (!o) return; // Sunday: “Closed”
    const k = `${hhmm(o[0])}-${hhmm(o[1])}`;
    spans.set(k, [...(spans.get(k) ?? []), DAYS[d]]);
  });
  return [...spans].map(([k, days]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: days, opens: k.split('-')[0], closes: k.split('-')[1] }));
})();

/** the legal pages' address and e-mail (privacy-policy.u028 / cookie-policy.u027; privacy-policy.u090) */
const LEGAL_ADDRESS = { street: '5727 Canoga Avenue, Suite 225', city: 'Los Angeles', region: 'CA', zip: '91367' };
const EMAIL = 'contact@ttsolutionsintl.com';
/** LinkedIn's own spelling of the profile (the site writes it with and without www: TASARIM.md §19.17) */
const LINKEDIN = 'https://www.linkedin.com/company/ttsolutionsintl';

const organization = () => ({
  '@type': 'Organization',
  '@id': ORG,
  name: company.name, // home.u018
  legalName: company.legalName, // home.u123
  url: `${SITE}/`,
  logo: { '@type': 'ImageObject', url: `${SITE}/icon-512.png`, width: 512, height: 512 },
  slogan: company.tagline.join(' • '), // home.u019
  description: pages.home.description, // home.u021
  email: EMAIL,
  telephone: company.phones[0].display, // contact.u061
  address: {
    '@type': 'PostalAddress',
    streetAddress: LEGAL_ADDRESS.street,
    addressLocality: LEGAL_ADDRESS.city,
    addressRegion: LEGAL_ADDRESS.region,
    postalCode: LEGAL_ADDRESS.zip,
    addressCountry: 'US',
  },
  // the two offices as the contact page and the footer name them (contact.u057–u067)
  location: footer.offices.map((o, i) => {
    const [city, region] = o.city.split(', ');
    return {
      '@type': 'Place',
      name: o.label, // “Headquarter”, “Office”
      address: { '@type': 'PostalAddress', addressLocality: city, addressRegion: region, addressCountry: 'US' },
      telephone: o.phone.display,
      // the site's business hours are stated in Pacific Time, the Los Angeles office's own (the other's are not stated)
      ...(i === 0 ? { openingHoursSpecification: hours } : {}),
    };
  }),
  sameAs: [LINKEDIN],
});

const website = () => ({
  '@type': 'WebSite',
  '@id': WEBSITE,
  url: `${SITE}/`,
  name: company.name,
  inLanguage: 'en',
  publisher: { '@id': ORG },
});

// --- the services ------------------------------------------------------------------------------------------------
const serviceNode = (slug: string) => {
  const s = servicePages.find((x) => x.slug === slug)!;
  const url = canonicalOf(`/services/${slug}`);
  return {
    '@type': 'Service',
    '@id': `${url}#service`,
    name: s.hero.title.join(' '), // services-<slug>.u026
    description: s.hero.promise, // services-<slug>.u027
    url,
    image: abs(shareSrc(`service-${slug}`)),
    provider: { '@id': ORG },
  };
};

// --- breadcrumbs: the names of the menu (TASARIM.md §6.2) and the site map (“Home”) ----------------------------------
const crumbsOf = (page: string, title: string): { name: string; path: string }[] | null => {
  const home = { name: 'Home', path: '/' }; // site-map.u022
  const top: Record<string, string> = {
    services: 'Services',
    'how-we-work': 'How We Work',
    about: 'About',
    blog: 'Insights',
    careers: 'Careers',
    contact: 'Contact',
    'privacy-policy': 'Privacy Policy', // home.u124
    'cookie-policy': 'Cookie Policy', // home.u126
    'site-map': 'Sitemap', // home.u128
  };
  if (page in top) return [home, { name: top[page], path: pages[page as PageId].path }];
  if (page.startsWith('service-')) {
    const s = servicePages.find((x) => `service-${x.slug}` === page);
    if (!s) return null;
    return [home, { name: top.services, path: '/services' }, { name: s.hero.title.join(' '), path: `/services/${s.slug}` }];
  }
  if (page === 'blog-post') return [home, { name: top.blog, path: '/blog' }, { name: title, path: '' }];
  return null;
};

// --- a page ----------------------------------------------------------------------------------------------------------
export interface PageSeo {
  canonical: string | null;
  /** og:url: the page's address where this build is served (SHARE_ORIGIN) */
  shareUrl: string | null;
  title: string;
  description: string;
  /** Open Graph's type */
  ogType: 'website' | 'article';
  image: { url: string; alt: string; width: number; height: number; type: string };
  article?: { published: string; section?: string };
  graph: object[];
}

/** the share card of a page or a record (a record not photographed yet: the Insights card) */
const cardOf = (page: string, article?: ArticleSeo): ShareCard => {
  if (article) {
    const own = recordCard(article);
    return (made as string[]).includes(own.id) ? own : shareCards.blog;
  }
  return shareCards[page] ?? shareCards.home;
};

export function seoFor(opt: {
  page: string;
  path: string;
  title: string;
  description: string;
  article?: ArticleSeo;
}): PageSeo {
  const { page, title, description, article } = opt;
  const is404 = page === '404';
  const canonical = is404 ? null : canonicalOf(opt.path);
  const card = cardOf(page, article);
  const shareUrl = canonical ? SHARE_ORIGIN + canonical.slice(SITE.length) : null;
  const image = { url: SHARE_ORIGIN + shareSrc(card.id), alt: shareAlt(card), width: SHARE.w, height: SHARE.h, type: SHARE.type };
  if (is404 || page === 'review') return { canonical, shareUrl, title, description, ogType: 'website', image, graph: [] };

  const url = canonical!;
  const type = page === 'about' ? 'AboutPage' : page === 'contact' ? 'ContactPage' : page === 'services' || page === 'blog' ? 'CollectionPage' : 'WebPage';
  const crumbs = crumbsOf(page, article?.title ?? title);

  const webpage: Record<string, unknown> = {
    '@type': type,
    '@id': `${url}#webpage`,
    url,
    name: title,
    description,
    inLanguage: 'en',
    isPartOf: { '@id': WEBSITE },
    primaryImageOfPage: { '@type': 'ImageObject', url: abs(shareSrc(card.id)), width: image.width, height: image.height },
  };
  if (crumbs) webpage.breadcrumb = { '@id': `${url}#breadcrumb` };
  if (page === 'home' || page === 'about' || page === 'contact') webpage.about = { '@id': ORG };

  const graph: object[] = [organization(), website(), webpage];
  if (crumbs)
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: crumbs.map((c, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: c.name,
        // the last one is the page itself
        ...(i < crumbs.length - 1 ? { item: canonicalOf(c.path) } : {}),
      })),
    });
  if (page.startsWith('service-')) {
    const svc = serviceNode(page.slice('service-'.length));
    graph.push(svc);
    webpage.about = { '@id': svc['@id'] };
  }
  if (page === 'services') {
    const all = servicePages.map((s) => serviceNode(s.slug));
    graph.push(...all);
    webpage.about = all.map((s) => ({ '@id': s['@id'] }));
  }
  if (article) {
    const section = insights.types.find((t) => t.key === article.type)?.name;
    graph.push({
      '@type': 'BlogPosting',
      '@id': `${url}#article`,
      headline: article.title,
      description: article.lead,
      datePublished: article.date,
      inLanguage: 'en',
      image: image.url,
      articleSection: section,
      mainEntityOfPage: { '@id': `${url}#webpage` },
      publisher: { '@id': ORG },
      ...(article.author ? { author: { '@type': 'Person', name: article.author.name, jobTitle: article.author.title } } : {}),
    });
    return { canonical, shareUrl, title, description, ogType: 'article', image, article: { published: article.date, section }, graph };
  }
  return { canonical, shareUrl, title, description, ogType: 'website', image, graph };
}

/** JSON for a <script type="application/ld+json">: “<” escaped, so no text can close the element */
export const ldJson = (graph: object[]) => JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');

/** every address the sitemap lists: the pages of data/pages.ts (not the 404, not the record template) and the records */
export const sitemapPaths = (records: { slug: string }[]) => [
  ...Object.values(pages)
    .filter((p) => p.id !== '404' && p.id !== 'blog-post')
    .map((p) => p.path),
  ...records.map((r) => `/blog/${r.slug}`),
];
